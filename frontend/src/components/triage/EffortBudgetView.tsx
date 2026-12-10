import { useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Flame,
} from 'lucide-react';
import type { Demand, Esforco, Urgencia } from '../../types/models';
import { FormattedDetails } from './FormattedDetails';
import styles from './EffortBudgetView.module.css';

const EFFORT_WEIGHT: Record<Esforco, number> = {
  P: 1,
  M: 2,
  G: 3,
};

const EFFORT_TIME_LABEL: Record<Esforco, string> = {
  P: 'P • até 1h (1 pt)',
  M: 'M • 1h–4h (2 pts)',
  G: 'G • +4h (3 pts)',
};

const URGENCY_CLASS: Record<Urgencia, string> = {
  Alta: styles.tileAlta,
  Média: styles.tileMedia,
  Baixa: styles.tileBaixa,
};

const SIZE_CLASS: Record<Esforco, string> = {
  P: styles.sizeP,
  M: styles.sizeM,
  G: styles.sizeG,
};

interface EffortBudgetViewProps {
  demands: Demand[];
  onToggleDone: (demandId: string, concluida: boolean) => Promise<void>;
}

export function EffortBudgetView({
  demands,
  onToggleDone,
}: EffortBudgetViewProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [expandedDetailIds, setExpandedDetailIds] = useState<Set<string>>(
    () => new Set()
  );

  const toggleDetail = (demandId: string) => {
    setExpandedDetailIds((prev) => {
      const next = new Set(prev);
      if (next.has(demandId)) next.delete(demandId);
      else next.add(demandId);
      return next;
    });
  };

  const totalPoints = demands.reduce(
    (sum, item) => sum + EFFORT_WEIGHT[item.esforco],
    0
  );
  const completedPoints = demands
    .filter((item) => item.concluida)
    .reduce((sum, item) => sum + EFFORT_WEIGHT[item.esforco], 0);
  const progressPercent =
    totalPoints > 0 ? Math.round((completedPoints / totalPoints) * 100) : 0;

  const sortedByWeight = [...demands].sort((a, b) => {
    if (EFFORT_WEIGHT[b.esforco] !== EFFORT_WEIGHT[a.esforco]) {
      return EFFORT_WEIGHT[b.esforco] - EFFORT_WEIGHT[a.esforco];
    }
    const urgencyRank: Record<Urgencia, number> = { Alta: 3, Média: 2, Baixa: 1 };
    return urgencyRank[b.urgencia] - urgencyRank[a.urgencia];
  });

  const handleToggle = async (demand: Demand) => {
    setBusyId(demand.id);
    try {
      await onToggleDone(demand.id, !demand.concluida);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section
      className={styles.wrapper}
      aria-label="Orçamento de Esforço em blocos proporcionais"
    >
      <div className={styles.summaryCard}>
        <div className={styles.summaryTop}>
          <div>
            <h3 className={styles.summaryTitle}>
              <Flame size={17} />
              Orçamento de Esforço
            </h3>
            <p className={styles.summaryHint}>
              O tamanho do bloco representa o esforço (P, M, G) e a cor indica a
              urgência.
            </p>
          </div>
          <div className={styles.summaryMetric}>
            <strong>
              {completedPoints}/{totalPoints} pts
            </strong>
            <span>{progressPercent}% concluído</span>
          </div>
        </div>

        <div
          className={styles.progressTrack}
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className={styles.progressFill}
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className={styles.legend}>
          <span className={`${styles.legendDot} ${styles.dotAlta}`}>Alta</span>
          <span className={`${styles.legendDot} ${styles.dotMedia}`}>Média</span>
          <span className={`${styles.legendDot} ${styles.dotBaixa}`}>Baixa</span>
          <span className={styles.legendScale}>
            Escala: P (1×) • M (2×) • G (3×)
          </span>
        </div>
      </div>

      <div className={styles.treemapGrid}>
        {sortedByWeight.map((demand) => {
          const dueLabel = demand.dueDate
            ? new Date(demand.dueDate).toLocaleDateString('pt-BR', {
                timeZone: 'UTC',
              })
            : null;
          return (
            <article
              key={demand.id}
              className={`${styles.tile} ${URGENCY_CLASS[demand.urgencia]} ${
                SIZE_CLASS[demand.esforco]
              } ${demand.concluida ? styles.tileDone : ''}`}
            >
              <div className={styles.tileHeader}>
                <button
                  type="button"
                  className={`${styles.checkBtn} ${
                    demand.concluida ? styles.checkBtnDone : ''
                  }`}
                  onClick={() => void handleToggle(demand)}
                  disabled={busyId === demand.id}
                  aria-label={
                    demand.concluida
                      ? `Reabrir ${demand.titulo}`
                      : `Concluir ${demand.titulo}`
                  }
                >
                  {demand.concluida ? (
                    <CheckCircle2 size={19} />
                  ) : (
                    <Circle size={19} />
                  )}
                </button>
                <span className={styles.effortBadge}>
                  {EFFORT_TIME_LABEL[demand.esforco]}
                </span>
              </div>

              <h4
                className={`${styles.tileTitle} ${
                  demand.concluida ? styles.tileTitleDone : ''
                }`}
              >
                {demand.titulo}
              </h4>

              <p className={styles.tileNext}>{demand.proximoPasso}</p>

              {demand.detalhes && (
                <div className={styles.detailsWrap}>
                  <button
                    type="button"
                    className={styles.detailsToggleBtn}
                    onClick={() => toggleDetail(demand.id)}
                    aria-expanded={expandedDetailIds.has(demand.id)}
                  >
                    {expandedDetailIds.has(demand.id) ? (
                      <ChevronUp size={13} />
                    ) : (
                      <ChevronDown size={13} />
                    )}
                    <span>
                      {expandedDetailIds.has(demand.id)
                        ? 'Ocultar detalhes'
                        : 'Ver detalhes'}
                    </span>
                  </button>
                  {expandedDetailIds.has(demand.id) && (
                    <FormattedDetails text={demand.detalhes} compact />
                  )}
                </div>
              )}

              <div className={styles.tileFooter}>
                <span className={styles.metaPill}>{demand.urgencia}</span>
                <span className={styles.metaPill}>{demand.categoria}</span>
                {dueLabel && (
                  <span className={styles.metaPill}>
                    <CalendarClock size={11} />
                    {dueLabel}
                  </span>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
