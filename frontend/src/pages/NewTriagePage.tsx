import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  FilePlus2,
  HelpCircle,
  Loader2,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { AppHeader } from '../components/layout/AppHeader';
import { TriageLoadingModal } from '../components/triage/TriageLoadingModal';
import { ApiClientError } from '../services/api';
import { triageService } from '../services/triageService';
import type {
  AiQuotaStatus,
  AiTriageMode,
  TriageContextOption,
} from '../types/models';
import styles from './DashboardPage.module.css';

const CONTEXT_OPTIONS: Array<{ value: TriageContextOption; label: string }> = [
  { value: 'AUTO', label: 'Automático' },
  { value: 'TRABALHO', label: 'Trabalho' },
  { value: 'DIA A DIA', label: 'Dia a Dia' },
  { value: 'EVENTO', label: 'Evento' },
  { value: 'OUTROS', label: 'Outros' },
];

const PROVIDER_OPTIONS: Array<{ value: AiTriageMode; label: string }> = [
  { value: 'auto', label: 'Automático (3 frentes)' },
  { value: 'gemini-fast', label: 'Hydrogen (rápido)' },
  { value: 'gemini', label: 'Flash (3.8)' },
  { value: 'groq', label: 'Groq' },
  { value: 'demo', label: 'Demo (ilimitado)' },
];

const EXAMPLE_INPUT =
  'Cliente pediu ajuste no botão de checkout que tá quebrando no mobile antes da apresentação de amanhã 10h. Também preciso revisar os slides do seminário de sexta e responder o João sobre a divisão das tarefas do grupo. Ah, e lembrar de organizar minhas pastas do semestre quando sobrar tempo.';

const RATE_LIMIT_STORAGE_KEY = 'desenroscaia:triage_rate_limit:v1';
const COOLDOWN_MS = 12_000;
const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 3;

function getRecentTimestamps(now: number): number[] {
  try {
    const raw = localStorage.getItem(RATE_LIMIT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is number => typeof item === 'number')
      .filter((ts) => now - ts < WINDOW_MS);
  } catch {
    return [];
  }
}

function recordRequestTimestamp(now: number): number[] {
  const recent = getRecentTimestamps(now);
  const updated = [...recent, now];
  try {
    localStorage.setItem(RATE_LIMIT_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    return updated;
  }
  return updated;
}

function computeRemainingCooldownSeconds(now: number): {
  cooldownSeconds: number;
  remainingQuota: number;
} {
  const recent = getRecentTimestamps(now);
  const remainingQuota = Math.max(0, MAX_REQUESTS_PER_WINDOW - recent.length);

  let waitMs = 0;

  if (recent.length > 0) {
    const lastTs = recent[recent.length - 1];
    const sinceLast = now - lastTs;
    if (sinceLast < COOLDOWN_MS) {
      waitMs = Math.max(waitMs, COOLDOWN_MS - sinceLast);
    }
  }

  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldestInWindow = recent[recent.length - MAX_REQUESTS_PER_WINDOW];
    const windowWait = WINDOW_MS - (now - oldestInWindow);
    if (windowWait > 0) {
      waitMs = Math.max(waitMs, windowWait);
    }
  }

  return {
    cooldownSeconds: Math.ceil(waitMs / 1000),
    remainingQuota,
  };
}

export function NewTriagePage() {
  const navigate = useNavigate();
  const isSubmittingRef = useRef(false);

  const [title, setTitle] = useState('');
  const [rawInput, setRawInput] = useState('');
  const [caveats, setCaveats] = useState('');
  const [contextType, setContextType] = useState<TriageContextOption>('AUTO');
  const [mode, setMode] = useState<AiTriageMode>('auto');
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [dailyQuota, setDailyQuota] = useState<AiQuotaStatus | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [showMobileOptions, setShowMobileOptions] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState<number>(() =>
    computeRemainingCooldownSeconds(Date.now()).cooldownSeconds
  );
  const [remainingQuota, setRemainingQuota] = useState<number>(() =>
    computeRemainingCooldownSeconds(Date.now()).remainingQuota
  );

  useEffect(() => {
    if (!helpOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setHelpOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [helpOpen]);

  useEffect(() => {
    triageService
      .getAiQuota()
      .then((quota) => {
        setDailyQuota(quota);
        if (quota.remainingToday <= 0) {
          setMode('demo');
        }
      })
      .catch(() => {
        // Fallback silently when offline
      });
  }, []);

  useEffect(() => {
    const syncRateLimit = () => {
      const status = computeRemainingCooldownSeconds(Date.now());
      setCooldownSeconds(status.cooldownSeconds);
      setRemainingQuota(status.remainingQuota);
    };

    syncRateLimit();
    const timer = window.setInterval(syncRateLimit, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleLoadExample = () => {
    if (creating) return;
    setTitle('Demandas da semana');
    setRawInput(EXAMPLE_INPUT);
    setCaveats('Priorizar entregas com impacto direto no cliente e itens rápidos até 1h.');
    setShowMobileOptions(true);
    setFormError(null);
  };

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();

    if (isSubmittingRef.current || creating) {
      return;
    }

    const now = Date.now();
    const currentStatus = computeRemainingCooldownSeconds(now);
    if (currentStatus.cooldownSeconds > 0) {
      setCooldownSeconds(currentStatus.cooldownSeconds);
      setRemainingQuota(currentStatus.remainingQuota);
      setFormError(
        `Limite de proteção ativo: aguarde ${currentStatus.cooldownSeconds}s antes de enviar uma nova triagem.`
      );
      return;
    }

    isSubmittingRef.current = true;
    setFormError(null);
    setCreating(true);

    recordRequestTimestamp(now);
    const updatedStatus = computeRemainingCooldownSeconds(Date.now());
    setCooldownSeconds(updatedStatus.cooldownSeconds);
    setRemainingQuota(updatedStatus.remainingQuota);

    try {
      const created = await triageService.create({
        title: title.trim() || undefined,
        rawInput,
        caveats: caveats.trim() || undefined,
        contextType,
        mode,
      });
      navigate(`/triages/${created.id}`);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 429) {
        if (err.code === 'DAILY_AI_QUOTA_EXCEEDED') {
          setDailyQuota((prev) =>
            prev
              ? { ...prev, usedToday: prev.dailyLimit, remainingToday: 0 }
              : {
                  usedToday: 3,
                  dailyLimit: 3,
                  remainingToday: 0,
                  resetsAt: new Date().toISOString(),
                }
          );
          setMode('demo');
        } else {
          setCooldownSeconds(20);
        }
      }
      setFormError(
        err instanceof ApiClientError
          ? err.message
          : 'Erro ao processar a triagem. Tente novamente ou ative o Modo Demo.'
      );
    } finally {
      isSubmittingRef.current = false;
      setCreating(false);
    }
  };

  const selectedContextLabel =
    CONTEXT_OPTIONS.find((item) => item.value === contextType)?.label ??
    'Automático';

  const isDailyLimitReached =
    dailyQuota !== null && dailyQuota.remainingToday <= 0;

  const isSubmitDisabled =
    creating ||
    cooldownSeconds > 0 ||
    rawInput.trim().length < 10 ||
    (isDailyLimitReached && mode !== 'demo');

  return (
    <>
      <AppHeader />
      <TriageLoadingModal open={creating} contextLabel={selectedContextLabel} />
      <main className={styles.container}>
        <section className={styles.sectionCard}>
          <div className={styles.headerRow}>
            <div className={styles.headerCopy}>
              <div className={styles.titleRowMobile}>
                <h1 className={styles.sectionTitle}>
                  <Sparkles size={22} />
                  <span>Nova Triagem</span>
                  <span className={styles.desktopOnlyText}> com IA</span>
                </h1>
                <button
                  type="button"
                  className={styles.mobileHelpBtn}
                  onClick={() => setHelpOpen(true)}
                  aria-label="Como funciona a nova triagem"
                  title="Ajuda"
                >
                  <HelpCircle size={18} />
                </button>
              </div>
              <p className={`${styles.sectionSubtitle} ${styles.desktopOnlyBlock}`}>
                Cole mensagens soltas, receitas, pedidos ou ideias. A IA organiza por
                urgência, prazos, esforço, próximo passo e detalhes adaptativos.
              </p>
            </div>
            <div
              className={`${styles.rateLimitBadge} ${
                cooldownSeconds > 0 || isDailyLimitReached
                  ? styles.rateLimitBadgeCooldown
                  : ''
              }`}
              title="Política diária de uso de IA real (3 usos/dia; Modo Demo ilimitado)"
            >
              {cooldownSeconds > 0 ? (
                <>
                  <Clock size={14} />
                  <span>Cooldown: {cooldownSeconds}s</span>
                </>
              ) : dailyQuota ? (
                <>
                  <ShieldAlert size={14} />
                  <span>
                    IA hoje: {dailyQuota.usedToday}/{dailyQuota.dailyLimit}
                    {isDailyLimitReached ? ' (Demo livre)' : ''}
                  </span>
                </>
              ) : (
                <>
                  <ShieldAlert size={14} />
                  <span>
                    Envios disponíveis: {remainingQuota}/{MAX_REQUESTS_PER_WINDOW} por min
                  </span>
                </>
              )}
            </div>
          </div>

          <form onSubmit={handleCreate} className={styles.form}>
            {isDailyLimitReached && (
              <div className={styles.errorBox} role="status">
                Você utilizou seus {dailyQuota.dailyLimit} usos diários de IA real hoje.
                Alteramos automaticamente para o <strong>Modo Demo (ilimitado)</strong>{' '}
                para você continuar testando livremente até amanhã.
              </div>
            )}

            {formError && (
              <div className={styles.errorBox} role="alert">
                {formError}
              </div>
            )}

            <div className={styles.field}>
              <label>
                <span className={styles.desktopOnlyText}>
                  Tipo / Contexto da anotação
                </span>
                <span className={styles.mobileOnlyText}>Contexto</span>
              </label>
              <div
                className={styles.contextChips}
                role="radiogroup"
                aria-label="Tipo de anotação"
              >
                {CONTEXT_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={contextType === option.value}
                    className={`${styles.contextChip} ${
                      contextType === option.value ? styles.contextChipActive : ''
                    }`}
                    onClick={() => setContextType(option.value)}
                    disabled={creating}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <span className={`${styles.fieldHint} ${styles.desktopOnlyBlock}`}>
                Trabalho e Dia a Dia geram cards diretos; Evento preserva instruções e
                receitas completas nos detalhes do card.
              </span>
            </div>

            <div className={styles.field}>
              <label htmlFor="triage-raw">
                <span className={styles.desktopOnlyText}>
                  Texto livre (demandas, sugestões, ideias ou opções)
                </span>
                <span className={styles.mobileOnlyText}>
                  O que precisa organizar?
                </span>
              </label>
              <textarea
                id="triage-raw"
                className={styles.textarea}
                value={rawInput}
                onChange={(e) => setRawInput(e.target.value)}
                placeholder="Cole mensagens soltas, demandas, prazos ou ideias..."
                minLength={10}
                maxLength={15000}
                required
                disabled={creating}
              />
              <span className={styles.charCount}>
                {rawInput.length} / 15000 caracteres
              </span>
            </div>

            <button
              type="button"
              className={styles.mobileOptionalToggle}
              onClick={() => setShowMobileOptions((prev) => !prev)}
              aria-expanded={showMobileOptions}
            >
              <span>
                {showMobileOptions
                  ? 'Ocultar título e ressalvas'
                  : '+ Título e ressalvas (opcional)'}
              </span>
              {(title.trim() || caveats.trim()) && !showMobileOptions && (
                <span className={styles.optionalFilledDot} aria-hidden="true" />
              )}
              {showMobileOptions ? (
                <ChevronUp size={16} />
              ) : (
                <ChevronDown size={16} />
              )}
            </button>

            <div
              className={`${styles.optionalFields} ${
                showMobileOptions ? styles.optionalFieldsOpen : ''
              }`}
            >
              <div className={styles.field}>
                <label htmlFor="triage-title">
                  <span className={styles.desktopOnlyText}>
                    Título da triagem (opcional)
                  </span>
                  <span className={styles.mobileOnlyText}>Título (opcional)</span>
                </label>
                <input
                  id="triage-title"
                  className={styles.input}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex.: Sprint da semana, Cardápio da festa..."
                  maxLength={160}
                  disabled={creating}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="triage-caveats">
                  <span className={styles.desktopOnlyText}>
                    Ressalvas e direcionamento adicional (opcional)
                  </span>
                  <span className={styles.mobileOnlyText}>
                    Ressalvas (opcional)
                  </span>
                </label>
                <textarea
                  id="triage-caveats"
                  className={`${styles.input} ${styles.caveatsTextarea}`}
                  value={caveats}
                  onChange={(e) => setCaveats(e.target.value)}
                  placeholder="Ex.: Priorizar entregas rápidas, menor custo ou preferência..."
                  maxLength={2000}
                  disabled={creating}
                />
                <span className={`${styles.fieldHint} ${styles.desktopOnlyBlock}`}>
                  Com ressalvas, a IA prioriza pelo que melhor atende seus critérios. Sem
                  ressalvas, prioriza por prazos ou semelhança/sinergia ({caveats.length} /
                  2000).
                </span>
              </div>
            </div>

            <div className={styles.toolbar}>
              <div className={styles.toolbarLeft}>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={handleLoadExample}
                  disabled={creating}
                >
                  <FilePlus2 size={16} />
                  Exemplo
                </button>

                <label className={styles.providerSelectGroup}>
                  <span>IA:</span>
                  <select
                    aria-label="Selecionar provedor de IA"
                    className={styles.providerSelect}
                    value={mode}
                    onChange={(e) => setMode(e.target.value as AiTriageMode)}
                    disabled={creating}
                  >
                    {PROVIDER_OPTIONS.map((option) => (
                      <option
                        key={option.value}
                        value={option.value}
                        disabled={isDailyLimitReached && option.value !== 'demo'}
                      >
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <button
                type="submit"
                className={styles.primaryBtn}
                disabled={isSubmitDisabled}
              >
                {creating ? (
                  <>
                    <Loader2 size={16} />
                    Triando...
                  </>
                ) : cooldownSeconds > 0 ? (
                  <>
                    <Clock size={16} />
                    {cooldownSeconds}s
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    Desenroscar
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      </main>

      {helpOpen && (
        <div
          className={styles.helpBackdrop}
          role="dialog"
          aria-modal="true"
          aria-labelledby="triage-help-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setHelpOpen(false);
            }
          }}
        >
          <div className={styles.helpModal}>
            <div className={styles.helpModalHeader}>
              <h2 id="triage-help-title" className={styles.helpModalTitle}>
                <HelpCircle size={18} />
                <span>Como funciona</span>
              </h2>
              <button
                type="button"
                className={styles.helpCloseBtn}
                onClick={() => setHelpOpen(false)}
                aria-label="Fechar ajuda"
              >
                <X size={18} />
              </button>
            </div>

            <div className={styles.helpItem}>
              <strong>1. Contexto</strong>
              <p>
                <strong>Trabalho</strong> e <strong>Dia a Dia</strong> geram cards diretos;{' '}
                <strong>Evento</strong> preserva receitas e instruções completas nos
                detalhes.
              </p>
            </div>

            <div className={styles.helpItem}>
              <strong>2. Ressalvas (opcional)</strong>
              <p>
                Defina seus critérios (ex.: foco em prazo, menor custo ou preferência).
                Sem ressalvas, a IA prioriza por prazos e urgência.
              </p>
            </div>

            <div className={styles.helpItem}>
              <strong>3. Limite diário de IA</strong>
              <p>
                Você tem até <strong>3 triagens/dia</strong> com IA real (Hydrogen →
                Flash → Groq). O <strong>Modo Demo</strong> é ilimitado.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
