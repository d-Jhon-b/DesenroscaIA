import { randomUUID } from 'node:crypto';
import { Demand } from '../../../domain/entities/Demand';
import { Triage } from '../../../domain/entities/Triage';
import { ValidationDomainError } from '../../../domain/errors/DomainError';
import type { ITriageRepository } from '../../../domain/repositories/ITriageRepository';
import type { TriageContextInput } from '../../../domain/value-objects/TriageContext';
import type {
  AiTriageMode,
  IAiTriageProvider,
} from '../../ports/IAiTriageProvider';

export interface CreateTriageWithAiInput {
  userId: string;
  title?: string;
  rawInput: string;
  caveats?: string;
  contextType?: TriageContextInput;
  mode?: AiTriageMode;
}

export class CreateTriageWithAiUseCase {
  constructor(
    private readonly triageRepository: ITriageRepository,
    private readonly aiProvider: IAiTriageProvider
  ) {}

  public async execute(input: CreateTriageWithAiInput): Promise<Triage> {
    const rawInput = input.rawInput.trim();
    if (rawInput.length < 10 || rawInput.length > 15000) {
      throw new ValidationDomainError(
        'O texto da triagem deve ter entre 10 e 15.000 caracteres.'
      );
    }

    const caveats = input.caveats?.trim() || null;
    if (caveats && caveats.length > 2000) {
      throw new ValidationDomainError(
        'As ressalvas devem ter no máximo 2.000 caracteres.'
      );
    }

    const aiResult = await this.aiProvider.triage(rawInput, {
      mode: input.mode ?? 'auto',
      caveats,
      contextType: input.contextType ?? 'AUTO',
    });

    const triageId = randomUUID();
    const resolvedTitle =
      input.title?.trim() ||
      aiResult.demandas[0]?.titulo ||
      `Triagem ${new Date().toLocaleDateString('pt-BR')}`;

    const demands = aiResult.demandas.map((item, index) =>
      Demand.create({
        id: randomUUID(),
        triageId,
        titulo: item.titulo,
        descricaoOriginal: item.descricaoOriginal,
        categoria: item.categoria,
        urgencia: item.urgencia,
        esforco: item.esforco,
        proximoPasso: item.proximoPasso,
        justificativa: item.justificativa,
        detalhes: item.detalhes,
        dueDate: item.prazoEm,
        ordem: index,
      })
    );

    const triage = Triage.create({
      id: triageId,
      userId: input.userId,
      title: resolvedTitle.slice(0, 160),
      rawInput,
      caveats,
      contextType: aiResult.contextType,
      aiProvider: aiResult.provider,
      demands,
    });

    return this.triageRepository.create(triage);
  }
}
