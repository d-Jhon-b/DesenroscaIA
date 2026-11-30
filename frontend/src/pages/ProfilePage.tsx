import { Download, LogOut, Smartphone, User, Wifi, WifiOff } from 'lucide-react';
import { AppHeader } from '../components/layout/AppHeader';
import { useAuth } from '../hooks/useAuth';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePwaInstall } from '../hooks/usePwaInstall';
import styles from './ProfilePage.module.css';

export function ProfilePage() {
  const { user, logout } = useAuth();
  const isOnline = useOnlineStatus();
  const { canInstall, isInstalled, install } = usePwaInstall();

  return (
    <>
      <AppHeader />
      <main className={styles.container}>
        <section className={styles.card}>
          <h1 className={styles.title}>
            <User size={20} />
            Minha Conta
          </h1>

          <div>
            <div className={styles.row}>
              <span className={styles.label}>Nome</span>
              <span className={styles.value}>{user?.name}</span>
            </div>
            <div className={styles.row}>
              <span className={styles.label}>E-mail</span>
              <span className={styles.value}>{user?.email}</span>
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
