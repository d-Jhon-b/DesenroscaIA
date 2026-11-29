import { z } from 'zod';
import type { AiDemandResult } from '../../application/ports/IAiTriageProvider';
import { ValidationDomainError } from '../../domain/errors/DomainError';
import { Category } from '../../domain/value-objects/Category';
import { Effort } from '../../domain/value-objects/Effort';
import { Urgency } from '../../domain/value-objects/Urgency';

const rawDemandSchema = z.object({
  titulo: z.string().min(1),
  descricaoOriginal: z.string().optional().default(''),
  categoria: z.string().optional().default('Pessoal'),
  urgencia: z.string().optional().default('Média'),
  esforco: z.string().optional().default('M'),
  proximoPasso: z.string().min(1),
  justificativa: z.string().optional().default('Prioridade definida na triagem.'),
});

const rawResponseSchema = z.object({
  demandas: z.array(rawDemandSchema).min(1),
});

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

export function parseAiTriageResponse(rawText: string): AiDemandResult[] {
  const jsonString = extractJsonPayload(rawText);

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(jsonString);
  } catch {
    throw new ValidationDomainError('Não foi possível interpretar o JSON retornado pela IA.');
  }

  const validated = rawResponseSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new ValidationDomainError('A resposta da IA não seguiu o formato esperado de demandas.');
  }

  return validated.data.demandas.map((item) => {
    const titulo = item.titulo.trim().slice(0, 120);
    return {
      titulo,
      descricaoOriginal: item.descricaoOriginal.trim() || titulo,
      categoria: Category.create(item.categoria).toString(),
      urgencia: Urgency.create(item.urgencia).toString(),
      esforco: Effort.create(item.esforco).toString(),
      proximoPasso: item.proximoPasso.trim(),
      justificativa: item.justificativa.trim() || 'Prioridade definida na triagem.',
    };
  });
}
