import { useContext } from 'react';
import { TriageJobContext } from '../contexts/triageJobContextInstance';

export function useTriageJobs() {
  const ctx = useContext(TriageJobContext);
  if (!ctx) {
    throw new Error('useTriageJobs deve ser usado dentro de TriageJobProvider');
  }
  return ctx;
}
