import { NotFoundDomainError } from '../../../domain/errors/DomainError';
import type { ITriageRepository } from '../../../domain/repositories/ITriageRepository';

export class DeleteTriageUseCase {
  constructor(private readonly triageRepository: ITriageRepository) {}

  public async execute(triageId: string, userId: string): Promise<void> {
    const deleted = await this.triageRepository.delete(triageId, userId);
    if (!deleted) {
      throw new NotFoundDomainError('Triagem não encontrada.');
    }
  }
}
