export type Urgencia = 'Alta' | 'Média' | 'Baixa';
export type Esforco = 'P' | 'M' | 'G';
export type Categoria = 'Estudo' | 'Freela' | 'Equipe' | 'Pessoal';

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
  aiProvider: string;
  shareToken: string | null;
  isPublic: boolean;
  demands: Demand[];
  createdAt: string;
  updatedAt: string;
}
