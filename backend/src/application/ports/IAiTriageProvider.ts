import type { CategoryValue } from '../../domain/value-objects/Category';
import type { EffortValue } from '../../domain/value-objects/Effort';
import type { UrgencyValue } from '../../domain/value-objects/Urgency';

export type AiTriageMode = 'auto' | 'demo';

export interface AiDemandResult {
  titulo: string;
  descricaoOriginal: string;
  categoria: CategoryValue;
  urgencia: UrgencyValue;
  esforco: EffortValue;
  proximoPasso: string;
  justificativa: string;
}

export interface AiTriageResult {
  provider: string;
  demandas: AiDemandResult[];
}

export interface IAiTriageProvider {
  readonly name: string;
  triage(rawText: string, mode?: AiTriageMode): Promise<AiTriageResult>;
}
