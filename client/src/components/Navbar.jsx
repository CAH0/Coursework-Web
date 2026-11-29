import { Link, useNavigate } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getInitials, roleLabel } from '../utils/format';
import { LogoutIcon } from './icons';
import Logo from './Logo';

export default function Navbar() {
  const { user, logout } = useAuth();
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
        <Link to="/" className="navbar__brand" aria-label="Автопаспорт — на главную">
          <Logo />
        </Link>

        <span className="navbar__section">Гараж</span>

        <div className="navbar__user">
          <div className="navbar__avatar" aria-hidden="true">
            {getInitials(user ? user.username : '')}
          </div>
          <div className="navbar__meta">
            <span className="navbar__name">{user ? user.username : ''}</span>
            <span className="navbar__role">{user ? roleLabel(user.role) : ''}</span>
          </div>
          <button type="button" className="logout-btn" onClick={handleLogout}>
            <LogoutIcon />
            <span>Выйти</span>
          </button>
        </div>
      </div>
    </header>
  );
}
