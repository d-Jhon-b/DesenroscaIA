import type {
  AiQuotaStatus,
  AiTriageMode,
  Categoria,
  DashboardOverview,
  Demand,
  Esforco,
  PublicTriage,
  SendDeadlineSummaryResult,
  Triage,
  TriageContextOption,
  TriageSummary,
  Urgencia,
} from '../types/models';
import { apiRequest } from './api';
import { offlineCache } from './offlineCache';

export const triageService = {
  async create(input: {
    title?: string;
    rawInput: string;
    caveats?: string;
    contextType?: TriageContextOption;
    mode: AiTriageMode;
  }) {
    const response = await apiRequest<{ triage: Triage }>('/triages', {
      method: 'POST',
      body: input,
    });
    offlineCache.saveTriageDetail(response.triage);
    return response.triage;
  },

  async getDashboardOverview(): Promise<{
    overview: DashboardOverview;
    fromCache: boolean;
  }> {
    try {
      const overview = await apiRequest<DashboardOverview>(
        '/triages/dashboard/overview'
      );
      offlineCache.saveDashboard(overview);
      return { overview, fromCache: false };
    } catch (error) {
      const cached = offlineCache.loadDashboard();
      if (cached && !navigator.onLine) {
        return { overview: cached, fromCache: true };
      }
      throw error;
    }
  },

  async list(): Promise<{ triages: TriageSummary[]; fromCache: boolean }> {
    try {
      const response = await apiRequest<{ triages: TriageSummary[] }>('/triages');
      offlineCache.saveTriageList(response.triages);
      return { triages: response.triages, fromCache: false };
    } catch (error) {
      const cached = offlineCache.loadTriageList();
      if (cached && !navigator.onLine) {
        return { triages: cached, fromCache: true };
      }
      throw error;
    }
  },

  async getById(id: string): Promise<{ triage: Triage; fromCache: boolean }> {
    try {
      const response = await apiRequest<{ triage: Triage }>(`/triages/${id}`);
      offlineCache.saveTriageDetail(response.triage);
      return { triage: response.triage, fromCache: false };
    } catch (error) {
      const cached = offlineCache.loadTriageDetail(id);
      if (cached && !navigator.onLine) {
        return { triage: cached, fromCache: true };
      }
      throw error;
    }
  },

  delete(id: string) {
    return apiRequest<void>(`/triages/${id}`, { method: 'DELETE' });
  },

  async toggleShare(id: string, isPublic: boolean) {
    const response = await apiRequest<{ triage: Triage }>(`/triages/${id}/share`, {
      method: 'PATCH',
      body: { isPublic },
    });
    offlineCache.saveTriageDetail(response.triage);
    return response.triage;
  },

  exportMarkdown(id: string) {
    return apiRequest<{ filename: string; markdown: string }>(
      `/triages/${id}/export/markdown`
    );
  },

  async addDemand(
    triageId: string,
    input: {
      titulo: string;
      categoria: Categoria;
      urgencia: Urgencia;
      esforco: Esforco;
      proximoPasso: string;
      justificativa?: string;
      detalhes?: string | null;
      dueDate?: string | null;
    }
  ) {
    const response = await apiRequest<{ demand: Demand }>(
      `/triages/${triageId}/demands`,
      {
        method: 'POST',
        body: input,
      }
    );
    return response.demand;
  },

  async updateDemand(
    triageId: string,
    demandId: string,
    changes: Partial<{
      titulo: string;
      categoria: Categoria;
      urgencia: Urgencia;
      esforco: Esforco;
      proximoPasso: string;
      justificativa: string;
      detalhes: string | null;
      dueDate: string | null;
      concluida: boolean;
    }>
  ) {
    const response = await apiRequest<{ demand: Demand }>(
      `/triages/${triageId}/demands/${demandId}`,
      {
        method: 'PATCH',
        body: changes,
      }
    );
    return response.demand;
  },

  deleteDemand(triageId: string, demandId: string) {
    return apiRequest<void>(`/triages/${triageId}/demands/${demandId}`, {
      method: 'DELETE',
    });
  },

  async getAiQuota(): Promise<AiQuotaStatus> {
    const response = await apiRequest<{ quota: AiQuotaStatus }>(
      '/triages/ai-quota'
    );
    return response.quota;
  },

  sendDeadlineSummary(): Promise<SendDeadlineSummaryResult> {
    return apiRequest<SendDeadlineSummaryResult>(
      '/triages/notifications/send-summary',
      { method: 'POST' }
    );
  },

  async getPublicByToken(
    shareToken: string
  ): Promise<{ triage: PublicTriage; fromCache: boolean }> {
    try {
      const response = await apiRequest<{ triage: PublicTriage }>(
        `/public/triages/${shareToken}`,
        { authenticated: false }
      );
      offlineCache.savePublicTriage(shareToken, response.triage);
      return { triage: response.triage, fromCache: false };
    } catch (error) {
      const cached = offlineCache.loadPublicTriage(shareToken);
      if (cached && !navigator.onLine) {
        return { triage: cached, fromCache: true };
      }
      throw error;
    }
  },
};
