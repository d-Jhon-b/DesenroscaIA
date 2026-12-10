import { createContext } from 'react';
import type {
  AiTriageMode,
  TriageContextOption,
} from '../types/models';

export type TriageJobStatus = 'processing' | 'completed' | 'failed';

export interface TriageJobTicket {
  ticketId: string;
  title: string;
  contextLabel: string;
  contextType: TriageContextOption;
  mode: AiTriageMode;
  status: TriageJobStatus;
  startedAt: number;
  createdTriageId?: string;
  createdTriageTitle?: string;
  totalDemands?: number;
  errorMessage?: string;
  errorCode?: string;
  errorStatus?: number;
}

export interface StartTriageJobInput {
  title?: string;
  rawInput: string;
  caveats?: string;
  contextType?: TriageContextOption;
  mode: AiTriageMode;
  contextLabel: string;
}

export interface TriageJobContextValue {
  tickets: TriageJobTicket[];
  activeModalTicket: TriageJobTicket | null;
  hasProcessingTicket: boolean;
  startTriageJob: (input: StartTriageJobInput) => TriageJobTicket;
  openTicketModal: (ticketId: string) => void;
  minimizeModal: () => void;
  dismissTicket: (ticketId: string) => void;
}

export const TriageJobContext = createContext<TriageJobContextValue | null>(null);
