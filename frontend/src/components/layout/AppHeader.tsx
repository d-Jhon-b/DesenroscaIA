import { Link, NavLink } from 'react-router-dom';
import {
  Clock,
  Home,
  LogOut,
  PlusCircle,
  Sparkles,
  User,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { TabBar } from './TabBar';
import { ThemeToggleButton } from './ThemeToggleButton';
import styles from './AppHeader.module.css';

export function AppHeader() {
  const { user, logout } = useAuth();
  const isOnline = useOnlineStatus();

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`;

  return (
    <>
      <header className={styles.header}>
        <div className={styles.inner}>
          <Link to="/" className={styles.brand}>
            <Sparkles size={20} className={styles.brandIcon} />
            <span>DesenroscaIA</span>
          </Link>

          {user && (
            <>
              <nav className={styles.desktopNav} aria-label="Navegação desktop">
                <NavLink to="/dashboard" end className={navClass}>
                  <Home size={16} />
                  <span>Início</span>
                </NavLink>
                <NavLink to="/new" className={navClass}>
                  <PlusCircle size={16} />
                  <span>Nova Triagem</span>
                </NavLink>
                <NavLink to="/history" className={navClass}>
                  <Clock size={16} />
                  <span>Histórico</span>
                </NavLink>
                <NavLink to="/profile" className={navClass}>
                  <User size={16} />
                  <span>Perfil</span>
                </NavLink>
              </nav>

              <div className={styles.rightCluster}>
                <ThemeToggleButton />
                <div className={styles.actions}>
                  <span className={styles.userName}>{user.name}</span>
                  <button
                    type="button"
                    onClick={logout}
                    className={styles.logoutBtn}
                    aria-label="Sair da conta"
                  >
                    <LogOut size={15} />
                    <span>Sair</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {!isOnline && (
          <div className={styles.offlineBar} role="status">
            <WifiOff size={15} />
            <span>Você está offline — exibindo dados em cache para consulta.</span>
          </div>
        )}
      </header>
      {user && <TabBar />}
    </>
  );
}
