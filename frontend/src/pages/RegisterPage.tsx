import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { GoogleSignInButton } from '../components/auth/GoogleSignInButton';
import { ThemeToggleButton } from '../components/layout/ThemeToggleButton';
import { useAuth } from '../hooks/useAuth';
import { isFirebaseGoogleAuthConfigured } from '../infrastructure/firebase';
import { ApiClientError } from '../services/api';
import styles from './AuthPage.module.css';

export function RegisterPage() {
  const { register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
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
      await register({ name, email, password });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível criar a conta. Tente novamente.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleRegister = async () => {
    setError(null);
    setGoogleSubmitting(true);
    try {
      await loginWithGoogle();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível criar conta com o Google.'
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

        <h1 className={styles.title}>Criar conta</h1>
        <p className={styles.subtitle}>
          Salve suas triagens, compartilhe via QR Code e consulte offline.
        </p>

        {error && (
          <div className={styles.errorBox} role="alert">
            {error}
          </div>
        )}

        {isFirebaseGoogleAuthConfigured && (
          <>
            <GoogleSignInButton
              onClick={handleGoogleRegister}
              disabled={submitting}
              loading={googleSubmitting}
              label="Criar conta com Google"
            />

            <div className={styles.divider}>
              <span>ou preencha com e-mail</span>
            </div>
          </>
        )}

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.field}>
            <label htmlFor="register-name">Nome</label>
            <input
              id="register-name"
              type="text"
              className={styles.input}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Seu nome"
              minLength={2}
              required
              disabled={submitting || googleSubmitting}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="register-email">E-mail</label>
            <input
              id="register-email"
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
            <label htmlFor="register-password">Senha</label>
            <input
              id="register-password"
              type="password"
              className={styles.input}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo de 6 caracteres"
              minLength={6}
              required
              disabled={submitting || googleSubmitting}
            />
          </div>

          <button
            type="submit"
            className={styles.submitBtn}
            disabled={submitting || googleSubmitting}
          >
            {submitting ? 'Criando conta...' : 'Criar conta'}
          </button>
        </form>

        <p className={styles.footer}>
          Já possui conta? <Link to="/login">Entrar</Link>
        </p>
      </section>
    </main>
  );
}
