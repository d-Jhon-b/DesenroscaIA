import type {
  DashboardOverview,
  ITriageRepository,
} from '../../../domain/repositories/ITriageRepository';

export class GetDashboardOverviewUseCase {
  constructor(private readonly triageRepository: ITriageRepository) {}

  public async execute(userId: string): Promise<DashboardOverview> {
    return this.triageRepository.getDashboardOverview(userId);
  }
}
