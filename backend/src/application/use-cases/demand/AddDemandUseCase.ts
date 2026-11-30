import { randomUUID } from 'node:crypto';
import { Demand } from '../../../domain/entities/Demand';
import { NotFoundDomainError } from '../../../domain/errors/DomainError';
import type { ITriageRepository } from '../../../domain/repositories/ITriageRepository';

export interface AddDemandInput {
  triageId: string;
  userId: string;
  titulo: string;
  descricaoOriginal?: string;
  categoria: string;
  urgencia: string;
  esforco: string;
  proximoPasso: string;
  justificativa?: string;
  detalhes?: string | null;
  dueDate?: string | null;
}

export class AddDemandUseCase {
  constructor(private readonly triageRepository: ITriageRepository) {}

  public async execute(input: AddDemandInput): Promise<Demand> {
    const triage = await this.triageRepository.findByIdForUser(
      input.triageId,
      input.userId
    );
    if (!triage) {
      throw new NotFoundDomainError('Triagem não encontrada.');
    }

    const demand = Demand.create({
      id: randomUUID(),
      triageId: triage.id,
      titulo: input.titulo,
      descricaoOriginal: input.descricaoOriginal ?? input.titulo,
      categoria: input.categoria,
      urgencia: input.urgencia,
      esforco: input.esforco,
      proximoPasso: input.proximoPasso,
      justificativa: input.justificativa ?? 'Adicionada manualmente pelo usuário.',
      detalhes: input.detalhes ?? null,
      dueDate: input.dueDate ?? null,
      ordem: triage.demands.length,
    });

    return this.triageRepository.addDemand(demand);
  }
}
