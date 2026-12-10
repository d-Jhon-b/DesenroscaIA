import { and, asc, desc, eq, gte, inArray, ne, notLike, sql } from 'drizzle-orm';
import { Demand } from '../../../domain/entities/Demand';
import { Triage } from '../../../domain/entities/Triage';
import type {
  DashboardDeadlineItem,
  DashboardDemandItem,
  DashboardOverview,
  ITriageRepository,
  TriageSummary,
} from '../../../domain/repositories/ITriageRepository';
import { Category } from '../../../domain/value-objects/Category';
import { Effort } from '../../../domain/value-objects/Effort';
import { TriageContext } from '../../../domain/value-objects/TriageContext';
import { Urgency } from '../../../domain/value-objects/Urgency';
import { getDb } from '../index';
import {
  demands,
  triages,
  type DemandRow,
  type TriageRow,
} from '../schema';

function demandToDomain(row: DemandRow): Demand {
  return Demand.create({
    id: row.id,
    triageId: row.triageId,
    titulo: row.titulo,
    descricaoOriginal: row.descricaoOriginal,
    categoria: row.categoria,
    urgencia: row.urgencia,
    esforco: row.esforco,
    proximoPasso: row.proximoPasso,
    justificativa: row.justificativa,
    detalhes: row.detalhes,
    dueDate: row.dueDate,
    concluida: row.concluida,
    ordem: row.ordem,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}

function triageToDomain(row: TriageRow, demandRows: DemandRow[]): Triage {
  return Triage.create({
    id: row.id,
    userId: row.userId,
    title: row.title,
    rawInput: row.rawInput,
    caveats: row.caveats,
    contextType: row.contextType,
    aiProvider: row.aiProvider,
    shareToken: row.shareToken,
    isPublic: row.isPublic,
    demands: demandRows.map(demandToDomain),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}

export class DrizzleTriageRepository implements ITriageRepository {
  public async create(triage: Triage): Promise<Triage> {
    const db = getDb();

    const [insertedTriage] = await db
      .insert(triages)
      .values({
        id: triage.id,
        userId: triage.userId,
        title: triage.title,
        rawInput: triage.rawInput,
        caveats: triage.caveats,
        contextType: triage.contextType,
        aiProvider: triage.aiProvider,
        shareToken: triage.shareToken,
        isPublic: triage.isPublic,
        createdAt: triage.createdAt,
        updatedAt: triage.updatedAt,
      })
      .returning();

    let insertedDemands: DemandRow[] = [];
    if (triage.demands.length > 0) {
      insertedDemands = await db
        .insert(demands)
        .values(
          triage.demands.map((d, index) => ({
            id: d.id,
            triageId: insertedTriage.id,
            titulo: d.titulo,
            descricaoOriginal: d.descricaoOriginal,
            categoria: d.categoria,
            urgencia: d.urgencia,
            esforco: d.esforco,
            proximoPasso: d.proximoPasso,
            justificativa: d.justificativa,
            detalhes: d.detalhes,
            dueDate: d.dueDate,
            concluida: d.concluida,
            ordem: d.ordem || index,
            createdAt: d.createdAt,
            updatedAt: d.updatedAt,
          }))
        )
        .returning();
    }

    return triageToDomain(insertedTriage, insertedDemands);
  }

  public async findByIdForUser(id: string, userId: string): Promise<Triage | null> {
    const db = getDb();
    const rows = await db
      .select()
      .from(triages)
      .where(and(eq(triages.id, id), eq(triages.userId, userId)))
      .limit(1);

    if (!rows[0]) return null;

    const demandRows = await db
      .select()
      .from(demands)
      .where(eq(demands.triageId, id))
      .orderBy(asc(demands.ordem));

    return triageToDomain(rows[0], demandRows);
  }

  public async findByShareToken(shareToken: string): Promise<Triage | null> {
    const db = getDb();
    const rows = await db
      .select()
      .from(triages)
      .where(and(eq(triages.shareToken, shareToken), eq(triages.isPublic, true)))
      .limit(1);

    if (!rows[0]) return null;

    const demandRows = await db
      .select()
      .from(demands)
      .where(eq(demands.triageId, rows[0].id))
      .orderBy(asc(demands.ordem));

    return triageToDomain(rows[0], demandRows);
  }

  public async listByUser(userId: string): Promise<TriageSummary[]> {
    const db = getDb();
    const triageRows = await db
      .select()
      .from(triages)
      .where(eq(triages.userId, userId))
      .orderBy(desc(triages.createdAt));

    if (triageRows.length === 0) return [];

    const summaries: TriageSummary[] = [];
    for (const row of triageRows) {
      const demandRows = await db
        .select({ concluida: demands.concluida })
        .from(demands)
        .where(eq(demands.triageId, row.id));

      summaries.push({
        id: row.id,
        title: row.title,
        caveats: row.caveats,
        contextType: TriageContext.create(row.contextType).toString(),
        aiProvider: row.aiProvider,
        isPublic: row.isPublic,
        shareToken: row.shareToken,
        totalDemands: demandRows.length,
        completedDemands: demandRows.filter((d) => d.concluida).length,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      });
    }

    return summaries;
  }

  public async getDashboardOverview(userId: string): Promise<DashboardOverview> {
    const db = getDb();
    const triageRows = await db
      .select()
      .from(triages)
      .where(eq(triages.userId, userId))
      .orderBy(desc(triages.createdAt));

    if (triageRows.length === 0) {
      return {
        stats: {
          totalTriages: 0,
          totalDemands: 0,
          pendingDemands: 0,
          completedDemands: 0,
          highUrgencyPending: 0,
          overdueCount: 0,
          dueSoonCount: 0,
        },
        upcomingDeadlines: [],
        recentTriages: [],
        demands: [],
      };
    }

    const triageIds = triageRows.map((t) => t.id);
    const triageTitleMap = new Map(triageRows.map((t) => [t.id, t.title]));
    const allDemands = await db
      .select()
      .from(demands)
      .where(inArray(demands.triageId, triageIds));

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const soonThreshold = new Date(startOfToday.getTime() + 1000 * 60 * 60 * 48);

    let completedDemands = 0;
    let highUrgencyPending = 0;
    let overdueCount = 0;
    let dueSoonCount = 0;

    const deadlines: DashboardDeadlineItem[] = [];
    const dashboardDemands: DashboardDemandItem[] = [];
    const demandCountsByTriage = new Map<string, { total: number; completed: number }>();

    for (const d of allDemands) {
      const current = demandCountsByTriage.get(d.triageId) ?? { total: 0, completed: 0 };
      current.total += 1;
      const urgency = Urgency.create(d.urgencia).toString();
      const effort = Effort.create(d.esforco).toString();
      const category = Category.create(d.categoria).toString();
      const triageTitle = triageTitleMap.get(d.triageId) ?? 'Triagem';
      let isOverdue = false;
      let isDueSoon = false;

      if (d.concluida) {
        current.completed += 1;
        completedDemands += 1;
      } else {
        if (urgency === 'Alta') {
          highUrgencyPending += 1;
        }
        if (d.dueDate) {
          isOverdue = d.dueDate < startOfToday;
          if (isOverdue) {
            overdueCount += 1;
          } else if (d.dueDate <= soonThreshold) {
            isDueSoon = true;
            dueSoonCount += 1;
          }
          deadlines.push({
            demandId: d.id,
            triageId: d.triageId,
            triageTitle,
            titulo: d.titulo,
            urgencia: urgency,
            dueDate: d.dueDate,
            isOverdue,
          });
        }
      }

      dashboardDemands.push({
        demandId: d.id,
        triageId: d.triageId,
        triageTitle,
        titulo: d.titulo,
        categoria: category,
        urgencia: urgency,
        esforco: effort,
        proximoPasso: d.proximoPasso,
        dueDate: d.dueDate,
        concluida: d.concluida,
        isOverdue,
        isDueSoon,
      });

      demandCountsByTriage.set(d.triageId, current);
    }

    deadlines.sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());

    const urgencyWeight = { Alta: 3, Média: 2, Baixa: 1 } as const;
    dashboardDemands.sort((a, b) => {
      if (a.concluida !== b.concluida) return a.concluida ? 1 : -1;
      if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1;
      if (urgencyWeight[b.urgencia] !== urgencyWeight[a.urgencia]) {
        return urgencyWeight[b.urgencia] - urgencyWeight[a.urgencia];
      }
      if (a.dueDate && b.dueDate) {
        return a.dueDate.getTime() - b.dueDate.getTime();
      }
      return a.dueDate ? -1 : b.dueDate ? 1 : 0;
    });

    const recentTriages: TriageSummary[] = triageRows.slice(0, 5).map((row) => {
      const counts = demandCountsByTriage.get(row.id) ?? { total: 0, completed: 0 };
      return {
        id: row.id,
        title: row.title,
        caveats: row.caveats,
        contextType: TriageContext.create(row.contextType).toString(),
        aiProvider: row.aiProvider,
        isPublic: row.isPublic,
        shareToken: row.shareToken,
        totalDemands: counts.total,
        completedDemands: counts.completed,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      };
    });

    return {
      stats: {
        totalTriages: triageRows.length,
        totalDemands: allDemands.length,
        pendingDemands: allDemands.length - completedDemands,
        completedDemands,
        highUrgencyPending,
        overdueCount,
        dueSoonCount,
      },
      upcomingDeadlines: deadlines.slice(0, 8),
      recentTriages,
      demands: dashboardDemands,
    };
  }

  public async countDailyAiTriagesByUser(
    userId: string,
    since: Date
  ): Promise<number> {
    const db = getDb();
    const rows = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(triages)
      .where(
        and(
          eq(triages.userId, userId),
          gte(triages.createdAt, since),
          ne(triages.aiProvider, 'mock'),
          notLike(triages.aiProvider, 'demo%')
        )
      );

    return Number(rows[0]?.count ?? 0);
  }

  public async updateShareStatus(
    id: string,
    userId: string,
    isPublic: boolean,
    shareToken: string | null
  ): Promise<Triage | null> {
    const db = getDb();
    const updated = await db
      .update(triages)
      .set({
        isPublic,
        shareToken,
        updatedAt: new Date(),
      })
      .where(and(eq(triages.id, id), eq(triages.userId, userId)))
      .returning();

    if (!updated[0]) return null;

    const demandRows = await db
      .select()
      .from(demands)
      .where(eq(demands.triageId, id))
      .orderBy(asc(demands.ordem));

    return triageToDomain(updated[0], demandRows);
  }

  public async delete(id: string, userId: string): Promise<boolean> {
    const db = getDb();
    const deleted = await db
      .delete(triages)
      .where(and(eq(triages.id, id), eq(triages.userId, userId)))
      .returning({ id: triages.id });

    return deleted.length > 0;
  }

  public async addDemand(demand: Demand): Promise<Demand> {
    const db = getDb();
    const [inserted] = await db
      .insert(demands)
      .values({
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
        dueDate: demand.dueDate,
        concluida: demand.concluida,
        ordem: demand.ordem,
        createdAt: demand.createdAt,
        updatedAt: demand.updatedAt,
      })
      .returning();

    return demandToDomain(inserted);
  }

  public async findDemandById(demandId: string, triageId: string): Promise<Demand | null> {
    const db = getDb();
    const rows = await db
      .select()
      .from(demands)
      .where(and(eq(demands.id, demandId), eq(demands.triageId, triageId)))
      .limit(1);

    return rows[0] ? demandToDomain(rows[0]) : null;
  }

  public async updateDemand(demand: Demand): Promise<Demand> {
    const db = getDb();
    const [updated] = await db
      .update(demands)
      .set({
        titulo: demand.titulo,
        descricaoOriginal: demand.descricaoOriginal,
        categoria: demand.categoria,
        urgencia: demand.urgencia,
        esforco: demand.esforco,
        proximoPasso: demand.proximoPasso,
        justificativa: demand.justificativa,
        detalhes: demand.detalhes,
        dueDate: demand.dueDate,
        concluida: demand.concluida,
        ordem: demand.ordem,
        updatedAt: demand.updatedAt,
      })
      .where(and(eq(demands.id, demand.id), eq(demands.triageId, demand.triageId)))
      .returning();

    return demandToDomain(updated);
  }

  public async deleteDemand(demandId: string, triageId: string): Promise<boolean> {
    const db = getDb();
    const deleted = await db
      .delete(demands)
      .where(and(eq(demands.id, demandId), eq(demands.triageId, triageId)))
      .returning({ id: demands.id });

    return deleted.length > 0;
  }
}
