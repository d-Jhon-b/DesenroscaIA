import { NavLink } from 'react-router-dom';
import { Clock, Home, PlusCircle, User } from 'lucide-react';
import styles from './TabBar.module.css';

export function TabBar() {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `${styles.tabItem} ${isActive ? styles.tabItemActive : ''}`;

  return (
    <nav className={styles.tabBar} aria-label="Navegação principal">
      <NavLink to="/dashboard" end className={linkClass}>
        <Home size={20} />
        <span>Início</span>
      </NavLink>
      <NavLink to="/new" className={linkClass}>
        <PlusCircle size={20} />
        <span>Nova</span>
      </NavLink>
      <NavLink to="/history" className={linkClass}>
        <Clock size={20} />
        <span>Histórico</span>
      </NavLink>
      <NavLink to="/profile" className={linkClass}>
        <User size={20} />
        <span>Perfil</span>
      </NavLink>
    </nav>
  );
}
