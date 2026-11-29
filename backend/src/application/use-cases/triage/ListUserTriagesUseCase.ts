import type {
  ITriageRepository,
  TriageSummary,
} from '../../../domain/repositories/ITriageRepository';

export class ListUserTriagesUseCase {
  constructor(private readonly triageRepository: ITriageRepository) {}

  public async execute(userId: string): Promise<TriageSummary[]> {
    return this.triageRepository.listByUser(userId);
  }
}
