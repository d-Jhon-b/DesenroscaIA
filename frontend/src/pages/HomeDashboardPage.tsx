import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  Mail,
  PlusCircle,
  Sparkles,
  X,
} from 'lucide-react';
import { AppHeader } from '../components/layout/AppHeader';
import { PendingTriageCard } from '../components/triage/PendingTriageCard';
import { useAuth } from '../hooks/useAuth';
import { useTriageJobs } from '../hooks/useTriageJobs';
import { ApiClientError } from '../services/api';
import { triageService } from '../services/triageService';
import type { DashboardDemandItem, DashboardOverview } from '../types/models';
import styles from './HomeDashboardPage.module.css';

type KpiFilterKey = 'pending' | 'high' | 'deadlines' | 'completed';

const KPI_FILTER_TITLES: Record<KpiFilterKey, string> = {
  pending: 'Tarefas Pendentes',
  high: 'Urgência Alta (Pendentes)',
  deadlines: 'Vencidas ou próximas (48h)',
  completed: 'Tarefas Concluídas',
};

function recomputeOverviewWithDemands(
  prev: DashboardOverview,
  updatedDemands: DashboardDemandItem[]
): DashboardOverview {
  let completedDemands = 0;
  let highUrgencyPending = 0;
  let overdueCount = 0;
  let dueSoonCount = 0;

  for (const item of updatedDemands) {
    if (item.concluida) {
      completedDemands += 1;
    } else {
      if (item.urgencia === 'Alta') highUrgencyPending += 1;
      if (item.isOverdue) overdueCount += 1;
      else if (item.isDueSoon) dueSoonCount += 1;
    }
  }

  const upcomingDeadlines = updatedDemands
    .filter((item) => !item.concluida && item.dueDate)
    .map((item) => ({
      demandId: item.demandId,
      triageId: item.triageId,
      triageTitle: item.triageTitle,
      titulo: item.titulo,
      urgencia: item.urgencia,
      dueDate: item.dueDate as string,
      isOverdue: item.isOverdue,
    }))
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 8);

  const completedByTriage = new Map<string, number>();
  for (const item of updatedDemands) {
    if (item.concluida) {
      completedByTriage.set(
        item.triageId,
        (completedByTriage.get(item.triageId) ?? 0) + 1
      );
    }
  }

  return {
    ...prev,
    stats: {
      ...prev.stats,
      totalDemands: updatedDemands.length,
      pendingDemands: updatedDemands.length - completedDemands,
      completedDemands,
      highUrgencyPending,
      overdueCount,
      dueSoonCount,
    },
    upcomingDeadlines,
    recentTriages: prev.recentTriages.map((summary) => ({
      ...summary,
      completedDemands: completedByTriage.get(summary.id) ?? 0,
    })),
    demands: updatedDemands,
  };
}

export function HomeDashboardPage() {
  const { user } = useAuth();
  const { tickets, openTicketModal, dismissTicket } = useTriageJobs();
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeKpi, setActiveKpi] = useState<KpiFilterKey | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailStatus, setEmailStatus] = useState<string | null>(null);

  useEffect(() => {
    triageService
      .getDashboardOverview()
      .then((res) => setOverview(res.overview))
      .catch((err) =>
        setError(
          err instanceof ApiClientError
            ? err.message
            : 'Não foi possível carregar o resumo do dashboard.'
        )
      )
      .finally(() => setLoading(false));
  }, []);

  const filteredDemands = useMemo(() => {
    const list = overview?.demands ?? [];
    if (!activeKpi) return [];
    if (activeKpi === 'pending') return list.filter((d) => !d.concluida);
    if (activeKpi === 'high') {
      return list.filter((d) => !d.concluida && d.urgencia === 'Alta');
    }
    if (activeKpi === 'deadlines') {
      return list.filter((d) => !d.concluida && (d.isOverdue || d.isDueSoon));
    }
    return list.filter((d) => d.concluida);
  }, [overview, activeKpi]);

  const handleToggleKpi = (key: KpiFilterKey) => {
    setActiveKpi((prev) => (prev === key ? null : key));
  };

  const handleToggleDemandDone = async (item: DashboardDemandItem) => {
    if (!overview || togglingId) return;
    setTogglingId(item.demandId);
    const nextDone = !item.concluida;
    try {
      await triageService.updateDemand(item.triageId, item.demandId, {
        concluida: nextDone,
      });
      setOverview((prev) => {
        if (!prev) return prev;
        const nextDemands = (prev.demands ?? []).map((d) =>
          d.demandId === item.demandId ? { ...d, concluida: nextDone } : d
        );
        return recomputeOverviewWithDemands(prev, nextDemands);
      });
    } catch {
      setError('Não foi possível atualizar o status desta tarefa agora.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleSendEmailSummary = async () => {
    if (sendingEmail) return;
    setSendingEmail(true);
    setEmailStatus(null);
    try {
      const result = await triageService.sendDeadlineSummary();
      setEmailStatus(result.message);
    } catch (err) {
      setEmailStatus(
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível enviar o resumo por e-mail.'
      );
    } finally {
      setSendingEmail(false);
    }
  };

  const firstName = user?.name.split(' ')[0] ?? 'usuário';

  return (
    <>
      <AppHeader />
      <main className={styles.container}>
        <section className={styles.hero}>
          <div>
            <h1 className={styles.heroTitle}>Olá, {firstName}</h1>
            <p className={styles.heroSubtitle}>
              Acompanhe prazos críticos, clique nos indicadores para agir nas tarefas e
              gerencie suas últimas triagens.
            </p>
            {overview?.aiQuota && (
              <span className={styles.quotaPill}>
                <Sparkles size={13} />
                IA hoje: {overview.aiQuota.usedToday}/{overview.aiQuota.dailyLimit} usos
                {overview.aiQuota.remainingToday === 0 ? ' • Modo Demo livre' : ''}
              </span>
            )}
          </div>
          <Link to="/new" className={styles.ctaBtn}>
            <PlusCircle size={18} />
            <span>Nova</span>
          </Link>
        </section>

        {error && <div className={styles.errorBox}>{error}</div>}

        {loading && <p className={styles.emptyText}>Carregando painel...</p>}

        {overview && (
          <>
            <section className={styles.kpiGrid} aria-label="Resumo de indicadores interativos">
              <button
                type="button"
                className={`${styles.kpiCard} ${
                  activeKpi === 'pending' ? styles.kpiCardActive : ''
                }`}
                aria-pressed={activeKpi === 'pending'}
                onClick={() => handleToggleKpi('pending')}
              >
                <div className={styles.kpiTopRow}>
                  <span className={styles.kpiLabel}>Pendentes</span>
                  {activeKpi === 'pending' && (
                    <span className={styles.kpiActiveTag}>Ativo</span>
                  )}
                </div>
                <span className={styles.kpiValue}>{overview.stats.pendingDemands}</span>
                <span className={styles.kpiHint}>Toque para filtrar</span>
              </button>

              <button
                type="button"
                className={`${styles.kpiCard} ${
                  activeKpi === 'high' ? styles.kpiCardActive : ''
                }`}
                aria-pressed={activeKpi === 'high'}
                onClick={() => handleToggleKpi('high')}
              >
                <div className={styles.kpiTopRow}>
                  <span className={styles.kpiLabel}>Urgência Alta</span>
                  {activeKpi === 'high' && (
                    <span className={styles.kpiActiveTag}>Ativo</span>
                  )}
                </div>
                <span className={`${styles.kpiValue} ${styles.kpiWarn}`}>
                  {overview.stats.highUrgencyPending}
                </span>
                <span className={styles.kpiHint}>Toque para filtrar</span>
              </button>

              <button
                type="button"
                className={`${styles.kpiCard} ${
                  activeKpi === 'deadlines' ? styles.kpiCardActive : ''
                }`}
                aria-pressed={activeKpi === 'deadlines'}
                onClick={() => handleToggleKpi('deadlines')}
              >
                <div className={styles.kpiTopRow}>
                  <span className={styles.kpiLabel}>Vencidas / 48h</span>
                  {activeKpi === 'deadlines' && (
                    <span className={styles.kpiActiveTag}>Ativo</span>
                  )}
                </div>
                <span
                  className={`${styles.kpiValue} ${
                    overview.stats.overdueCount > 0
                      ? styles.kpiDanger
                      : styles.kpiWarn
                  }`}
                >
                  {overview.stats.overdueCount + overview.stats.dueSoonCount}
                </span>
                <span className={styles.kpiHint}>Toque para filtrar</span>
              </button>

              <button
                type="button"
                className={`${styles.kpiCard} ${
                  activeKpi === 'completed' ? styles.kpiCardActive : ''
                }`}
                aria-pressed={activeKpi === 'completed'}
                onClick={() => handleToggleKpi('completed')}
              >
                <div className={styles.kpiTopRow}>
                  <span className={styles.kpiLabel}>Concluídas</span>
                  {activeKpi === 'completed' && (
                    <span className={styles.kpiActiveTag}>Ativo</span>
                  )}
                </div>
                <span className={`${styles.kpiValue} ${styles.kpiSuccess}`}>
                  {overview.stats.completedDemands}
                </span>
                <span className={styles.kpiHint}>Toque para filtrar</span>
              </button>
            </section>

            {activeKpi && (
              <section
                className={`${styles.sectionCard} ${styles.kpiDrawer}`}
                aria-live="polite"
              >
                <div className={styles.sectionHeader}>
                  <h2 className={styles.sectionTitle}>
                    {KPI_FILTER_TITLES[activeKpi]} ({filteredDemands.length})
                  </h2>
                  <button
                    type="button"
                    className={styles.closeDrawerBtn}
                    onClick={() => setActiveKpi(null)}
                    aria-label="Fechar lista filtrada"
                  >
                    <X size={15} />
                    <span>Fechar</span>
                  </button>
                </div>

                {filteredDemands.length === 0 ? (
                  <p className={styles.emptyText}>
                    Nenhuma tarefa encontrada neste filtro no momento.
                  </p>
                ) : (
                  <div className={styles.kpiTaskList}>
                    {filteredDemands.map((item) => {
                      const formattedDate = item.dueDate
                        ? new Date(item.dueDate).toLocaleDateString('pt-BR', {
                            timeZone: 'UTC',
                          })
                        : null;
                      return (
                        <article
                          key={item.demandId}
                          className={`${styles.kpiTaskItem} ${
                            item.concluida ? styles.kpiTaskItemDone : ''
                          }`}
                        >
                          <button
                            type="button"
                            className={`${styles.kpiTaskCheck} ${
                              item.concluida ? styles.kpiTaskCheckDone : ''
                            }`}
                            onClick={() => handleToggleDemandDone(item)}
                            disabled={togglingId === item.demandId}
                            aria-label={
                              item.concluida
                                ? `Reabrir ${item.titulo}`
                                : `Concluir ${item.titulo}`
                            }
                          >
                            {item.concluida ? (
                              <CheckCircle2 size={20} />
                            ) : (
                              <Circle size={20} />
                            )}
                          </button>

                          <div className={styles.kpiTaskBody}>
                            <div className={styles.kpiTaskTitleRow}>
                              <span
                                className={`${styles.kpiTaskTitle} ${
                                  item.concluida ? styles.kpiTaskTitleDone : ''
                                }`}
                              >
                                {item.titulo}
                              </span>
                              <div className={styles.kpiTaskBadges}>
                                <span
                                  className={`${styles.badge} ${
                                    item.urgencia === 'Alta'
                                      ? styles.badgeAlta
                                      : item.urgencia === 'Média'
                                        ? styles.badgeMedia
                                        : styles.badgeBaixa
                                  }`}
                                >
                                  {item.urgencia}
                                </span>
                                <span className={styles.pill}>
                                  Esforço {item.esforco}
                                </span>
                                {formattedDate && (
                                  <span
                                    className={`${styles.deadlineBadge} ${
                                      item.isOverdue
                                        ? styles.deadlineBadgeOverdue
                                        : ''
                                    }`}
                                  >
                                    {item.isOverdue ? 'Vencida ' : ''}
                                    {formattedDate}
                                  </span>
                                )}
                              </div>
                            </div>

                            <p className={styles.kpiTaskNext}>
                              <strong>Próximo passo:</strong> {item.proximoPasso}
                            </p>

                            <div className={styles.kpiTaskFooter}>
                              <span className={styles.deadlineMeta}>
                                Triagem: {item.triageTitle}
                              </span>
                              <Link
                                to={`/triages/${item.triageId}`}
                                className={styles.seeAll}
                              >
                                Abrir triagem <ExternalLink size={12} />
                              </Link>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            <section className={styles.sectionCard}>
              <div className={styles.sectionHeader}>
                <h2 className={styles.sectionTitle}>
                  <CalendarClock size={19} />
                  Próximas de Vencer
                </h2>
                <button
                  type="button"
                  className={styles.emailBtn}
                  onClick={handleSendEmailSummary}
                  disabled={sendingEmail}
                >
                  <Mail size={14} />
                  <span>
                    {sendingEmail ? 'Enviando...' : 'Enviar resumo por e-mail'}
                  </span>
                </button>
              </div>

              {emailStatus && <p className={styles.emailStatus}>{emailStatus}</p>}

              {overview.upcomingDeadlines.length === 0 ? (
                <p className={styles.emptyText}>
                  Nenhuma demanda pendente com data limite cadastrada. Ao mencionar prazos
                  no texto ou editar uma demanda, os alertas aparecerão aqui.
                </p>
              ) : (
                <div className={styles.deadlineList}>
                  {overview.upcomingDeadlines.map((item) => {
                    const formattedDate = new Date(item.dueDate).toLocaleDateString(
                      'pt-BR',
                      { timeZone: 'UTC' }
                    );
                    return (
                      <Link
                        key={item.demandId}
                        to={`/triages/${item.triageId}`}
                        className={`${styles.deadlineItem} ${
                          item.isOverdue ? styles.deadlineOverdue : ''
                        }`}
                      >
                        <div className={styles.deadlineInfo}>
                          <span className={styles.deadlineTitle}>{item.titulo}</span>
                          <span className={styles.deadlineMeta}>
                            {item.triageTitle} • Urgência: {item.urgencia}
                          </span>
                        </div>
                        <span
                          className={`${styles.deadlineBadge} ${
                            item.isOverdue ? styles.deadlineBadgeOverdue : ''
                          }`}
                        >
                          {item.isOverdue && <AlertTriangle size={13} />}
                          {item.isOverdue
                            ? `Vencida (${formattedDate})`
                            : formattedDate}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>

            <section className={styles.sectionCard}>
              <div className={styles.sectionHeader}>
                <h2 className={styles.sectionTitle}>
                  <Clock size={19} />
                  Últimas Triagens
                </h2>
                <Link to="/history" className={styles.seeAll}>
                  Ver todas ({overview.stats.totalTriages})
                </Link>
              </div>

              {overview.recentTriages.length === 0 && tickets.length === 0 ? (
                <p className={styles.emptyText}>
                  Você ainda não criou nenhuma triagem. Toque em &quot;Nova&quot; para
                  começar!
                </p>
              ) : (
                <div className={styles.recentGrid}>
                  {tickets
                    .filter(
                      (ticket) =>
                        !ticket.createdTriageId ||
                        !overview.recentTriages.some(
                          (item) => item.id === ticket.createdTriageId
                        )
                    )
                    .map((ticket) => (
                      <PendingTriageCard
                        key={ticket.ticketId}
                        ticket={ticket}
                        onOpenModal={openTicketModal}
                        onDismiss={dismissTicket}
                      />
                    ))}
                  {overview.recentTriages.map((item) => (
                    <Link
                      key={item.id}
                      to={`/triages/${item.id}`}
                      className={styles.recentCard}
                    >
                      <h3 className={styles.recentTitle}>{item.title}</h3>
                      <div className={styles.pillRow}>
                        <span className={styles.pill}>{item.contextType}</span>
                        <span className={styles.pill}>
                          {item.completedDemands}/{item.totalDemands} concluídas
                        </span>
                      </div>
                      <span className={styles.seeAll}>
                        Abrir <ArrowRight size={13} />
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </>
  );
}
