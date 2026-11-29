export type Urgencia = 'Alta' | 'Média' | 'Baixa';
export type Esforco = 'P' | 'M' | 'G';
export type Categoria = 'Estudo' | 'Freela' | 'Equipe' | 'Pessoal';
export type AiTriageMode = 'auto' | 'demo';

export interface User {
  id: string;
  name: string;
  email: string;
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
  concluida: boolean;
  ordem: number;
}

export interface PublicTriage {
  title: string;
  caveats: string | null;
  aiProvider: string;
  demands: PublicDemand[];
  createdAt: string;
  updatedAt: string;
}
