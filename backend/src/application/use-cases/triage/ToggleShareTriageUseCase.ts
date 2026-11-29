import { randomBytes } from 'node:crypto';
import type { Triage } from '../../../domain/entities/Triage';
import { NotFoundDomainError } from '../../../domain/errors/DomainError';
import type { ITriageRepository } from '../../../domain/repositories/ITriageRepository';

export interface ToggleShareTriageInput {
  triageId: string;
  userId: string;
  isPublic: boolean;
}

export class ToggleShareTriageUseCase {
  constructor(private readonly triageRepository: ITriageRepository) {}

  public async execute(input: ToggleShareTriageInput): Promise<Triage> {
    const existing = await this.triageRepository.findByIdForUser(
      input.triageId,
      input.userId
    );
    if (!existing) {
      throw new NotFoundDomainError('Triagem não encontrada.');
    }

    if (input.isPublic) {
      const token = existing.shareToken ?? randomBytes(16).toString('hex');
      existing.activateSharing(token);
    } else {
      existing.revokeSharing();
    }

    const updated = await this.triageRepository.updateShareStatus(
      existing.id,
      input.userId,
      existing.isPublic,
      existing.shareToken
    );

    if (!updated) {
      throw new NotFoundDomainError('Triagem não encontrada.');
    }

    return updated;
  }
}
