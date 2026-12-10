import type { CategoryValue } from '../../domain/value-objects/Category';
import type { EffortValue } from '../../domain/value-objects/Effort';
import type {
  TriageContextInput,
  TriageContextValue,
} from '../../domain/value-objects/TriageContext';
import type { UrgencyValue } from '../../domain/value-objects/Urgency';

export type AiTriageMode = 'auto' | 'gemini-fast' | 'gemini' | 'groq' | 'demo';

export interface AiTriageOptions {
  mode?: AiTriageMode;
  caveats?: string | null;
  contextType?: TriageContextInput;
}

export interface AiDemandResult {
  titulo: string;
  descricaoOriginal: string;
  categoria: CategoryValue;
  urgencia: UrgencyValue;
  esforco: EffortValue;
  proximoPasso: string;
  justificativa: string;
  detalhes: string | null;
  prazoEm: string | null;
}

export interface AiTriageResult {
  provider: string;
  contextType: TriageContextValue;
  demandas: AiDemandResult[];
}

export interface IAiTriageProvider {
  readonly name: string;
  triage(rawText: string, options?: AiTriageOptions): Promise<AiTriageResult>;
}
