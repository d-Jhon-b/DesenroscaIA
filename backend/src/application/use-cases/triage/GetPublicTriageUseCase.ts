import type { Triage } from '../../../domain/entities/Triage';
import { NotFoundDomainError } from '../../../domain/errors/DomainError';
import type { ITriageRepository } from '../../../domain/repositories/ITriageRepository';

export class GetPublicTriageUseCase {
  constructor(private readonly triageRepository: ITriageRepository) {}

  public async execute(shareToken: string): Promise<Triage> {
    const triage = await this.triageRepository.findByShareToken(shareToken.trim());
    if (!triage || !triage.isPublic) {
      throw new NotFoundDomainError('Triagem compartilhada não encontrada ou revogada.');
    }
    return triage;
  }
}
