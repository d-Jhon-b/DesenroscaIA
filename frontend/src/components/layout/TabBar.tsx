import { NavLink } from 'react-router-dom';
import { Clock, Home, PlusCircle, User } from 'lucide-react';
import styles from './TabBar.module.css';

export function TabBar() {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `${styles.tabItem} ${isActive ? styles.tabItemActive : ''}`;

  return (
    <nav className={styles.tabBar} aria-label="Navegação principal">
      <NavLink
        to="/dashboard"
        end
        className={linkClass}
        aria-label="Painel"
        title="Painel"
      >
        <Home size={22} />
      </NavLink>
      <NavLink
        to="/new"
        className={linkClass}
        aria-label="Nova triagem"
        title="Nova triagem"
      >
        <PlusCircle size={22} />
      </NavLink>
      <NavLink
        to="/history"
        className={linkClass}
        aria-label="Histórico"
        title="Histórico"
      >
        <Clock size={22} />
      </NavLink>
      <NavLink
        to="/profile"
        className={linkClass}
        aria-label="Perfil"
        title="Perfil"
      >
        <User size={22} />
      </NavLink>
    </nav>
  );
}
