import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Sparkles, X } from 'lucide-react';
import { TriageLoadingModal } from '../components/triage/TriageLoadingModal';
import { ApiClientError } from '../services/api';
import { triageService } from '../services/triageService';
import {
  TriageJobContext,
  type StartTriageJobInput,
  type TriageJobTicket,
} from './triageJobContextInstance';
import styles from './TriageJobFloatingBar.module.css';

const FLOATING_PHRASES = [
  'Em construção...',
  'Gerando cards...',
  'Melhorando texto...',
  'Processando...',
];

function createTicketId(): string {
  const randomPart = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `TK-${randomPart}`;
}

export function TriageJobProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [tickets, setTickets] = useState<TriageJobTicket[]>([]);
  const [activeModalTicketId, setActiveModalTicketId] = useState<string | null>(
    null
  );
  const [phraseIndex, setPhraseIndex] = useState(0);

  const activeModalRef = useRef<string | null>(null);
  activeModalRef.current = activeModalTicketId;

  const hasProcessingTicket = useMemo(
    () => tickets.some((t) => t.status === 'processing'),
    [tickets]
  );

  useEffect(() => {
    if (!hasProcessingTicket) return;
    const timer = window.setInterval(() => {
      setPhraseIndex((prev) => (prev + 1) % FLOATING_PHRASES.length);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [hasProcessingTicket]);

  const minimizeModal = useCallback(() => {
    setActiveModalTicketId(null);
    if (location.pathname === '/new') {
      navigate('/dashboard');
    }
  }, [location.pathname, navigate]);

  const openTicketModal = useCallback((ticketId: string) => {
    setActiveModalTicketId(ticketId);
  }, []);

  const dismissTicket = useCallback((ticketId: string) => {
    setTickets((prev) => prev.filter((item) => item.ticketId !== ticketId));
    setActiveModalTicketId((prev) => (prev === ticketId ? null : prev));
  }, []);

  const startTriageJob = useCallback(
    (input: StartTriageJobInput): TriageJobTicket => {
      const ticketId = createTicketId();
      const ticket: TriageJobTicket = {
        ticketId,
        title: input.title?.trim() || 'Nova triagem em andamento',
        contextLabel: input.contextLabel,
        contextType: input.contextType ?? 'AUTO',
        mode: input.mode,
        status: 'processing',
        startedAt: Date.now(),
      };

      setTickets((prev) => [ticket, ...prev]);
      setActiveModalTicketId(ticketId);

      void triageService
        .create({
          title: input.title?.trim() || undefined,
          rawInput: input.rawInput,
          caveats: input.caveats?.trim() || undefined,
          contextType: input.contextType,
          mode: input.mode,
        })
        .then((created) => {
          const modalWasOpenForThis = activeModalRef.current === ticketId;

          if (modalWasOpenForThis) {
            setActiveModalTicketId(null);
            setTickets((prev) =>
              prev.filter((item) => item.ticketId !== ticketId)
            );
            navigate(`/triages/${created.id}`);
            return;
          }

          setTickets((prev) =>
            prev.map((item) =>
              item.ticketId === ticketId
                ? {
                    ...item,
                    status: 'completed',
                    createdTriageId: created.id,
                    createdTriageTitle: created.title,
                    totalDemands: created.demands.length,
                  }
                : item
            )
          );
        })
        .catch((err: unknown) => {
          const errorMessage =
            err instanceof ApiClientError
              ? err.message
              : 'Erro ao processar a triagem. Tente novamente ou use o Modo Demo.';
          const errorCode = err instanceof ApiClientError ? err.code : undefined;
          const errorStatus =
            err instanceof ApiClientError ? err.status : undefined;

          if (activeModalRef.current === ticketId) {
            setActiveModalTicketId(null);
          }

          setTickets((prev) =>
            prev.map((item) =>
              item.ticketId === ticketId
                ? {
                    ...item,
                    status: 'failed',
                    errorMessage,
                    errorCode,
                    errorStatus,
                  }
                : item
            )
          );
        });

      return ticket;
    },
    [navigate]
  );

  const activeModalTicket = useMemo(
    () =>
      tickets.find(
        (item) =>
          item.ticketId === activeModalTicketId && item.status === 'processing'
      ) ?? null,
    [tickets, activeModalTicketId]
  );

  const minimizedProcessingTickets = useMemo(
    () =>
      tickets.filter(
        (item) =>
          item.status === 'processing' && item.ticketId !== activeModalTicketId
      ),
    [tickets, activeModalTicketId]
  );

  const finishedTickets = useMemo(
    () => tickets.filter((item) => item.status !== 'processing'),
    [tickets]
  );

  const showFloatingCapsule =
    minimizedProcessingTickets.length > 0 &&
    location.pathname !== '/dashboard' &&
    location.pathname !== '/history';

  return (
    <TriageJobContext.Provider
      value={{
        tickets,
        activeModalTicket,
        hasProcessingTicket,
        startTriageJob,
        openTicketModal,
        minimizeModal,
        dismissTicket,
      }}
    >
      {children}

      <TriageLoadingModal
        open={Boolean(activeModalTicket)}
        contextLabel={activeModalTicket?.contextLabel}
        ticketId={activeModalTicket?.ticketId}
        startedAt={activeModalTicket?.startedAt}
        onMinimize={minimizeModal}
      />

      {(showFloatingCapsule || finishedTickets.length > 0) && (
        <div className={styles.floatingStack} aria-live="polite">
          {showFloatingCapsule &&
            minimizedProcessingTickets.map((ticket) => (
              <button
                key={ticket.ticketId}
                type="button"
                className={styles.capsule}
                onClick={() => openTicketModal(ticket.ticketId)}
                title="Clique para voltar à animação de processamento"
              >
                <span className={styles.pulseDot} aria-hidden="true" />
                <Sparkles size={14} />
                <span className={styles.capsuleText}>
                  {FLOATING_PHRASES[phraseIndex]} ({ticket.ticketId})
                </span>
              </button>
            ))}

          {finishedTickets.map((ticket) =>
            ticket.status === 'completed' && ticket.createdTriageId ? (
              <div
                key={ticket.ticketId}
                className={`${styles.toast} ${styles.toastSuccess}`}
                role="status"
              >
                <CheckCircle2 size={16} color="#16a34a" />
                <span className={styles.capsuleText}>
                  Triagem pronta: {ticket.createdTriageTitle ?? ticket.title}
                </span>
                <Link
                  to={`/triages/${ticket.createdTriageId}`}
                  className={styles.toastAction}
                  onClick={() => dismissTicket(ticket.ticketId)}
                >
                  <span>Abrir</span>
                  <ArrowRight size={13} />
                </Link>
                <button
                  type="button"
                  className={styles.toastClose}
                  onClick={() => dismissTicket(ticket.ticketId)}
                  aria-label="Dispensar aviso"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <div
                key={ticket.ticketId}
                className={`${styles.toast} ${styles.toastError}`}
                role="alert"
              >
                <AlertCircle size={16} color="#dc2626" />
                <span className={styles.capsuleText}>
                  {ticket.errorMessage ?? 'Falha ao processar triagem.'}
                </span>
                <button
                  type="button"
                  className={styles.toastClose}
                  onClick={() => dismissTicket(ticket.ticketId)}
                  aria-label="Dispensar erro"
                >
                  <X size={14} />
                </button>
              </div>
            )
          )}
        </div>
      )}
    </TriageJobContext.Provider>
  );
}
