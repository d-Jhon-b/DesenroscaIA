import type {
  DashboardOverview,
  PublicTriage,
  Triage,
  TriageSummary,
} from '../types/models';

const LIST_CACHE_KEY = 'desenroscaia:cache:triages:v1';
const DASHBOARD_CACHE_KEY = 'desenroscaia:cache:dashboard:v1';
const DETAIL_PREFIX = 'desenroscaia:cache:triage:v1:';
const PUBLIC_PREFIX = 'desenroscaia:cache:public:v1:';

export const offlineCache = {
  saveDashboard(overview: DashboardOverview): void {
    try {
      localStorage.setItem(DASHBOARD_CACHE_KEY, JSON.stringify(overview));
    } catch {
      return;
    }
  },

  loadDashboard(): DashboardOverview | null {
    try {
      const raw = localStorage.getItem(DASHBOARD_CACHE_KEY);
      return raw ? (JSON.parse(raw) as DashboardOverview) : null;
    } catch {
      return null;
    }
  },
  saveTriageList(triages: TriageSummary[]): void {
    try {
      localStorage.setItem(LIST_CACHE_KEY, JSON.stringify(triages));
    } catch {
      return;
    }
  },

  loadTriageList(): TriageSummary[] | null {
    try {
      const raw = localStorage.getItem(LIST_CACHE_KEY);
      return raw ? (JSON.parse(raw) as TriageSummary[]) : null;
    } catch {
      return null;
    }
  },

  saveTriageDetail(triage: Triage): void {
    try {
      localStorage.setItem(`${DETAIL_PREFIX}${triage.id}`, JSON.stringify(triage));
    } catch {
      return;
    }
  },

  loadTriageDetail(id: string): Triage | null {
    try {
      const raw = localStorage.getItem(`${DETAIL_PREFIX}${id}`);
      return raw ? (JSON.parse(raw) as Triage) : null;
    } catch {
      return null;
    }
  },

  savePublicTriage(shareToken: string, triage: PublicTriage): void {
    try {
      localStorage.setItem(`${PUBLIC_PREFIX}${shareToken}`, JSON.stringify(triage));
    } catch {
      return;
    }
  },

  loadPublicTriage(shareToken: string): PublicTriage | null {
    try {
      const raw = localStorage.getItem(`${PUBLIC_PREFIX}${shareToken}`);
      return raw ? (JSON.parse(raw) as PublicTriage) : null;
    } catch {
      return null;
    }
  },
};
