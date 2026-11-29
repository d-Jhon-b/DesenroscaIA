import type { Triage } from '../../../domain/entities/Triage';
import { NotFoundDomainError } from '../../../domain/errors/DomainError';
import type { ITriageRepository } from '../../../domain/repositories/ITriageRepository';

export class GetTriageByIdUseCase {
  constructor(private readonly triageRepository: ITriageRepository) {}

  public async execute(triageId: string, userId: string): Promise<Triage> {
    const triage = await this.triageRepository.findByIdForUser(triageId, userId);
    if (!triage) {
      throw new NotFoundDomainError('Triagem não encontrada.');
    }
    return triage;
  }
}
