import type { Triage } from '../../domain/entities/Triage';
import type { DashboardDeadlineItem } from '../../domain/repositories/ITriageRepository';

export interface SendTriageSummaryEmailInput {
  toEmail: string;
  toName: string;
  triage: Triage;
  appUrl: string;
}

export interface SendDeadlineAlertEmailInput {
  toEmail: string;
  toName: string;
  overdueItems: DashboardDeadlineItem[];
  upcomingItems: DashboardDeadlineItem[];
  pendingTotal: number;
  appUrl: string;
}

export interface IEmailService {
  isConfigured(): boolean;
  sendTriageSummaryEmail(input: SendTriageSummaryEmailInput): Promise<boolean>;
  sendDeadlineAlertEmail(input: SendDeadlineAlertEmailInput): Promise<boolean>;
}
