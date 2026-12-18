import { Link, NavLink, useNavigate } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { getInitials, roleLabel } from '../utils/format';
import { LogoutIcon } from './icons';
import Logo from './Logo';

const navLinkClass = ({ isActive }) =>
  `navbar__link${isActive ? ' navbar__link--active' : ''}`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    showToast('Вы вышли из аккаунта.', { type: 'info' });
    navigate('/login', { replace: true });
  }

  return (
    <header className="navbar">
      <div className="navbar__inner">
        <Link to="/" className="navbar__brand" aria-label="АвтоДеталь — на главную">
          <Logo />
        </Link>

        <nav className="navbar__nav" aria-label="Основная навигация">
          <NavLink to="/" end className={navLinkClass}>
            Каталог
          </NavLink>
          <NavLink to="/cart" className={navLinkClass}>
            Корзина
            {count > 0 && <span className="navbar__badge">{count}</span>}
          </NavLink>
          <NavLink to="/orders" className={navLinkClass}>
            Заказы
          </NavLink>
          <NavLink to="/providers" className={navLinkClass}>
            Поставщики
          </NavLink>
          <NavLink to="/deliveries" className={navLinkClass}>
            История поставок
          </NavLink>
          {user && user.role === 'admin' && (
            <NavLink to="/admin" className={navLinkClass}>
              Админ-панель
            </NavLink>
          )}
        </nav>

        <div className="navbar__user">
          <div className="navbar__avatar" aria-hidden="true">
            {getInitials(user ? user.username : '')}
          </div>
          <div className="navbar__meta">
            <span className="navbar__name">{user ? user.username : ''}</span>
            <span className="navbar__role">{user ? roleLabel(user.role) : ''}</span>
          </div>
          <button
            type="button"
            className="logout-btn"
            onClick={handleLogout}
            aria-label="Выйти"
          >
            <LogoutIcon />
            <span>Выйти</span>
          </button>
        </div>
      </div>
    </header>
  );
}
