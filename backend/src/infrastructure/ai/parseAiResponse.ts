import { z } from 'zod';
import type { AiDemandResult } from '../../application/ports/IAiTriageProvider';
import { ValidationDomainError } from '../../domain/errors/DomainError';
import { Category } from '../../domain/value-objects/Category';
import { Effort } from '../../domain/value-objects/Effort';
import {
  TriageContext,
  type TriageContextValue,
} from '../../domain/value-objects/TriageContext';
import { Urgency } from '../../domain/value-objects/Urgency';

const rawDemandSchema = z.object({
  titulo: z.string().min(1),
  descricaoOriginal: z.string().optional().default(''),
  categoria: z.string().optional().default('Pessoal'),
  urgencia: z.string().optional().default('Média'),
  esforco: z.string().optional().default('M'),
  proximoPasso: z.string().min(1),
  justificativa: z.string().optional().default('Prioridade definida na triagem.'),
  detalhes: z.string().nullable().optional().default(null),
  prazoEm: z.string().nullable().optional().default(null),
});

const refusedResponseSchema = z.object({
  recusado: z.literal(true),
  motivoRecusa: z.string().optional(),
});

const rawResponseSchema = z.object({
  recusado: z.literal(false).optional(),
  contextoInferido: z.string().optional(),
  demandas: z.array(rawDemandSchema).min(1),
});

export interface ParsedAiTriage {
  contextType: TriageContextValue | null;
  demandas: AiDemandResult[];
}

function extractJsonPayload(rawText: string): string {
  const withoutFences = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const firstBrace = withoutFences.indexOf('{');
  const lastBrace = withoutFences.lastIndexOf('}');

  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new ValidationDomainError('A IA não retornou um objeto JSON válido.');
  }

  return withoutFences.slice(firstBrace, lastBrace + 1);
}

export function parseAiTriageResponse(rawText: string): ParsedAiTriage {
  const jsonString = extractJsonPayload(rawText);

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(jsonString);
  } catch {
    throw new ValidationDomainError('Não foi possível interpretar o JSON retornado pela IA.');
  }

  const refused = refusedResponseSchema.safeParse(parsedJson);
  if (refused.success) {
    throw new ValidationDomainError(
      refused.data.motivoRecusa?.trim() ||
        'Entrada fora do escopo do DesenroscaIA. Envie demandas, tarefas, eventos, serviços ou opções para triagem.',
      'OUT_OF_SCOPE_INPUT'
    );
  }

  const validated = rawResponseSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new ValidationDomainError('A resposta da IA não seguiu o formato esperado de demandas.');
  }

  const contextType = validated.data.contextoInferido
    ? TriageContext.create(validated.data.contextoInferido).toString()
    : null;

  const demandas = validated.data.demandas.map((item) => {
    const titulo = item.titulo.trim().slice(0, 120);
    const detalhes = item.detalhes ? item.detalhes.trim() || null : null;
    const rawDue = item.prazoEm?.trim() ?? '';
    const prazoEm = /^\d{4}-\d{2}-\d{2}/.test(rawDue) ? rawDue.slice(0, 10) : null;
    return {
      titulo,
      descricaoOriginal: item.descricaoOriginal.trim() || titulo,
      categoria: Category.create(item.categoria).toString(),
      urgencia: Urgency.create(item.urgencia).toString(),
      esforco: Effort.create(item.esforco).toString(),
      proximoPasso: item.proximoPasso.trim(),
      justificativa: item.justificativa.trim() || 'Prioridade definida na triagem.',
      detalhes,
      prazoEm,
    };
  });

  return { contextType, demandas };
}
