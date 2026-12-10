const SAO_PAULO_TIMEZONE = 'America/Sao_Paulo';

export interface DailyQuotaWindow {
  startOfDay: Date;
  resetsAt: Date;
}

export function getSaoPauloDailyWindow(referenceDate: Date = new Date()): DailyQuotaWindow {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: SAO_PAULO_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const datePart = formatter.format(referenceDate);
  const startOfDay = new Date(`${datePart}T00:00:00-03:00`);
  const resetsAt = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);
  return { startOfDay, resetsAt };
}
