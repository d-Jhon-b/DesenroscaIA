import { Link } from 'react-router-dom';
import { LogOut, Sparkles, WifiOff } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import styles from './AppHeader.module.css';

export function AppHeader() {
  const { user, logout } = useAuth();
  const isOnline = useOnlineStatus();

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link to="/" className={styles.brand}>
          <Sparkles size={20} className={styles.brandIcon} />
          <span>DesenroscaIA</span>
        </Link>

        {user && (
          <div className={styles.actions}>
            <span className={styles.userName}>{user.name}</span>
            <button
              type="button"
              onClick={logout}
              className={styles.logoutBtn}
              aria-label="Sair da conta"
            >
              <LogOut size={16} />
              <span>Sair</span>
            </button>
          </div>
        )}
      </div>

      {!isOnline && (
        <div className={styles.offlineBar} role="status">
          <WifiOff size={15} />
          <span>Você está offline — exibindo dados em cache somente para consulta.</span>
        </div>
      )}
    </header>
  );
}
