import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Eye, Sparkles } from 'lucide-react';
import { ThemeToggleButton } from '../components/layout/ThemeToggleButton';
import { DemandCard } from '../components/triage/DemandCard';
import { ApiClientError } from '../services/api';
import { triageService } from '../services/triageService';
import type { PublicTriage } from '../types/models';
import styles from './PublicSharePage.module.css';

export function PublicSharePage() {
  const { shareToken } = useParams<{ shareToken: string }>();
  const [triage, setTriage] = useState<PublicTriage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!shareToken) return;
    triageService
      .getPublicByToken(shareToken)
      .then((res) => setTriage(res.triage))
      .catch((err) =>
        setError(
          err instanceof ApiClientError
            ? err.message
            : 'Este link compartilhado não foi encontrado ou foi revogado.'
        )
      )
      .finally(() => setLoading(false));
  }, [shareToken]);

  return (
    <main className={styles.container}>
      {!triage && (
        <div className={styles.fallbackTopRow}>
          <Link to="/" className={styles.brandLink}>
            <Sparkles size={16} />
            <span>DesenroscaIA</span>
          </Link>
          <ThemeToggleButton />
        </div>
      )}

      {loading && <p className={styles.subtitle}>Carregando triagem compartilhada...</p>}

      {error && (
        <div className={styles.errorBox} role="alert">
          {error}
        </div>
      )}

      {triage && (
        <>
          <header className={styles.banner}>
            <div className={styles.bannerTopRow}>
              <div className={styles.brandRow}>
                <Link to="/" className={styles.brandLink}>
                  <Sparkles size={16} />
                  <span>DesenroscaIA</span>
                </Link>
                <span className={styles.readOnlyBadge}>
                  <Eye size={14} />
                  <span>Visualização pública (somente leitura)</span>
                </span>
              </div>
              <ThemeToggleButton />
            </div>
            <h1 className={styles.title}>{triage.title}</h1>
            <p className={styles.subtitle}>
              Contexto: {triage.contextType} • {triage.demands.length} demandas priorizadas • Provedor: {triage.aiProvider}
            </p>
          </header>

          {triage.caveats && (
            <section className={styles.caveatsBox}>
              <strong>Ressalvas / Critérios de prioridade: </strong>
              <span>{triage.caveats}</span>
            </section>
          )}

          <section className={styles.list}>
            {triage.demands.map((demand) => (
              <DemandCard key={demand.id} demand={demand} readOnly />
            ))}
          </section>
        </>
      )}

      <footer className={styles.footer}>
        Quer organizar suas próprias demandas com IA?{' '}
        <Link to="/register">Crie sua conta gratuita no DesenroscaIA</Link>
      </footer>
    </main>
  );
}
