import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  Grid2x2,
  LayoutGrid,
  List,
  Plus,
  QrCode,
} from 'lucide-react';
import { AppHeader } from '../components/layout/AppHeader';
import { ExportModal } from '../components/modals/ExportModal';
import { ShareQrModal } from '../components/modals/ShareQrModal';
import { CartesianMatrixView } from '../components/triage/CartesianMatrixView';
import { DemandCard } from '../components/triage/DemandCard';
import { EffortBudgetView } from '../components/triage/EffortBudgetView';
import { ApiClientError } from '../services/api';
import { triageService } from '../services/triageService';
import type {
  Categoria,
  Esforco,
  Triage,
  Urgencia,
} from '../types/models';
import styles from './TriageDetailPage.module.css';

const URGENCY_WEIGHT: Record<Urgencia, number> = {
  Alta: 3,
  Média: 2,
  Baixa: 1,
};

type TriageViewMode = 'list' | 'cartesian' | 'effort';

const VIEW_MODE_STORAGE_KEY = 'desenroscaia:triage_view_mode';

function loadInitialViewMode(): TriageViewMode {
  try {
    const saved = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    if (saved === 'list' || saved === 'cartesian' || saved === 'effort') {
      return saved;
    }
  } catch {
    return 'list';
  }
  return 'list';
}

export function TriageDetailPage() {
  const { id } = useParams<{ id: string }>();

  const [triage, setTriage] = useState<Triage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<TriageViewMode>(loadInitialViewMode);

  const handleSelectViewMode = (nextMode: TriageViewMode) => {
    setViewMode(nextMode);
    try {
      localStorage.setItem(VIEW_MODE_STORAGE_KEY, nextMode);
    } catch {
      // Ignore storage errors in private browsing
    }
  };

  const [urgencyFilter, setUrgencyFilter] = useState<string>('Todas');
  const [categoryFilter, setCategoryFilter] = useState<string>('Todas');
  const [effortFilter, setEffortFilter] = useState<string>('Todos');
  const [statusFilter, setStatusFilter] = useState<string>('Todas');

  const [showShareModal, setShowShareModal] = useState(false);
  const [exportData, setExportData] = useState<{
    filename: string;
    markdown: string;
  } | null>(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitulo, setNewTitulo] = useState('');
  const [newCategoria, setNewCategoria] = useState<Categoria>('Estudo');
  const [newUrgencia, setNewUrgencia] = useState<Urgencia>('Média');
  const [newEsforco, setNewEsforco] = useState<Esforco>('P');
  const [newProximoPasso, setNewProximoPasso] = useState('');
  const [newJustificativa, setNewJustificativa] = useState('');
  const [newDueDate, setNewDueDate] = useState('');

  useEffect(() => {
    if (!id) return;
    triageService
      .getById(id)
      .then((res) => setTriage(res.triage))
      .catch((err) =>
        setError(
          err instanceof ApiClientError
            ? err.message
            : 'Não foi possível carregar os detalhes da triagem.'
        )
      )
      .finally(() => setLoading(false));
  }, [id]);

  const filteredDemands = useMemo(() => {
    if (!triage) return [];
    return [...triage.demands]
      .filter((d) => urgencyFilter === 'Todas' || d.urgencia === urgencyFilter)
      .filter((d) => categoryFilter === 'Todas' || d.categoria === categoryFilter)
      .filter((d) => effortFilter === 'Todos' || d.esforco === effortFilter)
      .filter((d) => {
        if (statusFilter === 'Pendentes') return !d.concluida;
        if (statusFilter === 'Concluídas') return d.concluida;
        return true;
      })
      .sort((a, b) => {
        if (URGENCY_WEIGHT[b.urgencia] !== URGENCY_WEIGHT[a.urgencia]) {
          return URGENCY_WEIGHT[b.urgencia] - URGENCY_WEIGHT[a.urgencia];
        }
        return a.ordem - b.ordem;
      });
  }, [triage, urgencyFilter, categoryFilter, effortFilter, statusFilter]);

  const handleToggleDone = async (demandId: string, concluida: boolean) => {
    if (!triage) return;
    const updated = await triageService.updateDemand(triage.id, demandId, {
      concluida,
    });
    setTriage((prev) =>
      prev
        ? {
            ...prev,
            demands: prev.demands.map((d) => (d.id === demandId ? updated : d)),
          }
        : prev
    );
  };

  const handleUpdateDemand = async (
    demandId: string,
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
  ) => {
    if (!triage) return;
    const updated = await triageService.updateDemand(triage.id, demandId, changes);
    setTriage((prev) =>
      prev
        ? {
            ...prev,
            demands: prev.demands.map((d) => (d.id === demandId ? updated : d)),
          }
        : prev
    );
  };

  const handleMoveQuadrant = async (
    demandId: string,
    urgencia: Urgencia,
    esforco: Esforco
  ) => {
    if (!triage) return;
    const updated = await triageService.updateDemand(triage.id, demandId, {
      urgencia,
      esforco,
    });
    setTriage((prev) =>
      prev
        ? {
            ...prev,
            demands: prev.demands.map((d) => (d.id === demandId ? updated : d)),
          }
        : prev
    );
  };

  const handleDeleteDemand = async (demandId: string) => {
    if (!triage) return;
    await triageService.deleteDemand(triage.id, demandId);
    setTriage((prev) =>
      prev
        ? {
            ...prev,
            demands: prev.demands.filter((d) => d.id !== demandId),
          }
        : prev
    );
  };

  const handleAddDemand = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!triage) return;
    const created = await triageService.addDemand(triage.id, {
      titulo: newTitulo,
      categoria: newCategoria,
      urgencia: newUrgencia,
      esforco: newEsforco,
      proximoPasso: newProximoPasso,
      justificativa: newJustificativa || undefined,
      dueDate: newDueDate || null,
    });
    setTriage((prev) =>
      prev ? { ...prev, demands: [...prev.demands, created] } : prev
    );
    setNewTitulo('');
    setNewProximoPasso('');
    setNewJustificativa('');
    setNewDueDate('');
    setShowAddForm(false);
  };

  const handleToggleShare = async (isPublic: boolean) => {
    if (!triage) return;
    const updated = await triageService.toggleShare(triage.id, isPublic);
    setTriage(updated);
  };

  const handleOpenExport = async () => {
    if (!triage) return;
    const data = await triageService.exportMarkdown(triage.id);
    setExportData(data);
  };

  const completedCount = triage
    ? triage.demands.filter((d) => d.concluida).length
    : 0;

  return (
    <>
      <AppHeader />
      <main className={styles.container}>
        <Link to="/dashboard" className={styles.backLink}>
          <ArrowLeft size={16} />
          Voltar
        </Link>

        {loading && <p className={styles.emptyState}>Carregando triagem...</p>}
        {error && <div className={styles.errorBox}>{error}</div>}

        {triage && (
          <>
            <section className={styles.headerCard}>
              <div>
                <h1 className={styles.title}>{triage.title}</h1>
                <div className={styles.meta}>
                  <span>Contexto: {triage.contextType}</span>
                  <span>•</span>
                  <span>
                    {completedCount}/{triage.demands.length} concluídas
                  </span>
                  <span>•</span>
                  <span>Provedor: {triage.aiProvider}</span>
                  {triage.isPublic && (
                    <>
                      <span>•</span>
                      <span>Compartilhamento ativo</span>
                    </>
                  )}
                </div>
              </div>

              <div className={styles.headerActions}>
                <button
                  type="button"
                  className={`${styles.secondaryBtn} ${styles.iconResponsiveBtn}`}
                  onClick={() => setShowAddForm((prev) => !prev)}
                  aria-label="Nova demanda"
                  title="Nova demanda"
                >
                  <Plus size={16} />
                  <span className={styles.btnLabelDesktop}>Nova</span>
                </button>
                <button
                  type="button"
                  className={`${styles.secondaryBtn} ${styles.iconResponsiveBtn}`}
                  onClick={handleOpenExport}
                  aria-label="Exportar"
                  title="Exportar"
                >
                  <Download size={16} />
                  <span className={styles.btnLabelDesktop}>Exportar</span>
                </button>
                <button
                  type="button"
                  className={`${styles.primaryBtn} ${styles.iconResponsiveBtn}`}
                  onClick={() => setShowShareModal(true)}
                  aria-label="Compartilhar QR Code"
                  title="Compartilhar QR Code"
                >
                  <QrCode size={16} />
                  <span className={styles.btnLabelDesktop}>QR Code</span>
                </button>
              </div>
            </section>

            {triage.caveats && (
              <section className={styles.caveatsBox} aria-label="Ressalvas da triagem">
                <strong>Ressalvas / Critérios de prioridade: </strong>
                <span>{triage.caveats}</span>
              </section>
            )}

            {showAddForm && (
              <section className={styles.addCard}>
                <form onSubmit={handleAddDemand} className={styles.addForm}>
                  <input
                    className={styles.input}
                    placeholder="Título da demanda"
                    value={newTitulo}
                    onChange={(e) => setNewTitulo(e.target.value)}
                    required
                  />
                  <div className={styles.addGrid}>
                    <select
                      className={styles.select}
                      value={newUrgencia}
                      onChange={(e) => setNewUrgencia(e.target.value as Urgencia)}
                    >
                      <option value="Alta">Urgência: Alta</option>
                      <option value="Média">Urgência: Média</option>
                      <option value="Baixa">Urgência: Baixa</option>
                    </select>
                    <select
                      className={styles.select}
                      value={newEsforco}
                      onChange={(e) => setNewEsforco(e.target.value as Esforco)}
                    >
                      <option value="P">Esforço: P (até 1h)</option>
                      <option value="M">Esforço: M (1h–4h)</option>
                      <option value="G">Esforço: G (+4h)</option>
                    </select>
                    <select
                      className={styles.select}
                      value={newCategoria}
                      onChange={(e) => setNewCategoria(e.target.value as Categoria)}
                    >
                      <option value="Estudo">Estudo</option>
                      <option value="Freela">Freela</option>
                      <option value="Equipe">Equipe</option>
                      <option value="Pessoal">Pessoal</option>
                    </select>
                    <input
                      type="date"
                      className={styles.input}
                      value={newDueDate}
                      onChange={(e) => setNewDueDate(e.target.value)}
                      aria-label="Data limite opcional"
                    />
                  </div>
                  <input
                    className={styles.input}
                    placeholder="Próximo passo concreto"
                    value={newProximoPasso}
                    onChange={(e) => setNewProximoPasso(e.target.value)}
                    required
                  />
                  <input
                    className={styles.input}
                    placeholder="Justificativa (opcional)"
                    value={newJustificativa}
                    onChange={(e) => setNewJustificativa(e.target.value)}
                  />
                  <div>
                    <button type="submit" className={styles.primaryBtn}>
                      Adicionar demanda
                    </button>
                  </div>
                </form>
              </section>
            )}

            <section className={styles.filterBar} aria-label="Filtros de demandas">
              <div className={styles.filterField}>
                <label htmlFor="filter-urgency">Urgência</label>
                <select
                  id="filter-urgency"
                  className={styles.select}
                  value={urgencyFilter}
                  onChange={(e) => setUrgencyFilter(e.target.value)}
                >
                  <option value="Todas">Todas</option>
                  <option value="Alta">Alta</option>
                  <option value="Média">Média</option>
                  <option value="Baixa">Baixa</option>
                </select>
              </div>

              <div className={styles.filterField}>
                <label htmlFor="filter-category">Categoria</label>
                <select
                  id="filter-category"
                  className={styles.select}
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="Todas">Todas</option>
                  <option value="Estudo">Estudo</option>
                  <option value="Freela">Freela</option>
                  <option value="Equipe">Equipe</option>
                  <option value="Pessoal">Pessoal</option>
                </select>
              </div>

              <div className={styles.filterField}>
                <label htmlFor="filter-effort">Esforço</label>
                <select
                  id="filter-effort"
                  className={styles.select}
                  value={effortFilter}
                  onChange={(e) => setEffortFilter(e.target.value)}
                >
                  <option value="Todos">Todos</option>
                  <option value="P">P (até 1h)</option>
                  <option value="M">M (1h–4h)</option>
                  <option value="G">G (+4h)</option>
                </select>
              </div>

              <div className={styles.filterField}>
                <label htmlFor="filter-status">Status</label>
                <select
                  id="filter-status"
                  className={styles.select}
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="Todas">Todas</option>
                  <option value="Pendentes">Pendentes</option>
                  <option value="Concluídas">Concluídas</option>
                </select>
              </div>
            </section>

            <div className={styles.viewSwitcherRow}>
              <div
                className={styles.viewSwitcher}
                role="tablist"
                aria-label="Modo de visualização das demandas"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'list'}
                  className={`${styles.viewTab} ${
                    viewMode === 'list' ? styles.viewTabActive : ''
                  }`}
                  onClick={() => handleSelectViewMode('list')}
                >
                  <List size={15} />
                  <span>Lista</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'cartesian'}
                  className={`${styles.viewTab} ${
                    viewMode === 'cartesian' ? styles.viewTabActive : ''
                  }`}
                  onClick={() => handleSelectViewMode('cartesian')}
                >
                  <Grid2x2 size={15} />
                  <span className={styles.viewTabDesktop}>Plano Cartesiano</span>
                  <span className={styles.viewTabMobile}>Cartesiano</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'effort'}
                  className={`${styles.viewTab} ${
                    viewMode === 'effort' ? styles.viewTabActive : ''
                  }`}
                  onClick={() => handleSelectViewMode('effort')}
                >
                  <LayoutGrid size={15} />
                  <span className={styles.viewTabDesktop}>
                    Orçamento de Esforço
                  </span>
                  <span className={styles.viewTabMobile}>Esforço</span>
                </button>
              </div>
            </div>

            {filteredDemands.length === 0 ? (
              <p className={styles.emptyState}>
                Nenhuma demanda corresponde aos filtros selecionados.
              </p>
            ) : viewMode === 'cartesian' ? (
              <CartesianMatrixView
                demands={filteredDemands}
                onToggleDone={handleToggleDone}
                onMoveQuadrant={handleMoveQuadrant}
              />
            ) : viewMode === 'effort' ? (
              <EffortBudgetView
                demands={filteredDemands}
                onToggleDone={handleToggleDone}
              />
            ) : (
              <section className={styles.list}>
                {filteredDemands.map((demand) => (
                  <DemandCard
                    key={demand.id}
                    demand={demand}
                    onToggleDone={handleToggleDone}
                    onUpdate={handleUpdateDemand}
                    onDelete={handleDeleteDemand}
                  />
                ))}
              </section>
            )}
          </>
        )}
      </main>

      {triage && showShareModal && (
        <ShareQrModal
          triage={triage}
          onToggleShare={handleToggleShare}
          onClose={() => setShowShareModal(false)}
        />
      )}

      {triage && exportData && (
        <ExportModal
          triage={triage}
          markdown={exportData.markdown}
          filename={exportData.filename}
          onClose={() => setExportData(null)}
        />
      )}
    </>
  );
}
