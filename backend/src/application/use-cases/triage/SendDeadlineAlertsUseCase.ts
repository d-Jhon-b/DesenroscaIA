import { NotFoundDomainError } from '../../../domain/errors/DomainError';
import type { ITriageRepository } from '../../../domain/repositories/ITriageRepository';
import type { IUserRepository } from '../../../domain/repositories/IUserRepository';
import type { IEmailService } from '../../ports/IEmailService';

export interface SendUserSummaryResult {
  sent: boolean;
  configured: boolean;
  overdueCount: number;
  dueSoonCount: number;
  pendingDemands: number;
  message: string;
}

export interface SendCronBatchResult {
  configured: boolean;
  processedUsers: number;
  emailsSent: number;
  skippedNoDeadlines: number;
}

export class SendDeadlineAlertsUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly triageRepository: ITriageRepository,
    private readonly emailService: IEmailService,
    private readonly appUrl: string
  ) {}

  public async sendForUser(userId: string): Promise<SendUserSummaryResult> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundDomainError('Usuário não encontrado.');
    }

    const overview = await this.triageRepository.getDashboardOverview(userId);
    const overdueItems = overview.upcomingDeadlines.filter((item) => item.isOverdue);
    const soonThreshold = Date.now() + 48 * 60 * 60 * 1000;
    const upcomingItems = overview.upcomingDeadlines.filter(
      (item) => !item.isOverdue && item.dueDate.getTime() <= soonThreshold
    );

    if (!this.emailService.isConfigured()) {
      return {
        sent: false,
        configured: false,
        overdueCount: overview.stats.overdueCount,
        dueSoonCount: overview.stats.dueSoonCount,
        pendingDemands: overview.stats.pendingDemands,
        message:
          'Serviço de e-mail Brevo ainda não configurado (defina PRIVATE_API_BREVO_KEY e BREVO_SENDER_EMAIL no .env).',
      };
    }

    const sent = await this.emailService.sendDeadlineAlertEmail({
      toEmail: user.email,
      toName: user.name,
      overdueItems,
      upcomingItems,
      pendingTotal: overview.stats.pendingDemands,
      appUrl: this.appUrl,
    });

    return {
      sent,
      configured: true,
      overdueCount: overview.stats.overdueCount,
      dueSoonCount: overview.stats.dueSoonCount,
      pendingDemands: overview.stats.pendingDemands,
      message: sent
        ? `Resumo enviado com sucesso para ${user.email}!`
        : 'Não foi possível enviar o e-mail pelo Brevo no momento. Verifique o remetente e a chave da API.',
    };
  }

  public async sendDailyCronBatch(): Promise<SendCronBatchResult> {
    if (!this.emailService.isConfigured()) {
      return {
        configured: false,
        processedUsers: 0,
        emailsSent: 0,
        skippedNoDeadlines: 0,
      };
    }

    const optedInUsers = await this.userRepository.listUsersWithEmailNotificationsEnabled();
    let emailsSent = 0;
    let skippedNoDeadlines = 0;
    const soonThreshold = Date.now() + 48 * 60 * 60 * 1000;

    for (const user of optedInUsers) {
      const overview = await this.triageRepository.getDashboardOverview(user.id);
      const overdueItems = overview.upcomingDeadlines.filter((item) => item.isOverdue);
      const upcomingItems = overview.upcomingDeadlines.filter(
        (item) => !item.isOverdue && item.dueDate.getTime() <= soonThreshold
      );

      if (overdueItems.length === 0 && upcomingItems.length === 0) {
        skippedNoDeadlines += 1;
        continue;
      }

      const ok = await this.emailService.sendDeadlineAlertEmail({
        toEmail: user.email,
        toName: user.name,
        overdueItems,
        upcomingItems,
        pendingTotal: overview.stats.pendingDemands,
        appUrl: this.appUrl,
      });

      if (ok) {
        emailsSent += 1;
      }
    }

    return {
      configured: true,
      processedUsers: optedInUsers.length,
      emailsSent,
      skippedNoDeadlines,
    };
  }
}
