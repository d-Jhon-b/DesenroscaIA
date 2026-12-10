import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  Sparkles,
  X,
} from 'lucide-react';
import type { TriageJobTicket } from '../../contexts/triageJobContextInstance';
import styles from './PendingTriageCard.module.css';

const STATUS_PHRASES = [
  'Em construção...',
  'Gerando cards...',
  'Melhorando experiência de texto...',
  'Processando...',
];

interface PendingTriageCardProps {
  ticket: TriageJobTicket;
  onOpenModal: (ticketId: string) => void;
  onDismiss: (ticketId: string) => void;
}

export function PendingTriageCard({
  ticket,
  onOpenModal,
  onDismiss,
}: PendingTriageCardProps) {
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [elapsed, setElapsed] = useState(() =>
    Math.max(0, Math.floor((Date.now() - ticket.startedAt) / 1000))
  );

  useEffect(() => {
    if (ticket.status !== 'processing') return;

    const phraseTimer = window.setInterval(() => {
      setPhraseIndex((prev) => (prev + 1) % STATUS_PHRASES.length);
    }, 2100);

    const clockTimer = window.setInterval(() => {
      setElapsed(Math.max(0, Math.floor((Date.now() - ticket.startedAt) / 1000)));
    }, 1000);

    return () => {
      window.clearInterval(phraseTimer);
      window.clearInterval(clockTimer);
    };
  }, [ticket.status, ticket.startedAt]);

  if (ticket.status === 'processing') {
    return (
      <button
        type="button"
        className={`${styles.card} ${styles.cardProcessing}`}
        onClick={() => onOpenModal(ticket.ticketId)}
        aria-label={`Ver animação do ticket ${ticket.ticketId}`}
      >
        <div className={styles.topRow}>
          <span className={styles.statusPill}>
            <span className={styles.pulseDot} aria-hidden="true" />
            <span>{STATUS_PHRASES[phraseIndex]}</span>
          </span>
          <span className={styles.ticketCode}>{ticket.ticketId}</span>
        </div>

        <h3 className={styles.title}>{ticket.title}</h3>

        <div className={styles.metaRow}>
          <span className={styles.pill}>{ticket.contextLabel}</span>
          <span className={styles.pill}>{elapsed}s</span>
        </div>

        <div className={styles.shimmerBar} aria-hidden="true">
          <div className={styles.shimmerFill} />
        </div>

        <span className={styles.ctaHint}>
          <Eye size={13} />
          <span>Toque para acompanhar a animação</span>
        </span>
      </button>
    );
  }

  if (ticket.status === 'completed' && ticket.createdTriageId) {
    return (
      <article className={`${styles.card} ${styles.cardCompleted}`}>
        <div className={styles.topRow}>
          <span className={`${styles.statusPill} ${styles.statusCompleted}`}>
            <CheckCircle2 size={13} />
            <span>Pronta!</span>
          </span>
          <button
            type="button"
            className={styles.dismissBtn}
            onClick={() => onDismiss(ticket.ticketId)}
            aria-label="Dispensar card temporário"
          >
            <X size={14} />
          </button>
        </div>

        <h3 className={styles.title}>
          {ticket.createdTriageTitle ?? ticket.title}
        </h3>

        <div className={styles.metaRow}>
          <span className={styles.pill}>{ticket.contextLabel}</span>
          {typeof ticket.totalDemands === 'number' && (
            <span className={styles.pill}>{ticket.totalDemands} demandas</span>
          )}
        </div>

        <Link
          to={`/triages/${ticket.createdTriageId}`}
          className={styles.openLink}
          onClick={() => onDismiss(ticket.ticketId)}
        >
          <Sparkles size={13} />
          <span>Abrir triagem</span>
          <ArrowRight size={13} />
        </Link>
      </article>
    );
  }

  return (
    <article className={`${styles.card} ${styles.cardFailed}`}>
      <div className={styles.topRow}>
        <span className={`${styles.statusPill} ${styles.statusFailed}`}>
          <AlertCircle size={13} />
          <span>Falha no ticket</span>
        </span>
        <button
          type="button"
          className={styles.dismissBtn}
          onClick={() => onDismiss(ticket.ticketId)}
          aria-label="Dispensar erro"
        >
          <X size={14} />
        </button>
      </div>

      <h3 className={styles.title}>{ticket.title}</h3>
      <p className={styles.errorText}>
        {ticket.errorMessage ?? 'Não foi possível concluir esta triagem.'}
      </p>
    </article>
  );
}
