import type { ITriageRepository } from '../../../domain/repositories/ITriageRepository';
import { getSaoPauloDailyWindow } from '../../../domain/utils/dateRange';

export interface AiQuotaStatus {
  usedToday: number;
  dailyLimit: number;
  remainingToday: number;
  resetsAt: string;
}

export class GetAiQuotaUseCase {
  constructor(
    private readonly triageRepository: ITriageRepository,
    private readonly dailyLimit: number = 3
  ) {}

  public async execute(userId: string): Promise<AiQuotaStatus> {
    const { startOfDay, resetsAt } = getSaoPauloDailyWindow();
    const usedToday = await this.triageRepository.countDailyAiTriagesByUser(
      userId,
      startOfDay
    );

    return {
      usedToday,
      dailyLimit: this.dailyLimit,
      remainingToday: Math.max(0, this.dailyLimit - usedToday),
      resetsAt: resetsAt.toISOString(),
    };
  }
}
