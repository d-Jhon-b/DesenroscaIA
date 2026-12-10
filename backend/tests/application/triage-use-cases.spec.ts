import { describe, expect, it, vi } from 'vitest';
import type { IEmailService } from '../../src/application/ports/IEmailService';
import type {
  AiTriageResult,
  IAiTriageProvider,
} from '../../src/application/ports/IAiTriageProvider';
import { AddDemandUseCase } from '../../src/application/use-cases/demand/AddDemandUseCase';
import { DeleteDemandUseCase } from '../../src/application/use-cases/demand/DeleteDemandUseCase';
import { UpdateDemandUseCase } from '../../src/application/use-cases/demand/UpdateDemandUseCase';
import { CreateTriageWithAiUseCase } from '../../src/application/use-cases/triage/CreateTriageWithAiUseCase';
import { DeleteTriageUseCase } from '../../src/application/use-cases/triage/DeleteTriageUseCase';
import { ExportTriageMarkdownUseCase } from '../../src/application/use-cases/triage/ExportTriageMarkdownUseCase';
import { GetAiQuotaUseCase } from '../../src/application/use-cases/triage/GetAiQuotaUseCase';
import { GetDashboardOverviewUseCase } from '../../src/application/use-cases/triage/GetDashboardOverviewUseCase';
import { GetPublicTriageUseCase } from '../../src/application/use-cases/triage/GetPublicTriageUseCase';
import { GetTriageByIdUseCase } from '../../src/application/use-cases/triage/GetTriageByIdUseCase';
import { ListUserTriagesUseCase } from '../../src/application/use-cases/triage/ListUserTriagesUseCase';
import { SendDeadlineAlertsUseCase } from '../../src/application/use-cases/triage/SendDeadlineAlertsUseCase';
import { ToggleShareTriageUseCase } from '../../src/application/use-cases/triage/ToggleShareTriageUseCase';
import type { Demand } from '../../src/domain/entities/Demand';
import { Triage } from '../../src/domain/entities/Triage';
import { User } from '../../src/domain/entities/User';
import {
  NotFoundDomainError,
  RateLimitDomainError,
} from '../../src/domain/errors/DomainError';
import type {
  DashboardDeadlineItem,
  DashboardDemandItem,
  DashboardOverview,
  ITriageRepository,
  TriageSummary,
} from '../../src/domain/repositories/ITriageRepository';
import type { IUserRepository } from '../../src/domain/repositories/IUserRepository';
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
    const dashboardDemands: DashboardDemandItem[] = [];

    for (const entry of this.store.values()) {
      if (entry.triage.userId !== userId) continue;
      for (const d of entry.demands) {
        totalDemands += 1;
        let isOverdue = false;
        let isDueSoon = false;
        if (d.concluida) {
          completedDemands += 1;
        } else {
          if (d.urgencia === 'Alta') highUrgencyPending += 1;
          if (d.dueDate) {
            isOverdue = d.dueDate < startOfToday;
            if (isOverdue) overdueCount += 1;
            else if (d.dueDate <= soonThreshold) {
              isDueSoon = true;
              dueSoonCount += 1;
            }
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
        dashboardDemands.push({
          demandId: d.id,
          triageId: entry.triage.id,
          triageTitle: entry.triage.title,
          titulo: d.titulo,
          categoria: d.categoria,
          urgencia: d.urgencia,
          esforco: d.esforco,
          proximoPasso: d.proximoPasso,
          dueDate: d.dueDate,
          concluida: d.concluida,
          isOverdue,
          isDueSoon,
        });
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
      demands: dashboardDemands,
    };
  }

  public async countDailyAiTriagesByUser(
    userId: string,
    since: Date
  ): Promise<number> {
    let count = 0;
    for (const entry of this.store.values()) {
      if (
        entry.triage.userId === userId &&
        entry.triage.createdAt >= since &&
        entry.triage.aiProvider !== 'mock' &&
        !entry.triage.aiProvider.startsWith('demo')
      ) {
        count += 1;
      }
    }
    return count;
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
    expect(overview.demands.length).toBeGreaterThanOrEqual(2);
  });

  it('enforces 3/day AI quota per user while keeping Demo mode unlimited', async () => {
    const repo = new InMemoryTriageRepository();
    const realProvider: IAiTriageProvider = {
      name: 'gemini-fast',
      triage: async (): Promise<AiTriageResult> => ({
        provider: 'gemini-fast:gemini-4-hydrogen',
        contextType: 'TRABALHO',
        demandas: [
          {
            titulo: 'Revisar entrega do cliente',
            descricaoOriginal: 'Revisar entrega do cliente hoje',
            categoria: 'Freela',
            urgencia: 'Alta',
            esforco: 'P',
            proximoPasso: 'Abrir PR e validar responsividade',
            justificativa: 'Prazo imediato',
            detalhes: null,
            prazoEm: null,
          },
        ],
      }),
    };

    const createUseCase = new CreateTriageWithAiUseCase(repo, realProvider, {
      dailyAiLimit: 3,
    });
    const quotaUseCase = new GetAiQuotaUseCase(repo, 3);

    for (let i = 0; i < 3; i += 1) {
      await createUseCase.execute({
        userId: 'user-quota',
        rawInput: `Demanda real número ${i + 1} para priorizar com IA.`,
        mode: 'auto',
      });
    }

    const quota = await quotaUseCase.execute('user-quota');
    expect(quota.usedToday).toBe(3);
    expect(quota.remainingToday).toBe(0);

    await expect(
      createUseCase.execute({
        userId: 'user-quota',
        rawInput: 'Quarta demanda real no mesmo dia deve ser bloqueada.',
        mode: 'auto',
      })
    ).rejects.toThrow(RateLimitDomainError);

    const demoCreateUseCase = new CreateTriageWithAiUseCase(
      repo,
      new MockAiProvider(),
      { dailyAiLimit: 3 }
    );
    const demoTriage = await demoCreateUseCase.execute({
      userId: 'user-quota',
      rawInput: 'No modo demo continua funcionando mesmo após atingir 3/3.',
      mode: 'demo',
    });
    expect(demoTriage.aiProvider).toBe('mock');
  });

  it('sends Brevo summary on triage creation and processes daily cron alerts only for users with deadlines', async () => {
    const repo = new InMemoryTriageRepository();
    const userWithAlerts = User.create({
      id: 'user-alerts',
      name: 'Jhon Dev',
      email: 'jhon@example.com',
      passwordHash: 'hashed:secret123',
      emailNotificationsEnabled: true,
    });
    const userNoDeadlines = User.create({
      id: 'user-quiet',
      name: 'Maria',
      email: 'maria@example.com',
      passwordHash: 'hashed:secret123',
      emailNotificationsEnabled: true,
    });

    const userRepo: IUserRepository = {
      findById: async (id) =>
        id === userWithAlerts.id
          ? userWithAlerts
          : id === userNoDeadlines.id
            ? userNoDeadlines
            : null,
      findByEmail: async () => null,
      findByFirebaseUid: async () => null,
      listUsersWithEmailNotificationsEnabled: async () => [
        userWithAlerts,
        userNoDeadlines,
      ],
      create: async (u) => u,
      update: async (u) => u,
    };

    const sendTriageSummaryEmail = vi.fn(async () => true);
    const sendDeadlineAlertEmail = vi.fn(async () => true);
    const emailService: IEmailService = {
      isConfigured: () => true,
      sendTriageSummaryEmail,
      sendDeadlineAlertEmail,
    };

    const createUseCase = new CreateTriageWithAiUseCase(
      repo,
      new MockAiProvider(),
      {
        userRepository: userRepo,
        emailService,
        appUrl: 'https://desenroscaia.vercel.app',
      }
    );
    const addDemandUseCase = new AddDemandUseCase(repo);
    const alertsUseCase = new SendDeadlineAlertsUseCase(
      userRepo,
      repo,
      emailService,
      'https://desenroscaia.vercel.app'
    );

    const triage = await createUseCase.execute({
      userId: userWithAlerts.id,
      title: 'Sprint Final',
      rawInput: 'Ajustar checkout mobile urgente amanhã.',
      mode: 'demo',
    });
    expect(sendTriageSummaryEmail).toHaveBeenCalledTimes(1);

    await addDemandUseCase.execute({
      triageId: triage.id,
      userId: userWithAlerts.id,
      titulo: 'Entregar relatório atrasado',
      categoria: 'Freela',
      urgencia: 'Alta',
      esforco: 'P',
      proximoPasso: 'Enviar PDF',
      dueDate: '2020-01-10',
    });

    const manualResult = await alertsUseCase.sendForUser(userWithAlerts.id);
    expect(manualResult.sent).toBe(true);
    expect(manualResult.overdueCount).toBe(1);

    const cronResult = await alertsUseCase.sendDailyCronBatch();
    expect(cronResult.processedUsers).toBe(2);
    expect(cronResult.emailsSent).toBe(1);
    expect(cronResult.skippedNoDeadlines).toBe(1);
  });
});
