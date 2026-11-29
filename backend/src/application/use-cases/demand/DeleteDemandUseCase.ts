import { NotFoundDomainError } from '../../../domain/errors/DomainError';
import type { ITriageRepository } from '../../../domain/repositories/ITriageRepository';

export class DeleteDemandUseCase {
  constructor(private readonly triageRepository: ITriageRepository) {}

  public async execute(
    triageId: string,
    demandId: string,
    userId: string
  ): Promise<void> {
    const triage = await this.triageRepository.findByIdForUser(triageId, userId);
    if (!triage) {
      throw new NotFoundDomainError('Triagem não encontrada.');
    }

    const deleted = await this.triageRepository.deleteDemand(demandId, triage.id);
    if (!deleted) {
      throw new NotFoundDomainError('Demanda não encontrada.');
    }
  }
}
