import type { Demand } from '../entities/Demand';
import type { Triage } from '../entities/Triage';
import type { CategoryValue } from '../value-objects/Category';
import type { EffortValue } from '../value-objects/Effort';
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

export interface DashboardDemandItem {
  demandId: string;
  triageId: string;
  triageTitle: string;
  titulo: string;
  categoria: CategoryValue;
  urgencia: UrgencyValue;
  esforco: EffortValue;
  proximoPasso: string;
  dueDate: Date | null;
  concluida: boolean;
  isOverdue: boolean;
  isDueSoon: boolean;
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
  demands: DashboardDemandItem[];
}

export interface ITriageRepository {
  create(triage: Triage): Promise<Triage>;
  findByIdForUser(id: string, userId: string): Promise<Triage | null>;
  findByShareToken(shareToken: string): Promise<Triage | null>;
  listByUser(userId: string): Promise<TriageSummary[]>;
  getDashboardOverview(userId: string): Promise<DashboardOverview>;
  countDailyAiTriagesByUser(userId: string, since: Date): Promise<number>;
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
