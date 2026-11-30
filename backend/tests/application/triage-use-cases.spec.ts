import { describe, expect, it } from 'vitest';
import { AddDemandUseCase } from '../../src/application/use-cases/demand/AddDemandUseCase';
import { DeleteDemandUseCase } from '../../src/application/use-cases/demand/DeleteDemandUseCase';
import { UpdateDemandUseCase } from '../../src/application/use-cases/demand/UpdateDemandUseCase';
import { CreateTriageWithAiUseCase } from '../../src/application/use-cases/triage/CreateTriageWithAiUseCase';
import { DeleteTriageUseCase } from '../../src/application/use-cases/triage/DeleteTriageUseCase';
import { ExportTriageMarkdownUseCase } from '../../src/application/use-cases/triage/ExportTriageMarkdownUseCase';
import { GetDashboardOverviewUseCase } from '../../src/application/use-cases/triage/GetDashboardOverviewUseCase';
import { GetPublicTriageUseCase } from '../../src/application/use-cases/triage/GetPublicTriageUseCase';
import { GetTriageByIdUseCase } from '../../src/application/use-cases/triage/GetTriageByIdUseCase';
import { ListUserTriagesUseCase } from '../../src/application/use-cases/triage/ListUserTriagesUseCase';
import { ToggleShareTriageUseCase } from '../../src/application/use-cases/triage/ToggleShareTriageUseCase';
import type { Demand } from '../../src/domain/entities/Demand';
import { Triage } from '../../src/domain/entities/Triage';
import { NotFoundDomainError } from '../../src/domain/errors/DomainError';
import type {
  DashboardDeadlineItem,
  DashboardOverview,
  ITriageRepository,
  TriageSummary,
} from '../../src/domain/repositories/ITriageRepository';
import { MockAiProvider } from '../../src/infrastructure/ai/MockAiProvider';

class InMemoryTriageRepository implements ITriageRepository {
  private readonly store = new Map<string, { triage: Triage; demands: Demand[] }>();

  public async create(triage: Triage): Promise<Triage> {
    this.store.set(triage.id, { triage, demands: triage.demands });
    return triage;
  }

  public async findByIdForUser(id: string, userId: string): Promise<Triage | null> {
    const entry = this.store.get(id);
    if (!entry || entry.triage.userId !== userId) return null;
    return Triage.create({
      id: entry.triage.id,
      userId: entry.triage.userId,
      title: entry.triage.title,
      rawInput: entry.triage.rawInput,
      caveats: entry.triage.caveats,
      contextType: entry.triage.contextType,
      aiProvider: entry.triage.aiProvider,
      shareToken: entry.triage.shareToken,
      isPublic: entry.triage.isPublic,
      demands: entry.demands,
      createdAt: entry.triage.createdAt,
      updatedAt: entry.triage.updatedAt,
    });
  }

  public async findByShareToken(shareToken: string): Promise<Triage | null> {
    for (const entry of this.store.values()) {
      if (entry.triage.isPublic && entry.triage.shareToken === shareToken) {
        return this.findByIdForUser(entry.triage.id, entry.triage.userId);
      }
    }
    return null;
  }

  public async listByUser(userId: string): Promise<TriageSummary[]> {
    const summaries: TriageSummary[] = [];
    for (const entry of this.store.values()) {
      if (entry.triage.userId === userId) {
        summaries.push({
          id: entry.triage.id,
          title: entry.triage.title,
          caveats: entry.triage.caveats,
          contextType: entry.triage.contextType,
          aiProvider: entry.triage.aiProvider,
          isPublic: entry.triage.isPublic,
          shareToken: entry.triage.shareToken,
          totalDemands: entry.demands.length,
          completedDemands: entry.demands.filter((d) => d.concluida).length,
          createdAt: entry.triage.createdAt,
          updatedAt: entry.triage.updatedAt,
        });
      }
    }
    return summaries;
  }

  public async getDashboardOverview(userId: string): Promise<DashboardOverview> {
    const summaries = await this.listByUser(userId);
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const soonThreshold = new Date(startOfToday.getTime() + 1000 * 60 * 60 * 48);

    let totalDemands = 0;
    let completedDemands = 0;
    let highUrgencyPending = 0;
    let overdueCount = 0;
    let dueSoonCount = 0;
    const upcomingDeadlines: DashboardDeadlineItem[] = [];

    for (const entry of this.store.values()) {
      if (entry.triage.userId !== userId) continue;
      for (const d of entry.demands) {
        totalDemands += 1;
        if (d.concluida) {
          completedDemands += 1;
        } else {
          if (d.urgencia === 'Alta') highUrgencyPending += 1;
          if (d.dueDate) {
            const isOverdue = d.dueDate < startOfToday;
            if (isOverdue) overdueCount += 1;
            else if (d.dueDate <= soonThreshold) dueSoonCount += 1;
            upcomingDeadlines.push({
              demandId: d.id,
              triageId: entry.triage.id,
              triageTitle: entry.triage.title,
              titulo: d.titulo,
              urgencia: d.urgencia,
              dueDate: d.dueDate,
              isOverdue,
            });
          }
        }
      }
    }

    upcomingDeadlines.sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());

    return {
      stats: {
        totalTriages: summaries.length,
        totalDemands,
        pendingDemands: totalDemands - completedDemands,
        completedDemands,
        highUrgencyPending,
        overdueCount,
        dueSoonCount,
      },
      upcomingDeadlines,
      recentTriages: summaries.slice(0, 5),
    };
  }

  public async updateShareStatus(
    id: string,
    userId: string,
    isPublic: boolean,
    shareToken: string | null
  ): Promise<Triage | null> {
    const entry = this.store.get(id);
    if (!entry || entry.triage.userId !== userId) return null;
    if (isPublic && shareToken) {
      entry.triage.activateSharing(shareToken);
    } else {
      entry.triage.revokeSharing();
    }
    return this.findByIdForUser(id, userId);
  }

  public async delete(id: string, userId: string): Promise<boolean> {
    const entry = this.store.get(id);
    if (!entry || entry.triage.userId !== userId) return false;
    return this.store.delete(id);
  }

  public async addDemand(demand: Demand): Promise<Demand> {
    const entry = this.store.get(demand.triageId);
    if (!entry) throw new Error('Triage not found');
    entry.demands.push(demand);
    return demand;
  }

  public async findDemandById(
    demandId: string,
    triageId: string
  ): Promise<Demand | null> {
    const entry = this.store.get(triageId);
    if (!entry) return null;
    return entry.demands.find((d) => d.id === demandId) ?? null;
  }

  public async updateDemand(demand: Demand): Promise<Demand> {
    const entry = this.store.get(demand.triageId);
    if (!entry) throw new Error('Triage not found');
    entry.demands = entry.demands.map((d) => (d.id === demand.id ? demand : d));
    return demand;
  }

  public async deleteDemand(demandId: string, triageId: string): Promise<boolean> {
    const entry = this.store.get(triageId);
    if (!entry) return false;
    const before = entry.demands.length;
    entry.demands = entry.demands.filter((d) => d.id !== demandId);
    return entry.demands.length < before;
  }
}

describe('Triage and Demand Application Use Cases', () => {
  it('creates a triage with AI, lists summaries, and enforces user ownership', async () => {
    const repo = new InMemoryTriageRepository();
    const createUseCase = new CreateTriageWithAiUseCase(repo, new MockAiProvider());
    const listUseCase = new ListUserTriagesUseCase(repo);
    const getUseCase = new GetTriageByIdUseCase(repo);

    const created = await createUseCase.execute({
      userId: 'user-1',
      title: 'Demandas da semana',
      rawInput:
        'Cliente pediu ajuste no checkout amanhã. Revisar slides do seminário de sexta.',
      mode: 'demo',
    });

    expect(created.demands.length).toBeGreaterThanOrEqual(2);
    expect(created.aiProvider).toBe('mock');

    const summaries = await listUseCase.execute('user-1');
    expect(summaries).toHaveLength(1);
    expect(summaries[0].totalDemands).toBe(created.demands.length);

    await expect(getUseCase.execute(created.id, 'user-2')).rejects.toThrow(
      NotFoundDomainError
    );
  });

  it('activates public share token, fetches publicly, and blocks access after revoking', async () => {
    const repo = new InMemoryTriageRepository();
    const createUseCase = new CreateTriageWithAiUseCase(repo, new MockAiProvider());
    const toggleShareUseCase = new ToggleShareTriageUseCase(repo);
    const getPublicUseCase = new GetPublicTriageUseCase(repo);

    const triage = await createUseCase.execute({
      userId: 'user-1',
      rawInput: 'Responder João sobre o grupo e ajustar checkout urgente.',
      mode: 'demo',
    });

    const shared = await toggleShareUseCase.execute({
      triageId: triage.id,
      userId: 'user-1',
      isPublic: true,
    });
    expect(shared.isPublic).toBe(true);
    expect(shared.shareToken).toBeTruthy();

    const publicView = await getPublicUseCase.execute(shared.shareToken!);
    expect(publicView.id).toBe(triage.id);

    await toggleShareUseCase.execute({
      triageId: triage.id,
      userId: 'user-1',
      isPublic: false,
    });

    await expect(getPublicUseCase.execute(shared.shareToken!)).rejects.toThrow(
      NotFoundDomainError
    );
  });

  it('supports adding, updating, deleting demands, exporting markdown, and deleting triage', async () => {
    const repo = new InMemoryTriageRepository();
    const createUseCase = new CreateTriageWithAiUseCase(repo, new MockAiProvider());
    const addDemandUseCase = new AddDemandUseCase(repo);
    const updateDemandUseCase = new UpdateDemandUseCase(repo);
    const deleteDemandUseCase = new DeleteDemandUseCase(repo);
    const exportMdUseCase = new ExportTriageMarkdownUseCase(repo);
    const deleteTriageUseCase = new DeleteTriageUseCase(repo);

    const triage = await createUseCase.execute({
      userId: 'user-1',
      title: 'Checklist Sprint',
      rawInput: 'Ajustar checkout mobile urgente amanhã.',
      mode: 'demo',
    });

    const added = await addDemandUseCase.execute({
      triageId: triage.id,
      userId: 'user-1',
      titulo: 'Escrever testes unitários',
      categoria: 'Freela',
      urgencia: 'Alta',
      esforco: 'M',
      proximoPasso: 'Criar spec do domínio no Vitest',
    });

    const updated = await updateDemandUseCase.execute({
      triageId: triage.id,
      demandId: added.id,
      userId: 'user-1',
      concluida: true,
    });
    expect(updated.concluida).toBe(true);

    const exported = await exportMdUseCase.execute(triage.id, 'user-1');
    expect(exported.filename).toBe('checklist-sprint.md');
    expect(exported.markdown).toContain('- [x] **[Alta | M | Freela]** Escrever testes unitários');

    await deleteDemandUseCase.execute(triage.id, added.id, 'user-1');
    await deleteTriageUseCase.execute(triage.id, 'user-1');

    const remaining = await repo.listByUser('user-1');
    expect(remaining).toHaveLength(0);
  });

  it('persists caveats, prioritizes matching items in demo mode, and includes caveats in Markdown export', async () => {
    const repo = new InMemoryTriageRepository();
    const createUseCase = new CreateTriageWithAiUseCase(repo, new MockAiProvider());
    const exportMdUseCase = new ExportTriageMarkdownUseCase(repo);

    const triage = await createUseCase.execute({
      userId: 'user-1',
      title: 'Sugestões de Bolo',
      rawInput:
        'Bolo de cenoura com cobertura de chocolate.\nBolo de limão com glacê cítrico.',
      caveats: 'Priorizar opções com chocolate para a festa.',
      mode: 'demo',
    });

    expect(triage.caveats).toBe('Priorizar opções com chocolate para a festa.');
    expect(triage.contextType).toBe('EVENTO');
    expect(triage.demands[0].titulo.toLowerCase()).toContain('chocolate');
    expect(triage.demands[0].urgencia).toBe('Alta');
    expect(triage.demands[0].detalhes).toBeTruthy();

    const exported = await exportMdUseCase.execute(triage.id, 'user-1');
    expect(exported.markdown).toContain('Contexto: `EVENTO`');
    expect(exported.markdown).toContain('**Detalhes:**');
    expect(exported.markdown).toContain(
      '**Ressalvas / Critérios de prioridade:** Priorizar opções com chocolate para a festa.'
    );
  });

  it('computes dashboard overview with due dates, overdue alerts, and recent triages', async () => {
    const repo = new InMemoryTriageRepository();
    const createUseCase = new CreateTriageWithAiUseCase(repo, new MockAiProvider());
    const addDemandUseCase = new AddDemandUseCase(repo);
    const dashboardUseCase = new GetDashboardOverviewUseCase(repo);

    const triage = await createUseCase.execute({
      userId: 'user-1',
      title: 'Entregas da Semana',
      rawInput: 'Ajustar checkout mobile urgente amanhã.',
      mode: 'demo',
    });

    await addDemandUseCase.execute({
      triageId: triage.id,
      userId: 'user-1',
      titulo: 'Enviar relatório atrasado',
      categoria: 'Freela',
      urgencia: 'Alta',
      esforco: 'P',
      proximoPasso: 'Exportar PDF e enviar por e-mail',
      dueDate: '2020-01-10',
    });

    const overview = await dashboardUseCase.execute('user-1');
    expect(overview.stats.totalTriages).toBe(1);
    expect(overview.stats.overdueCount).toBe(1);
    expect(overview.upcomingDeadlines[0].isOverdue).toBe(true);
    expect(overview.upcomingDeadlines[0].titulo).toBe('Enviar relatório atrasado');
    expect(overview.recentTriages).toHaveLength(1);
  });
});
