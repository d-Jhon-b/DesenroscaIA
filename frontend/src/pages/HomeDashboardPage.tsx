import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Clock,
  PlusCircle,
} from 'lucide-react';
import { AppHeader } from '../components/layout/AppHeader';
import { useAuth } from '../hooks/useAuth';
import { ApiClientError } from '../services/api';
import { triageService } from '../services/triageService';
import type { DashboardOverview } from '../types/models';
import styles from './HomeDashboardPage.module.css';

export function HomeDashboardPage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  const firstName = user?.name.split(' ')[0] ?? 'usuário';

  return (
    <>
      <AppHeader />
      <main className={styles.container}>
        <section className={styles.hero}>
          <div>
            <h1 className={styles.heroTitle}>Olá, {firstName}</h1>
            <p className={styles.heroSubtitle}>
              Acompanhe prazos críticos, progresso das suas demandas e últimas triagens.
            </p>
          </div>
          <Link to="/new" className={styles.ctaBtn}>
            <PlusCircle size={18} />
            <span>Nova Triagem</span>
          </Link>
        </section>

        {error && <div className={styles.errorBox}>{error}</div>}

        {loading && <p className={styles.emptyText}>Carregando painel...</p>}

        {overview && (
          <>
            <section className={styles.kpiGrid} aria-label="Resumo de indicadores">
              <div className={styles.kpiCard}>
                <span className={styles.kpiLabel}>Pendentes</span>
                <span className={styles.kpiValue}>{overview.stats.pendingDemands}</span>
              </div>
              <div className={styles.kpiCard}>
                <span className={styles.kpiLabel}>Urgência Alta</span>
                <span className={`${styles.kpiValue} ${styles.kpiWarn}`}>
                  {overview.stats.highUrgencyPending}
                </span>
              </div>
              <div className={styles.kpiCard}>
                <span className={styles.kpiLabel}>Vencidas / 48h</span>
                <span
                  className={`${styles.kpiValue} ${
                    overview.stats.overdueCount > 0
                      ? styles.kpiDanger
                      : styles.kpiWarn
                  }`}
                >
                  {overview.stats.overdueCount + overview.stats.dueSoonCount}
                </span>
              </div>
              <div className={styles.kpiCard}>
                <span className={styles.kpiLabel}>Concluídas</span>
                <span className={`${styles.kpiValue} ${styles.kpiSuccess}`}>
                  {overview.stats.completedDemands}
                </span>
              </div>
            </section>

            <section className={styles.sectionCard}>
              <div className={styles.sectionHeader}>
                <h2 className={styles.sectionTitle}>
                  <CalendarClock size={19} />
                  Próximas de Vencer
                </h2>
              </div>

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

              {overview.recentTriages.length === 0 ? (
                <p className={styles.emptyText}>
                  Você ainda não criou nenhuma triagem. Toque em &quot;Nova Triagem&quot; para
                  começar!
                </p>
              ) : (
                <div className={styles.recentGrid}>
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
