import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, QrCode, Search, Trash2 } from 'lucide-react';
import { AppHeader } from '../components/layout/AppHeader';
import { PendingTriageCard } from '../components/triage/PendingTriageCard';
import { useTriageJobs } from '../hooks/useTriageJobs';
import { ApiClientError } from '../services/api';
import { triageService } from '../services/triageService';
import type { TriageContextType, TriageSummary } from '../types/models';
import styles from './HistoryPage.module.css';

const FILTER_CONTEXTS: Array<'TODOS' | TriageContextType> = [
  'TODOS',
  'TRABALHO',
  'DIA A DIA',
  'SERVIÇO',
  'EVENTO',
  'OUTROS',
];

export function HistoryPage() {
  const { tickets, openTicketModal, dismissTicket } = useTriageJobs();
  const [triages, setTriages] = useState<TriageSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [contextFilter, setContextFilter] = useState<'TODOS' | TriageContextType>(
    'TODOS'
  );

  useEffect(() => {
    triageService
      .list()
      .then((res) => setTriages(res.triages))
      .catch((err) =>
        setError(
          err instanceof ApiClientError
            ? err.message
            : 'Não foi possível carregar o histórico.'
        )
      )
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return triages.filter((item) => {
      const matchesContext =
        contextFilter === 'TODOS' || item.contextType === contextFilter;
      const matchesQuery = !q || item.title.toLowerCase().includes(q);
      return matchesContext && matchesQuery;
    });
  }, [triages, query, contextFilter]);

  const handleDelete = async (id: string) => {
    await triageService.delete(id);
    setTriages((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <>
      <AppHeader />
      <main className={styles.container}>
        <section className={styles.controls}>
          <h1 className={styles.title}>
            <Clock size={20} />
            Histórico de Triagens
          </h1>

          <div className={styles.searchWrap}>
            <Search size={16} className={styles.searchIcon} />
            <input
              type="search"
              className={styles.searchInput}
              placeholder="Buscar triagem pelo título..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className={styles.chips}>
            {FILTER_CONTEXTS.map((ctx) => (
              <button
                key={ctx}
                type="button"
                className={`${styles.chip} ${
                  contextFilter === ctx ? styles.chipActive : ''
                }`}
                onClick={() => setContextFilter(ctx)}
              >
                {ctx === 'TODOS' ? 'Todos' : ctx}
              </button>
            ))}
          </div>
        </section>

        {error && <p className={styles.empty}>{error}</p>}

        {loading ? (
          <p className={styles.empty}>Carregando histórico...</p>
        ) : filtered.length === 0 && tickets.length === 0 ? (
          <p className={styles.empty}>
            Nenhuma triagem encontrada para os filtros atuais.
          </p>
        ) : (
          <section className={styles.grid}>
            {tickets
              .filter(
                (ticket) =>
                  !ticket.createdTriageId ||
                  !triages.some((item) => item.id === ticket.createdTriageId)
              )
              .map((ticket) => (
                <PendingTriageCard
                  key={ticket.ticketId}
                  ticket={ticket}
                  onOpenModal={openTicketModal}
                  onDismiss={dismissTicket}
                />
              ))}
            {filtered.map((item) => (
              <article key={item.id} className={styles.card}>
                <div>
                  <h2 className={styles.cardTitle}>{item.title}</h2>
                  <div className={styles.meta}>
                    <span className={styles.pill}>{item.contextType}</span>
                    <span className={styles.pill}>
                      {item.completedDemands}/{item.totalDemands} concluídas
                    </span>
                    {item.isPublic && (
                      <span className={`${styles.pill} ${styles.pillPublic}`}>
                        <QrCode size={12} /> Público
                      </span>
                    )}
                  </div>
                </div>

                <div className={styles.footer}>
                  <Link to={`/triages/${item.id}`} className={styles.openLink}>
                    Abrir triagem <ArrowRight size={14} />
                  </Link>
                  <button
                    type="button"
                    className={styles.deleteBtn}
                    onClick={() => handleDelete(item.id)}
                    aria-label={`Excluir triagem ${item.title}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </article>
            ))}
          </section>
        )}
      </main>
    </>
  );
}
