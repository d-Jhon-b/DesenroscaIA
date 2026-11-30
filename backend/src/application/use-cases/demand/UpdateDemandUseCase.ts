import type { Demand } from '../../../domain/entities/Demand';
import { NotFoundDomainError } from '../../../domain/errors/DomainError';
import type { ITriageRepository } from '../../../domain/repositories/ITriageRepository';

export interface UpdateDemandInput {
  triageId: string;
  demandId: string;
  userId: string;
  titulo?: string;
  descricaoOriginal?: string;
  categoria?: string;
  urgencia?: string;
  esforco?: string;
  proximoPasso?: string;
  justificativa?: string;
  detalhes?: string | null;
  dueDate?: string | null;
  concluida?: boolean;
  ordem?: number;
}

export class UpdateDemandUseCase {
  constructor(private readonly triageRepository: ITriageRepository) {}

  public async execute(input: UpdateDemandInput): Promise<Demand> {
    const triage = await this.triageRepository.findByIdForUser(
      input.triageId,
      input.userId
    );
    if (!triage) {
      throw new NotFoundDomainError('Triagem não encontrada.');
    }

    const demand = await this.triageRepository.findDemandById(
      input.demandId,
      triage.id
    );
    if (!demand) {
      throw new NotFoundDomainError('Demanda não encontrada.');
    }

    demand.update({
      titulo: input.titulo,
      descricaoOriginal: input.descricaoOriginal,
      categoria: input.categoria,
      urgencia: input.urgencia,
      esforco: input.esforco,
      proximoPasso: input.proximoPasso,
      justificativa: input.justificativa,
      detalhes: input.detalhes,
      dueDate: input.dueDate,
      concluida: input.concluida,
      ordem: input.ordem,
    });

    return this.triageRepository.updateDemand(demand);
  }
}
