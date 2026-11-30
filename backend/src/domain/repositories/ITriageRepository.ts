import type { Demand } from '../entities/Demand';
import type { Triage } from '../entities/Triage';
import type { TriageContextValue } from '../value-objects/TriageContext';
import type { UrgencyValue } from '../value-objects/Urgency';

export interface TriageSummary {
  id: string;
  title: string;
  caveats: string | null;
  contextType: TriageContextValue;
  aiProvider: string;
  isPublic: boolean;
  shareToken: string | null;
  totalDemands: number;
  completedDemands: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface DashboardDeadlineItem {
  demandId: string;
  triageId: string;
  triageTitle: string;
  titulo: string;
  urgencia: UrgencyValue;
  dueDate: Date;
  isOverdue: boolean;
}

export interface DashboardOverview {
  stats: {
    totalTriages: number;
    totalDemands: number;
    pendingDemands: number;
    completedDemands: number;
    highUrgencyPending: number;
    overdueCount: number;
    dueSoonCount: number;
  };
  upcomingDeadlines: DashboardDeadlineItem[];
  recentTriages: TriageSummary[];
}

export interface ITriageRepository {
  create(triage: Triage): Promise<Triage>;
  findByIdForUser(id: string, userId: string): Promise<Triage | null>;
  findByShareToken(shareToken: string): Promise<Triage | null>;
  listByUser(userId: string): Promise<TriageSummary[]>;
  getDashboardOverview(userId: string): Promise<DashboardOverview>;
  updateShareStatus(
    id: string,
    userId: string,
    isPublic: boolean,
    shareToken: string | null
  ): Promise<Triage | null>;
  delete(id: string, userId: string): Promise<boolean>;

  addDemand(demand: Demand): Promise<Demand>;
  findDemandById(demandId: string, triageId: string): Promise<Demand | null>;
  updateDemand(demand: Demand): Promise<Demand>;
  deleteDemand(demandId: string, triageId: string): Promise<boolean>;
}
