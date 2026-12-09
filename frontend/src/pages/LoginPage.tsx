import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { GoogleSignInButton } from '../components/auth/GoogleSignInButton';
import { ThemeToggleButton } from '../components/layout/ThemeToggleButton';
import { useAuth } from '../hooks/useAuth';
import { isFirebaseGoogleAuthConfigured } from '../infrastructure/firebase';
import { ApiClientError } from '../services/api';
import styles from './AuthPage.module.css';

export function LoginPage() {
  const { login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login({ email, password });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível entrar. Verifique sua conexão.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setGoogleSubmitting(true);
    try {
      await loginWithGoogle();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível entrar com sua conta Google.'
      );
    } finally {
      setGoogleSubmitting(false);
    }
  };

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <div className={styles.cardTopRow}>
          <Link to="/" className={styles.brand}>
            <Sparkles size={18} />
            <span>DesenroscaIA</span>
          </Link>
          <ThemeToggleButton />
        </div>

        <h1 className={styles.title}>Entrar na conta</h1>
        <p className={styles.subtitle}>
          Acesse seu histórico de triagens e priorize suas demandas com IA.
        </p>

        {error && (
          <div className={styles.errorBox} role="alert">
            {error}
          </div>
        )}

        {isFirebaseGoogleAuthConfigured && (
          <>
            <GoogleSignInButton
              onClick={handleGoogleLogin}
              disabled={submitting}
              loading={googleSubmitting}
            />

            <div className={styles.divider}>
              <span>ou com e-mail e senha</span>
            </div>
          </>
        )}

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.field}>
            <label htmlFor="login-email">E-mail</label>
            <input
              id="login-email"
              type="email"
              className={styles.input}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@exemplo.com"
              required
              disabled={submitting || googleSubmitting}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="login-password">Senha</label>
            <input
              id="login-password"
              type="password"
              className={styles.input}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Sua senha"
              required
              disabled={submitting || googleSubmitting}
            />
          </div>

          <button
            type="submit"
            className={styles.submitBtn}
            disabled={submitting || googleSubmitting}
          >
            {submitting ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        <p className={styles.footer}>
          Ainda não tem conta? <Link to="/register">Criar conta gratuita</Link>
        </p>
      </section>
    </main>
  );
}
