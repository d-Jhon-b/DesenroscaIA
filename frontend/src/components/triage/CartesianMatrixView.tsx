import { useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Circle,
  GripVertical,
  MoveRight,
} from 'lucide-react';
import type { Demand, Esforco, Urgencia } from '../../types/models';
import styles from './CartesianMatrixView.module.css';

type QuadrantId = 'do-now' | 'plan' | 'quick-wins' | 'later';

interface QuadrantMeta {
  id: QuadrantId;
  title: string;
  subtitle: string;
  targetUrgencia: Urgencia;
  targetEsforco: Esforco;
  accentClass: string;
}

const QUADRANTS: QuadrantMeta[] = [
  {
    id: 'do-now',
    title: 'Fazer Agora',
    subtitle: 'Urgência Alta • Esforço P ou M',
    targetUrgencia: 'Alta',
    targetEsforco: 'P',
    accentClass: styles.quadDoNow,
  },
  {
    id: 'plan',
    title: 'Planejar / Quebrar',
    subtitle: 'Urgência Alta • Esforço G',
    targetUrgencia: 'Alta',
    targetEsforco: 'G',
    accentClass: styles.quadPlan,
  },
  {
    id: 'quick-wins',
    title: 'Ganhos Rápidos',
    subtitle: 'Urgência Média/Baixa • Esforço P',
    targetUrgencia: 'Média',
    targetEsforco: 'P',
    accentClass: styles.quadQuickWins,
  },
  {
    id: 'later',
    title: 'Quando Sobrar',
    subtitle: 'Urgência Média/Baixa • Esforço M ou G',
    targetUrgencia: 'Baixa',
    targetEsforco: 'M',
    accentClass: styles.quadLater,
  },
];

function resolveQuadrant(demand: Demand): QuadrantId {
  if (demand.urgencia === 'Alta') {
    return demand.esforco === 'G' ? 'plan' : 'do-now';
  }
  return demand.esforco === 'P' ? 'quick-wins' : 'later';
}

interface CartesianMatrixViewProps {
  demands: Demand[];
  onToggleDone: (demandId: string, concluida: boolean) => Promise<void>;
  onMoveQuadrant: (
    demandId: string,
    urgencia: Urgencia,
    esforco: Esforco
  ) => Promise<void>;
}

export function CartesianMatrixView({
  demands,
  onToggleDone,
  onMoveQuadrant,
}: CartesianMatrixViewProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverQuad, setDragOverQuad] = useState<QuadrantId | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const grouped = new Map<QuadrantId, Demand[]>();
  for (const q of QUADRANTS) grouped.set(q.id, []);
  for (const demand of demands) {
    grouped.get(resolveQuadrant(demand))?.push(demand);
  }

  const moveDemandToQuadrant = async (demandId: string, quadId: QuadrantId) => {
    const demand = demands.find((item) => item.id === demandId);
    const quad = QUADRANTS.find((q) => q.id === quadId);
    if (!demand || !quad) return;
    if (resolveQuadrant(demand) === quadId) return;

    setBusyId(demandId);
    try {
      await onMoveQuadrant(demandId, quad.targetUrgencia, quad.targetEsforco);
    } finally {
      setBusyId(null);
    }
  };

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
      className={styles.boardShell}
      aria-label="Plano Cartesiano de prioridades (Urgência por Esforço)"
    >
      <div className={styles.axisHeader}>
        <span className={styles.axisBadge}>Eixo Y: Urgência (Alta ↑)</span>
        <span className={styles.axisBadge}>
          Eixo X: Esforço (Rápido P/M ← → Complexo G)
        </span>
      </div>

      <div className={styles.gridCanvas}>
        {QUADRANTS.map((quad) => {
          const items = grouped.get(quad.id) ?? [];
          const isDropTarget = dragOverQuad === quad.id;
          return (
            <div
              key={quad.id}
              className={`${styles.quadrant} ${quad.accentClass} ${
                isDropTarget ? styles.quadDropTarget : ''
              }`}
              onDragOver={(event) => {
                event.preventDefault();
                if (dragOverQuad !== quad.id) setDragOverQuad(quad.id);
              }}
              onDragLeave={() => {
                if (dragOverQuad === quad.id) setDragOverQuad(null);
              }}
              onDrop={(event) => {
                event.preventDefault();
                const droppedId =
                  event.dataTransfer.getData('text/plain') || draggingId;
                setDragOverQuad(null);
                setDraggingId(null);
                if (droppedId) {
                  void moveDemandToQuadrant(droppedId, quad.id);
                }
              }}
            >
              <header className={styles.quadHeader}>
                <div>
                  <h3 className={styles.quadTitle}>{quad.title}</h3>
                  <span className={styles.quadSubtitle}>{quad.subtitle}</span>
                </div>
                <span className={styles.quadCount}>{items.length}</span>
              </header>

              <div className={styles.cardStack}>
                {items.length === 0 ? (
                  <p className={styles.quadEmpty}>
                    Arraste um card para cá ou mova pelo seletor rápido.
                  </p>
                ) : (
                  items.map((demand) => {
                    const dueLabel = demand.dueDate
                      ? new Date(demand.dueDate).toLocaleDateString('pt-BR', {
                          timeZone: 'UTC',
                        })
                      : null;
                    return (
                      <article
                        key={demand.id}
                        draggable={busyId !== demand.id}
                        onDragStart={(event) => {
                          setDraggingId(demand.id);
                          event.dataTransfer.setData('text/plain', demand.id);
                          event.dataTransfer.effectAllowed = 'move';
                        }}
                        onDragEnd={() => {
                          setDraggingId(null);
                          setDragOverQuad(null);
                        }}
                        className={`${styles.stickyCard} ${
                          demand.concluida ? styles.stickyCardDone : ''
                        } ${draggingId === demand.id ? styles.stickyCardDragging : ''}`}
                      >
                        <div className={styles.cardTop}>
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
                              <CheckCircle2 size={18} />
                            ) : (
                              <Circle size={18} />
                            )}
                          </button>
                          <span
                            className={`${styles.cardTitle} ${
                              demand.concluida ? styles.cardTitleDone : ''
                            }`}
                          >
                            {demand.titulo}
                          </span>
                          <span
                            className={styles.dragHandle}
                            aria-hidden="true"
                            title="Arraste para mover de quadrante"
                          >
                            <GripVertical size={15} />
                          </span>
                        </div>

                        <p className={styles.cardNextStep}>{demand.proximoPasso}</p>

                        <div className={styles.cardFooter}>
                          <div className={styles.cardMeta}>
                            <span className={styles.metaChip}>
                              {demand.urgencia} • {demand.esforco}
                            </span>
                            {dueLabel && (
                              <span className={styles.dueChip}>
                                <CalendarClock size={11} />
                                {dueLabel}
                              </span>
                            )}
                          </div>

                          <label className={styles.moveWrap}>
                            <MoveRight size={12} aria-hidden="true" />
                            <select
                              className={styles.moveSelect}
                              aria-label={`Mover ${demand.titulo} para outro quadrante`}
                              value={quad.id}
                              disabled={busyId === demand.id}
                              onChange={(event) =>
                                void moveDemandToQuadrant(
                                  demand.id,
                                  event.target.value as QuadrantId
                                )
                              }
                            >
                              {QUADRANTS.map((target) => (
                                <option key={target.id} value={target.id}>
                                  {target.title}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
