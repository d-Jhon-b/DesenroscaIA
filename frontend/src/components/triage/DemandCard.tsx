import { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Pencil,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import type {
  Categoria,
  Demand,
  Esforco,
  PublicDemand,
  Urgencia,
} from '../../types/models';
import { FormattedDetails } from './FormattedDetails';
import styles from './DemandCard.module.css';

interface DemandCardProps {
  demand: Demand | PublicDemand;
  readOnly?: boolean;
  onToggleDone?: (id: string, concluida: boolean) => Promise<void>;
  onUpdate?: (
    id: string,
    changes: {
      titulo: string;
      categoria: Categoria;
      urgencia: Urgencia;
      esforco: Esforco;
      proximoPasso: string;
      justificativa: string;
      detalhes: string | null;
      dueDate: string | null;
    }
  ) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

function urgencyClass(urgencia: Urgencia): string {
  if (urgencia === 'Alta') return styles.urgencyAlta;
  if (urgencia === 'Média') return styles.urgencyMedia;
  return styles.urgencyBaixa;
}

function formatDueBadge(dueDateIso: string, concluida: boolean): {
  label: string;
  className: string;
} {
  const date = new Date(dueDateIso);
  const formatted = date.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
  if (concluida) {
    return { label: `Prazo: ${formatted}`, className: styles.badgeNeutral };
  }
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const soonThreshold = new Date(startOfToday.getTime() + 1000 * 60 * 60 * 48);

  if (date < startOfToday) {
    return { label: `Vencida (${formatted})`, className: styles.badgeOverdue };
  }
  if (date <= soonThreshold) {
    return { label: `Vence em breve (${formatted})`, className: styles.badgeDueSoon };
  }
  return { label: `Prazo: ${formatted}`, className: styles.badgeNeutral };
}

export function DemandCard({
  demand,
  readOnly = false,
  onToggleDone,
  onUpdate,
  onDelete,
}: DemandCardProps) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const [titulo, setTitulo] = useState(demand.titulo);
  const [categoria, setCategoria] = useState<Categoria>(demand.categoria);
  const [urgencia, setUrgencia] = useState<Urgencia>(demand.urgencia);
  const [esforco, setEsforco] = useState<Esforco>(demand.esforco);
  const [proximoPasso, setProximoPasso] = useState(demand.proximoPasso);
  const [justificativa, setJustificativa] = useState(demand.justificativa);
  const [detalhes, setDetalhes] = useState(demand.detalhes ?? '');
  const [dueDate, setDueDate] = useState(
    demand.dueDate ? demand.dueDate.slice(0, 10) : ''
  );

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!onUpdate) return;
    setSaving(true);
    try {
      await onUpdate(demand.id, {
        titulo,
        categoria,
        urgencia,
        esforco,
        proximoPasso,
        justificativa,
        detalhes: detalhes.trim() || null,
        dueDate: dueDate || null,
      });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  if (editing && !readOnly) {
    return (
      <article className={`${styles.card} ${styles.cardEditing}`} data-editing="true">
        <form onSubmit={handleSave} className={styles.editForm}>
          <div className={styles.field}>
            <label htmlFor={`titulo-${demand.id}`}>Título</label>
            <input
              id={`titulo-${demand.id}`}
              className={styles.input}
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              maxLength={120}
              required
            />
          </div>

          <div className={styles.editGrid}>
            <div className={styles.field}>
              <label htmlFor={`urgencia-${demand.id}`}>Urgência</label>
              <select
                id={`urgencia-${demand.id}`}
                className={styles.select}
                value={urgencia}
                onChange={(e) => setUrgencia(e.target.value as Urgencia)}
              >
                <option value="Alta">Alta</option>
                <option value="Média">Média</option>
                <option value="Baixa">Baixa</option>
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor={`esforco-${demand.id}`}>Esforço</label>
              <select
                id={`esforco-${demand.id}`}
                className={styles.select}
                value={esforco}
                onChange={(e) => setEsforco(e.target.value as Esforco)}
              >
                <option value="P">P (até 1h)</option>
                <option value="M">M (1h a 4h)</option>
                <option value="G">G (+4h)</option>
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor={`categoria-${demand.id}`}>Categoria</label>
              <select
                id={`categoria-${demand.id}`}
                className={styles.select}
                value={categoria}
                onChange={(e) => setCategoria(e.target.value as Categoria)}
              >
                <option value="Estudo">Estudo</option>
                <option value="Freela">Freela</option>
                <option value="Equipe">Equipe</option>
                <option value="Pessoal">Pessoal</option>
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor={`due-${demand.id}`}>Data limite (opcional)</label>
              <input
                id={`due-${demand.id}`}
                type="date"
                className={styles.input}
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor={`passo-${demand.id}`}>Próximo passo</label>
            <textarea
              id={`passo-${demand.id}`}
              className={styles.textarea}
              value={proximoPasso}
              onChange={(e) => setProximoPasso(e.target.value)}
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor={`just-${demand.id}`}>Justificativa</label>
            <input
              id={`just-${demand.id}`}
              className={styles.input}
              value={justificativa}
              onChange={(e) => setJustificativa(e.target.value)}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor={`det-${demand.id}`}>Detalhes / Instruções completas (opcional)</label>
            <textarea
              id={`det-${demand.id}`}
              className={styles.textarea}
              value={detalhes}
              onChange={(e) => setDetalhes(e.target.value)}
              rows={4}
            />
          </div>

          <div className={styles.editFooter}>
            <button
              type="button"
              className={styles.cancelBtn}
              onClick={() => setEditing(false)}
              disabled={saving}
            >
              <X size={15} />
              Cancelar
            </button>
            <button type="submit" className={styles.saveBtn} disabled={saving}>
              <Save size={15} />
              {saving ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      </article>
    );
  }

  return (
    <article className={`${styles.card} ${demand.concluida ? styles.cardDone : ''}`}>
      <div className={styles.topRow}>
        <div className={styles.titleWrap}>
          <button
            type="button"
            className={`${styles.checkBtn} ${demand.concluida ? styles.checkDone : ''}`}
            disabled={readOnly || !onToggleDone}
            onClick={() => onToggleDone?.(demand.id, !demand.concluida)}
            aria-label={
              demand.concluida ? 'Marcar como pendente' : 'Marcar como concluída'
            }
          >
            {demand.concluida ? <CheckCircle2 size={20} /> : <Circle size={20} />}
          </button>

          <div>
            <h3 className={`${styles.title} ${demand.concluida ? styles.titleDone : ''}`}>
              {demand.titulo}
            </h3>
          </div>
        </div>

        {!readOnly && (
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.iconBtn}
              onClick={() => setEditing(true)}
              aria-label="Editar demanda"
            >
              <Pencil size={15} />
            </button>
            <button
              type="button"
              className={`${styles.iconBtn} ${styles.deleteBtn}`}
              onClick={() => onDelete?.(demand.id)}
              aria-label="Excluir demanda"
            >
              <Trash2 size={15} />
            </button>
          </div>
        )}
      </div>

      <div className={styles.badges}>
        <span className={`${styles.badge} ${urgencyClass(demand.urgencia)}`}>
          Urgência: {demand.urgencia}
        </span>
        <span className={`${styles.badge} ${styles.badgeNeutral}`}>
          Esforço: {demand.esforco}
        </span>
        <span className={`${styles.badge} ${styles.badgeNeutral}`}>
          {demand.categoria}
        </span>
        {demand.dueDate && (() => {
          const due = formatDueBadge(demand.dueDate, demand.concluida);
          return (
            <span className={`${styles.badge} ${styles.badgeDue} ${due.className}`}>
              <Calendar size={12} />
              {due.label}
            </span>
          );
        })()}
      </div>

      <div className={styles.detailBlock}>
        <p className={styles.detailText}>
          <span className={styles.detailLabel}>Próximo passo: </span>
          {demand.proximoPasso}
        </p>
        <p className={styles.detailText}>
          <span className={styles.detailLabel}>Justificativa: </span>
          {demand.justificativa}
        </p>
      </div>

      {demand.detalhes && (
        <>
          <button
            type="button"
            className={styles.detailsToggle}
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
          >
            {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            <span>{expanded ? 'Ocultar detalhes' : 'Ver detalhes'}</span>
          </button>

          {expanded && <FormattedDetails text={demand.detalhes} />}
        </>
      )}
    </article>
  );
}
