import type { AiQuotaStatus } from '../../application/use-cases/triage/GetAiQuotaUseCase';
import type { Demand } from '../../domain/entities/Demand';
import type { Triage } from '../../domain/entities/Triage';
import type {
  DashboardOverview,
  TriageSummary,
} from '../../domain/repositories/ITriageRepository';

export class TriagePresenter {
  public static demandToHTTP(demand: Demand) {
    return {
      id: demand.id,
      triageId: demand.triageId,
      titulo: demand.titulo,
      descricaoOriginal: demand.descricaoOriginal,
      categoria: demand.categoria,
      urgencia: demand.urgencia,
      esforco: demand.esforco,
      proximoPasso: demand.proximoPasso,
      justificativa: demand.justificativa,
      detalhes: demand.detalhes,
      dueDate: demand.dueDate ? demand.dueDate.toISOString() : null,
      concluida: demand.concluida,
      ordem: demand.ordem,
      createdAt: demand.createdAt.toISOString(),
      updatedAt: demand.updatedAt.toISOString(),
    };
  }

  public static toHTTP(triage: Triage) {
    return {
      id: triage.id,
      userId: triage.userId,
      title: triage.title,
      rawInput: triage.rawInput,
      caveats: triage.caveats,
      contextType: triage.contextType,
      aiProvider: triage.aiProvider,
      shareToken: triage.shareToken,
      isPublic: triage.isPublic,
      demands: triage.demands.map((d) => TriagePresenter.demandToHTTP(d)),
      createdAt: triage.createdAt.toISOString(),
      updatedAt: triage.updatedAt.toISOString(),
    };
  }

  public static toPublicHTTP(triage: Triage) {
    return {
      title: triage.title,
      caveats: triage.caveats,
      contextType: triage.contextType,
      aiProvider: triage.aiProvider,
      demands: triage.demands.map((d) => ({
        id: d.id,
        titulo: d.titulo,
        categoria: d.categoria,
        urgencia: d.urgencia,
        esforco: d.esforco,
        proximoPasso: d.proximoPasso,
        justificativa: d.justificativa,
        detalhes: d.detalhes,
        dueDate: d.dueDate ? d.dueDate.toISOString() : null,
        concluida: d.concluida,
        ordem: d.ordem,
      })),
      createdAt: triage.createdAt.toISOString(),
      updatedAt: triage.updatedAt.toISOString(),
    };
  }

  public static toSummaryHTTP(summary: TriageSummary) {
    return {
      id: summary.id,
      title: summary.title,
      caveats: summary.caveats,
      contextType: summary.contextType,
      aiProvider: summary.aiProvider,
      isPublic: summary.isPublic,
      shareToken: summary.shareToken,
      totalDemands: summary.totalDemands,
      completedDemands: summary.completedDemands,
      createdAt: summary.createdAt.toISOString(),
      updatedAt: summary.updatedAt.toISOString(),
    };
  }

  public static toDashboardHTTP(
    overview: DashboardOverview,
    aiQuota?: AiQuotaStatus
  ) {
    return {
      stats: overview.stats,
      upcomingDeadlines: overview.upcomingDeadlines.map((item) => ({
        demandId: item.demandId,
        triageId: item.triageId,
        triageTitle: item.triageTitle,
        titulo: item.titulo,
        urgencia: item.urgencia,
        dueDate: item.dueDate.toISOString(),
        isOverdue: item.isOverdue,
      })),
      recentTriages: overview.recentTriages.map((s) =>
        TriagePresenter.toSummaryHTTP(s)
      ),
      demands: overview.demands.map((d) => ({
        demandId: d.demandId,
        triageId: d.triageId,
        triageTitle: d.triageTitle,
        titulo: d.titulo,
        categoria: d.categoria,
        urgencia: d.urgencia,
        esforco: d.esforco,
        proximoPasso: d.proximoPasso,
        dueDate: d.dueDate ? d.dueDate.toISOString() : null,
        concluida: d.concluida,
        isOverdue: d.isOverdue,
        isDueSoon: d.isDueSoon,
      })),
      ...(aiQuota ? { aiQuota } : {}),
    };
  }
}
