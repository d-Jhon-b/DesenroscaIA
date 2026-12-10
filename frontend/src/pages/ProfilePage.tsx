import { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Download,
  LogOut,
  Mail,
  Moon,
  ShieldCheck,
  Smartphone,
  Sun,
  User,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { AppHeader } from '../components/layout/AppHeader';
import { useAuth } from '../hooks/useAuth';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { useTheme } from '../hooks/useTheme';
import { ApiClientError } from '../services/api';
import { triageService } from '../services/triageService';
import styles from './ProfilePage.module.css';

function formatAuthProvider(provider?: string): string {
  if (provider === 'google') return 'Conta Google (Firebase)';
  if (provider === 'hybrid') return 'Google + E-mail e Senha';
  return 'E-mail e Senha';
}

export function ProfilePage() {
  const { user, logout, updatePreferences } = useAuth();
  const { theme, setTheme } = useTheme();
  const isOnline = useOnlineStatus();
  const { canInstall, isInstalled, install } = usePwaInstall();

  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefFeedback, setPrefFeedback] = useState<string | null>(null);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailFeedback, setEmailFeedback] = useState<string | null>(null);

  const handleSendDeadlineSummary = async () => {
    if (sendingEmail || !isOnline) return;
    setSendingEmail(true);
    setEmailFeedback(null);
    try {
      const result = await triageService.sendDeadlineSummary();
      setEmailFeedback(result.message);
    } catch (err) {
      setEmailFeedback(
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível disparar o resumo por e-mail agora.'
      );
    } finally {
      setSendingEmail(false);
    }
  };

  const handleToggleEmailNotifications = async () => {
    if (!user || savingPrefs) return;
    setSavingPrefs(true);
    setPrefFeedback(null);
    try {
      const nextValue = !user.emailNotificationsEnabled;
      await updatePreferences({ emailNotificationsEnabled: nextValue });
      setPrefFeedback(
        nextValue
          ? 'Preferência salva: alertas por e-mail ativados.'
          : 'Preferência salva: alertas por e-mail desativados.'
      );
    } catch {
      setPrefFeedback('Não foi possível salvar sua preferência agora.');
    } finally {
      setSavingPrefs(false);
    }
  };

  return (
    <>
      <AppHeader />
      <main className={styles.container}>
        <section className={styles.card}>
          <div className={styles.profileHeader}>
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={`Foto de ${user.name}`}
                className={styles.avatar}
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className={styles.avatarFallback} aria-hidden="true">
                <User size={24} />
              </div>
            )}
            <div>
              <h1 className={styles.title}>{user?.name ?? 'Minha Conta'}</h1>
              <div className={styles.badgesRow}>
                <span className={styles.badge}>
                  <ShieldCheck size={13} />
                  {formatAuthProvider(user?.authProvider)}
                </span>
                {user?.emailVerified && (
                  <span className={`${styles.badge} ${styles.badgeVerified}`}>
                    <CheckCircle2 size={13} />
                    E-mail verificado
                  </span>
                )}
              </div>
            </div>
          </div>

          <div>
            <div className={styles.row}>
              <span className={styles.label}>E-mail</span>
              <span className={styles.value}>{user?.email}</span>
            </div>
            <div className={styles.row}>
              <span className={styles.label}>Método de login</span>
              <span className={styles.value}>
                {formatAuthProvider(user?.authProvider)}
              </span>
            </div>
            <div className={styles.row}>
              <span className={styles.label}>Conexão</span>
              <span
                className={`${styles.value} ${
                  isOnline ? styles.statusOnline : styles.statusOffline
                }`}
              >
                {isOnline ? <Wifi size={14} /> : <WifiOff size={14} />}{' '}
                {isOnline ? 'Online' : 'Offline (cache ativo)'}
              </span>
            </div>
          </div>
        </section>

        <section className={styles.card}>
          <h2 className={styles.title}>
            {theme === 'dark' ? <Moon size={20} /> : <Sun size={20} />}
            Aparência
          </h2>

          <div className={styles.themeButtons} role="radiogroup" aria-label="Tema da interface">
            <button
              type="button"
              role="radio"
              aria-checked={theme === 'light'}
              className={`${styles.themeBtn} ${
                theme === 'light' ? styles.themeBtnActive : ''
              }`}
              onClick={() => setTheme('light')}
            >
              <Sun size={16} />
              <span>Modo Claro</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={theme === 'dark'}
              className={`${styles.themeBtn} ${
                theme === 'dark' ? styles.themeBtnActive : ''
              }`}
              onClick={() => setTheme('dark')}
            >
              <Moon size={16} />
              <span>Modo Escuro</span>
            </button>
          </div>
        </section>

        <section className={styles.card}>
          <h2 className={styles.title}>
            <Bell size={20} />
            Notificações por E-mail
          </h2>

          <div className={styles.prefRow}>
            <div>
              <div className={styles.value}>Alertas de prazo e resumo por e-mail (Brevo)</div>
              <p className={styles.prefHint}>
                Quando ativo, você recebe automaticamente o resumo de novas triagens e
                lembretes de prazos vencidos ou próximos (48h) direto no seu e-mail.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(user?.emailNotificationsEnabled)}
              className={`${styles.switchBtn} ${
                user?.emailNotificationsEnabled ? styles.switchBtnActive : ''
              }`}
              onClick={handleToggleEmailNotifications}
              disabled={savingPrefs || !isOnline}
            >
              <span className={styles.switchThumb} />
            </button>
          </div>

          {prefFeedback && <p className={styles.prefFeedback}>{prefFeedback}</p>}

          <div className={styles.emailActionRow}>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={handleSendDeadlineSummary}
              disabled={sendingEmail || !isOnline}
            >
              <Mail size={16} />
              <span>
                {sendingEmail
                  ? 'Enviando resumo...'
                  : 'Enviar resumo de prazos agora'}
              </span>
            </button>
          </div>

          {emailFeedback && <p className={styles.prefFeedback}>{emailFeedback}</p>}
        </section>

        <section className={styles.card}>
          <h2 className={styles.title}>
            <Smartphone size={20} />
            Aplicativo PWA
          </h2>

          {isInstalled ? (
            <p className={styles.label}>
              O DesenroscaIA já está instalado como aplicativo neste dispositivo.
            </p>
          ) : canInstall ? (
            <button type="button" className={styles.primaryBtn} onClick={install}>
              <Download size={16} />
              Instalar DesenroscaIA no dispositivo
            </button>
          ) : (
            <p className={styles.label}>
              Para instalar no celular, abra o menu do navegador e toque em &quot;Adicionar à
              tela inicial&quot;.
            </p>
          )}
        </section>

        <button type="button" className={styles.dangerBtn} onClick={logout}>
          <LogOut size={16} />
          Sair da conta
        </button>
      </main>
    </>
  );
}
