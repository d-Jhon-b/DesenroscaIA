import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  GripVertical,
  Maximize2,
  Minimize2,
  MoveRight,
  Plus,
  X,
} from 'lucide-react';
import type { Demand, Esforco, Urgencia } from '../../types/models';
import { FormattedDetails } from './FormattedDetails';
import styles from './CartesianMatrixView.module.css';

type QuadrantId = 'do-now' | 'plan' | 'quick-wins' | 'later';

interface QuadrantMeta {
  id: QuadrantId;
  title: string;
  shortTitle: string;
  subtitle: string;
  targetUrgencia: Urgencia;
  targetEsforco: Esforco;
  accentClass: string;
  dotClass: string;
}

const MOBILE_PREVIEW_LIMIT = 2;
const MOBILE_EXPANDED_PREVIEW_LIMIT = 4;

const QUADRANTS: QuadrantMeta[] = [
  {
    id: 'do-now',
    title: 'Fazer Agora',
    shortTitle: 'Fazer Agora',
    subtitle: 'Alta • Esforço P/M',
    targetUrgencia: 'Alta',
    targetEsforco: 'P',
    accentClass: styles.quadDoNow,
    dotClass: styles.dotDoNow,
  },
  {
    id: 'plan',
    title: 'Planejar / Quebrar',
    shortTitle: 'Planejar',
    subtitle: 'Alta • Esforço G',
    targetUrgencia: 'Alta',
    targetEsforco: 'G',
    accentClass: styles.quadPlan,
    dotClass: styles.dotPlan,
  },
  {
    id: 'quick-wins',
    title: 'Ganhos Rápidos',
    shortTitle: 'Rápidos',
    subtitle: 'Média/Baixa • P',
    targetUrgencia: 'Média',
    targetEsforco: 'P',
    accentClass: styles.quadQuickWins,
    dotClass: styles.dotQuickWins,
  },
  {
    id: 'later',
    title: 'Quando Sobrar',
    shortTitle: 'Depois',
    subtitle: 'Média/Baixa • M/G',
    targetUrgencia: 'Baixa',
    targetEsforco: 'M',
    accentClass: styles.quadLater,
    dotClass: styles.dotLater,
  },
];

function resolveQuadrant(demand: Demand): QuadrantId {
  if (demand.urgencia === 'Alta') {
    return demand.esforco === 'G' ? 'plan' : 'do-now';
  }
  return demand.esforco === 'P' ? 'quick-wins' : 'later';
}

function formatDueDate(dueDate: string | null): string | null {
  if (!dueDate) return null;
  return new Date(dueDate).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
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
  const [modalQuadId, setModalQuadId] = useState<QuadrantId | null>(null);
  const [mobileExpanded, setMobileExpanded] = useState(false);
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

  useEffect(() => {
    if (!modalQuadId && !mobileExpanded) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (modalQuadId) {
          setModalQuadId(null);
        } else {
          setMobileExpanded(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalQuadId, mobileExpanded]);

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

  const activeModalQuad = modalQuadId
    ? QUADRANTS.find((q) => q.id === modalQuadId) ?? null
    : null;
  const activeModalItems = modalQuadId ? grouped.get(modalQuadId) ?? [] : [];

  const previewLimit = mobileExpanded
    ? MOBILE_EXPANDED_PREVIEW_LIMIT
    : MOBILE_PREVIEW_LIMIT;

  return (
    <section
      className={styles.boardShell}
      aria-label="Quadro interativo de prioridades (Kanban no desktop e Matriz 2x2 no mobile)"
    >
      <div className={styles.axisHeader}>
        <span className={`${styles.axisBadge} ${styles.desktopOnlyBadge}`}>
          Arraste cards entre colunas para atualizar prioridade
        </span>
        <span className={styles.axisBadge}>
          Urgência × Esforço ({demands.length})
        </span>
        <button
          type="button"
          className={styles.mobileExpandBtn}
          onClick={() => setMobileExpanded(true)}
          aria-label="Expandir plano cartesiano em tela cheia"
          title="Expandir áreas"
        >
          <Maximize2 size={13} />
          <span>Expandir</span>
        </button>
      </div>

      {/* DESKTOP: GitHub Projects-style 4-column Kanban */}
      <div className={styles.desktopKanban}>
        {QUADRANTS.map((quad) => {
          const items = grouped.get(quad.id) ?? [];
          const isDropTarget = dragOverQuad === quad.id;
          return (
            <div
              key={quad.id}
              className={`${styles.kanbanColumn} ${quad.accentClass} ${
                isDropTarget ? styles.kanbanDropTarget : ''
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
              <header className={styles.columnHeader}>
                <div className={styles.columnTitleWrap}>
                  <span
                    className={`${styles.quadDot} ${quad.dotClass}`}
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className={styles.quadTitle}>{quad.title}</h3>
                    <span className={styles.quadSubtitle}>{quad.subtitle}</span>
                  </div>
                </div>
                <span className={styles.quadCount}>{items.length}</span>
              </header>

              <div className={styles.columnScroll}>
                {isDropTarget && (
                  <div className={styles.dropHint}>
                    Soltar para mover para {quad.shortTitle}
                  </div>
                )}

                {items.length === 0 ? (
                  <p className={styles.quadEmpty}>
                    Arraste uma tarefa para esta coluna.
                  </p>
                ) : (
                  items.map((demand) => {
                    const dueLabel = formatDueDate(demand.dueDate);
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
                        className={`${styles.kanbanCard} ${
                          demand.concluida ? styles.cardDone : ''
                        } ${draggingId === demand.id ? styles.cardDragging : ''}`}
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
                              <CheckCircle2 size={17} />
                            ) : (
                              <Circle size={17} />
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
                            title="Arrastar para outra coluna"
                          >
                            <GripVertical size={14} />
                          </span>
                        </div>

                        <p className={styles.cardNextStep}>{demand.proximoPasso}</p>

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
                              aria-label={`Mover ${demand.titulo} para outra coluna`}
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
                                  {target.shortTitle}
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

      {/* MOBILE: 2x2 Liquid Glass Cartesian Grid fitted to ~90% viewport */}
      <div
        className={`${styles.mobileMatrixShell} ${
          mobileExpanded ? styles.mobileMatrixFullscreen : ''
        }`}
      >
        {mobileExpanded && (
          <div className={styles.fullscreenTopBar}>
            <div className={styles.fullscreenTitleWrap}>
              <span className={styles.fullscreenTitle}>Plano Cartesiano</span>
              <span className={styles.fullscreenSub}>
                Urgência × Esforço ({demands.length} itens)
              </span>
            </div>
            <button
              type="button"
              className={styles.fullscreenCloseBtn}
              onClick={() => setMobileExpanded(false)}
              aria-label="Recolher visualização expandida"
            >
              <Minimize2 size={14} />
              <span>Recolher</span>
            </button>
          </div>
        )}

        <div
          className={`${styles.mobileMatrixGrid} ${
            mobileExpanded ? styles.mobileMatrixGridExpanded : ''
          }`}
        >
          {QUADRANTS.map((quad) => {
            const items = grouped.get(quad.id) ?? [];
            const visibleItems = items.slice(0, previewLimit);
            const overflowCount = Math.max(0, items.length - previewLimit);

            return (
              <div
                key={quad.id}
                className={`${styles.mobileQuad} ${quad.accentClass}`}
              >
                <button
                  type="button"
                  className={styles.mobileQuadHeader}
                  onClick={() => setModalQuadId(quad.id)}
                  aria-label={`Abrir lista completa de ${quad.title} (${items.length})`}
                >
                  <div className={styles.mobileQuadTitleGroup}>
                    <span
                      className={`${styles.quadDot} ${quad.dotClass}`}
                      aria-hidden="true"
                    />
                    <span className={styles.mobileQuadTitle}>
                      {quad.shortTitle}
                    </span>
                  </div>
                  <span className={styles.mobileQuadCount}>
                    {items.length}
                    <ArrowUpRight size={11} />
                  </span>
                </button>

                <div className={styles.mobileMiniList}>
                  {visibleItems.length === 0 ? (
                    <span className={styles.mobileEmpty}>Sem itens</span>
                  ) : (
                    visibleItems.map((demand) => (
                      <div
                        key={demand.id}
                        className={`${styles.mobileMiniCard} ${
                          demand.concluida ? styles.cardDone : ''
                        }`}
                      >
                        <button
                          type="button"
                          className={`${styles.miniCheckBtn} ${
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
                            <CheckCircle2 size={15} />
                          ) : (
                            <Circle size={15} />
                          )}
                        </button>
                        <button
                          type="button"
                          className={`${styles.mobileMiniTitle} ${
                            demand.concluida ? styles.cardTitleDone : ''
                          }`}
                          onClick={() => setModalQuadId(quad.id)}
                        >
                          {demand.titulo}
                        </button>
                      </div>
                    ))
                  )}
                </div>

                {overflowCount > 0 && (
                  <button
                    type="button"
                    className={styles.moreBtn}
                    onClick={() => setModalQuadId(quad.id)}
                  >
                    <Plus size={12} />
                    <span>Mais (+{overflowCount})</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* LIQUID GLASS MODAL FOR QUADRANT FULL LIST */}
      {activeModalQuad && (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-labelledby="quadrant-modal-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setModalQuadId(null);
            }
          }}
        >
          <div className={styles.modalCard}>
            <div className={styles.modalHeader}>
              <div className={styles.modalTitleWrap}>
                <span
                  className={`${styles.quadDot} ${activeModalQuad.dotClass}`}
                  aria-hidden="true"
                />
                <div>
                  <h3 id="quadrant-modal-title" className={styles.modalTitle}>
                    {activeModalQuad.title} ({activeModalItems.length})
                  </h3>
                  <span className={styles.quadSubtitle}>
                    {activeModalQuad.subtitle}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setModalQuadId(null)}
                aria-label="Fechar lista do quadrante"
              >
                <X size={18} />
              </button>
            </div>

            <div className={styles.modalList}>
              {activeModalItems.length === 0 ? (
                <p className={styles.quadEmpty}>
                  Nenhuma tarefa neste quadrante no momento.
                </p>
              ) : (
                activeModalItems.map((demand) => {
                  const dueLabel = formatDueDate(demand.dueDate);
                  return (
                    <article
                      key={demand.id}
                      className={`${styles.modalItem} ${
                        demand.concluida ? styles.cardDone : ''
                      }`}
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
                            <CheckCircle2 size={19} />
                          ) : (
                            <Circle size={19} />
                          )}
                        </button>
                        <div className={styles.modalItemBody}>
                          <span
                            className={`${styles.cardTitle} ${
                              demand.concluida ? styles.cardTitleDone : ''
                            }`}
                          >
                            {demand.titulo}
                          </span>
                          <p className={styles.cardNextStep}>
                            <strong>Próximo passo:</strong> {demand.proximoPasso}
                          </p>
                          <div className={styles.cardMeta}>
                            <span className={styles.metaChip}>
                              {demand.urgencia} • Esforço {demand.esforco}
                            </span>
                            <span className={styles.metaChip}>
                              {demand.categoria}
                            </span>
                            {dueLabel && (
                              <span className={styles.dueChip}>
                                <CalendarClock size={11} />
                                {dueLabel}
                              </span>
                            )}
                          </div>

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
                                <FormattedDetails
                                  text={demand.detalhes}
                                  compact
                                />
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className={styles.quickMoveRow}>
                        <span className={styles.quickMoveLabel}>Mover para:</span>
                        <div className={styles.quickMovePills}>
                          {QUADRANTS.filter((q) => q.id !== activeModalQuad.id).map(
                            (target) => (
                              <button
                                key={target.id}
                                type="button"
                                className={styles.quickMovePill}
                                disabled={busyId === demand.id}
                                onClick={() =>
                                  void moveDemandToQuadrant(demand.id, target.id)
                                }
                              >
                                <span
                                  className={`${styles.miniDot} ${target.dotClass}`}
                                  aria-hidden="true"
                                />
                                <span>{target.shortTitle}</span>
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
