import type {
  AiDemandResult,
  AiTriageOptions,
  AiTriageResult,
  IAiTriageProvider,
} from '../../application/ports/IAiTriageProvider';
import { Category } from '../../domain/value-objects/Category';
import { Effort } from '../../domain/value-objects/Effort';
import { Urgency } from '../../domain/value-objects/Urgency';

export class MockAiProvider implements IAiTriageProvider {
  public readonly name = 'mock';

  public async triage(
    rawText: string,
    options?: AiTriageOptions
  ): Promise<AiTriageResult> {
    const segments = rawText
      .split(/\n+|(?<=[.!?])\s+/)
      .map((part) => part.trim())
      .filter((part) => part.length >= 6)
      .slice(0, 8);

    const caveatKeywords = (options?.caveats ?? '')
      .toLowerCase()
      .split(/[\s,.;:!?]+/)
      .filter((word) => word.length >= 4);

    const demandas: AiDemandResult[] =
      segments.length > 0
        ? segments.map((segment) => this.classifySegment(segment, caveatKeywords))
        : [this.classifySegment(rawText.trim(), caveatKeywords)];

    return {
      provider: this.name,
      demandas,
    };
  }

  private classifySegment(
    segment: string,
    caveatKeywords: string[]
  ): AiDemandResult {
    const lower = segment.toLowerCase();
    const matchedCaveat = caveatKeywords.find((word) => lower.includes(word));

    const urgencyRaw = matchedCaveat
      ? 'Alta'
      : lower.includes('amanhã') ||
          lower.includes('hoje') ||
          lower.includes('urgente') ||
          lower.includes('quebrando') ||
          lower.includes('apresentação')
        ? 'Alta'
        : lower.includes('sexta') ||
            lower.includes('semana') ||
            lower.includes('responder') ||
            lower.includes('revisar')
          ? 'Média'
          : 'Baixa';

    const categoryRaw =
      lower.includes('cliente') || lower.includes('checkout') || lower.includes('freela')
        ? 'Freela'
        : lower.includes('grupo') || lower.includes('equipe') || lower.includes('joão')
          ? 'Equipe'
          : lower.includes('seminário') ||
              lower.includes('slide') ||
              lower.includes('prova') ||
              lower.includes('aula')
            ? 'Estudo'
            : 'Pessoal';

    const effortRaw =
      lower.includes('revisar') || lower.includes('slides') || lower.includes('relatório')
        ? 'M'
        : lower.includes('sistema') || lower.includes('refatorar') || lower.includes('projeto')
          ? 'G'
          : 'P';

    const titulo = segment.length > 65 ? `${segment.slice(0, 62).trim()}...` : segment;

    return {
      titulo,
      descricaoOriginal: segment,
      categoria: Category.create(categoryRaw).toString(),
      urgencia: Urgency.create(urgencyRaw).toString(),
      esforco: Effort.create(effortRaw).toString(),
      proximoPasso: `Abrir o contexto relacionado e executar a primeira ação de "${titulo}".`,
      justificativa: matchedCaveat
        ? `Prioridade elevada por atender diretamente à ressalva informada ("${matchedCaveat}").`
        : urgencyRaw === 'Alta'
          ? 'Classificada como alta urgência por indicar prazo imediato ou impacto crítico (modo demo).'
          : urgencyRaw === 'Média'
            ? 'Demanda relevante com prazo moderado ou dependência de terceiros (modo demo).'
            : 'Tarefa sem prazo crítico imediato, pode ser executada após as prioridades (modo demo).',
    };
  }
}
