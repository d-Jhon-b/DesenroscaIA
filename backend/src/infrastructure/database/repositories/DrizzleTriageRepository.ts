import { and, asc, desc, eq } from 'drizzle-orm';
import { Demand } from '../../../domain/entities/Demand';
import { Triage } from '../../../domain/entities/Triage';
import type {
  ITriageRepository,
  TriageSummary,
} from '../../../domain/repositories/ITriageRepository';
import { TriageContext } from '../../../domain/value-objects/TriageContext';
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
