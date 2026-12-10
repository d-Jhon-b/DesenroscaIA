export type Urgencia = 'Alta' | 'Média' | 'Baixa';
export type Esforco = 'P' | 'M' | 'G';
export type Categoria = 'Estudo' | 'Freela' | 'Equipe' | 'Pessoal';
export type TriageContextType =
  | 'TRABALHO'
  | 'DIA A DIA'
  | 'SERVIÇO'
  | 'EVENTO'
  | 'OUTROS';
export type TriageContextOption = 'AUTO' | TriageContextType;
export type AiTriageMode = 'auto' | 'gemini-fast' | 'gemini' | 'groq' | 'demo';

export type AuthProviderType = 'local' | 'google' | 'hybrid';

export interface User {
  id: string;
  name: string;
  email: string;
  authProvider: AuthProviderType;
  avatarUrl: string | null;
  emailVerified: boolean;
  emailNotificationsEnabled: boolean;
  hasGoogleLinked: boolean;
  createdAt: string;
}

export interface Demand {
  id: string;
  triageId: string;
  titulo: string;
  descricaoOriginal: string;
  categoria: Categoria;
  urgencia: Urgencia;
  esforco: Esforco;
  proximoPasso: string;
  justificativa: string;
  detalhes: string | null;
  dueDate: string | null;
  concluida: boolean;
  ordem: number;
  createdAt: string;
  updatedAt: string;
}

export interface Triage {
  id: string;
  userId: string;
  title: string;
  rawInput: string;
  caveats: string | null;
  contextType: TriageContextType;
  aiProvider: string;
  shareToken: string | null;
  isPublic: boolean;
  demands: Demand[];
  createdAt: string;
  updatedAt: string;
}

export interface TriageSummary {
  id: string;
  title: string;
  caveats: string | null;
  contextType: TriageContextType;
  aiProvider: string;
  isPublic: boolean;
  shareToken: string | null;
  totalDemands: number;
  completedDemands: number;
  createdAt: string;
  updatedAt: string;
}

export interface PublicDemand {
  id: string;
  titulo: string;
  categoria: Categoria;
  urgencia: Urgencia;
  esforco: Esforco;
  proximoPasso: string;
  justificativa: string;
  detalhes: string | null;
  dueDate: string | null;
  concluida: boolean;
  ordem: number;
}

export interface PublicTriage {
  title: string;
  caveats: string | null;
  contextType: TriageContextType;
  aiProvider: string;
  demands: PublicDemand[];
  createdAt: string;
  updatedAt: string;
}

export interface DashboardDeadlineItem {
  demandId: string;
  triageId: string;
  triageTitle: string;
  titulo: string;
  urgencia: Urgencia;
  dueDate: string;
  isOverdue: boolean;
}

export interface DashboardDemandItem {
  demandId: string;
  triageId: string;
  triageTitle: string;
  titulo: string;
  categoria: Categoria;
  urgencia: Urgencia;
  esforco: Esforco;
  proximoPasso: string;
  dueDate: string | null;
  concluida: boolean;
  isOverdue: boolean;
  isDueSoon: boolean;
}

export interface AiQuotaStatus {
  usedToday: number;
  dailyLimit: number;
  remainingToday: number;
  resetsAt: string;
}

export interface SendDeadlineSummaryResult {
  sent: boolean;
  configured: boolean;
  overdueCount: number;
  dueSoonCount: number;
  pendingDemands: number;
  message: string;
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
  demands?: DashboardDemandItem[];
  aiQuota?: AiQuotaStatus;
}
