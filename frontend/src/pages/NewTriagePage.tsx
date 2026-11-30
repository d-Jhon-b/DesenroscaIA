import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FilePlus2, Loader2, Sparkles } from 'lucide-react';
import { AppHeader } from '../components/layout/AppHeader';
import { ApiClientError } from '../services/api';
import { triageService } from '../services/triageService';
import type { AiTriageMode, TriageContextOption } from '../types/models';
import styles from './DashboardPage.module.css';

const CONTEXT_OPTIONS: Array<{ value: TriageContextOption; label: string }> = [
  { value: 'AUTO', label: 'Automático (IA infere)' },
  { value: 'TRABALHO', label: 'Trabalho' },
  { value: 'DIA A DIA', label: 'Dia a Dia' },
  { value: 'SERVIÇO', label: 'Serviço' },
  { value: 'EVENTO', label: 'Evento' },
  { value: 'OUTROS', label: 'Outros' },
];

const EXAMPLE_INPUT =
  'Cliente pediu ajuste no botão de checkout que tá quebrando no mobile antes da apresentação de amanhã 10h. Também preciso revisar os slides do seminário de sexta e responder o João sobre a divisão das tarefas do grupo. Ah, e lembrar de organizar minhas pastas do semestre quando sobrar tempo.';

export function NewTriagePage() {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [rawInput, setRawInput] = useState('');
  const [caveats, setCaveats] = useState('');
  const [contextType, setContextType] = useState<TriageContextOption>('AUTO');
  const [mode, setMode] = useState<AiTriageMode>('auto');
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleLoadExample = () => {
    setTitle('Demandas da semana');
    setRawInput(EXAMPLE_INPUT);
    setCaveats('Priorizar entregas com impacto direto no cliente e itens rápidos até 1h.');
    setFormError(null);
  };

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setCreating(true);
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
      setFormError(
        err instanceof ApiClientError
          ? err.message
          : 'Erro ao processar a triagem. Tente novamente ou ative o Modo Demo.'
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <>
      <AppHeader />
      <main className={styles.container}>
        <section className={styles.sectionCard}>
          <h1 className={styles.sectionTitle}>
            <Sparkles size={22} />
            Nova Triagem com IA
          </h1>
          <p className={styles.sectionSubtitle}>
            Cole mensagens soltas, receitas, pedidos ou ideias. A IA organiza por
            urgência, prazos, esforço, próximo passo e detalhes adaptativos.
          </p>

          <form onSubmit={handleCreate} className={styles.form}>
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
                  Carregar exemplo
                </button>

                <label className={styles.modeToggle}>
                  <input
                    type="checkbox"
                    checked={mode === 'demo'}
                    onChange={(e) => setMode(e.target.checked ? 'demo' : 'auto')}
                    disabled={creating}
                  />
                  <span>Usar Modo Demo (offline/mock)</span>
                </label>
              </div>

              <button
                type="submit"
                className={styles.primaryBtn}
                disabled={creating || rawInput.trim().length < 10}
              >
                {creating ? (
                  <>
                    <Loader2 size={16} />
                    Triando demandas...
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    Desenroscar com IA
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
