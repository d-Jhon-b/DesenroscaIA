import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, FilePlus2, Loader2, ShieldAlert, Sparkles } from 'lucide-react';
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
  { value: 'SERVIÇO', label: 'Serviço' },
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
  const [cooldownSeconds, setCooldownSeconds] = useState<number>(() =>
    computeRemainingCooldownSeconds(Date.now()).cooldownSeconds
  );
  const [remainingQuota, setRemainingQuota] = useState<number>(() =>
    computeRemainingCooldownSeconds(Date.now()).remainingQuota
  );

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
            <div>
              <h1 className={styles.sectionTitle}>
                <Sparkles size={22} />
                Nova Triagem com IA
              </h1>
              <p className={styles.sectionSubtitle}>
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
              <label htmlFor="triage-title">Título da triagem (opcional)</label>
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
              <label>Tipo / Contexto da anotação</label>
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
              <span className={styles.fieldHint}>
                Trabalho e Dia a Dia geram cards diretos; Evento e Serviço preservam
                instruções completas nos detalhes do card.
              </span>
            </div>

            <div className={styles.field}>
              <label htmlFor="triage-raw">
                Texto livre (demandas, sugestões, ideias ou opções)
              </label>
              <textarea
                id="triage-raw"
                className={styles.textarea}
                value={rawInput}
                onChange={(e) => setRawInput(e.target.value)}
                placeholder="Cole aqui demandas, mensagens soltas, receitas, prazos..."
                minLength={10}
                maxLength={15000}
                required
                disabled={creating}
              />
              <span className={styles.charCount}>
                {rawInput.length} / 15000 caracteres
              </span>
            </div>

            <div className={styles.field}>
              <label htmlFor="triage-caveats">
                Ressalvas e direcionamento adicional (opcional)
              </label>
              <textarea
                id="triage-caveats"
                className={`${styles.input} ${styles.caveatsTextarea}`}
                value={caveats}
                onChange={(e) => setCaveats(e.target.value)}
                placeholder="Ex.: Temos pessoas intolerantes a lactose; priorizar opções com chocolate; foco em menor custo..."
                maxLength={2000}
                disabled={creating}
              />
              <span className={styles.fieldHint}>
                Com ressalvas, a IA prioriza pelo que melhor atende seus critérios. Sem
                ressalvas, prioriza por prazos ou semelhança/sinergia ({caveats.length} /
                2000).
              </span>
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
    </>
  );
}
