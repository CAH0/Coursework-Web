import { Link } from 'react-router-dom';

import CarIllustration from './CarIllustration';
import Logo from './Logo';

export default function AuthLayout({ children }) {
  return (
    <div className="auth-shell">
      <aside className="auth-aside">
        <div className="auth-aside__head">
          <Link to="/" className="auth-aside__brand" aria-label="АвтоДеталь — на главную">
            <Logo variant="light" />
          </Link>
        </div>

        <div className="auth-aside__content">
          <span className="auth-aside__badge">
            <span className="auth-aside__dot" aria-hidden="true" />
            Магазин автозапчастей
          </span>
          <h1>
            Запчасти для вашего автомобиля.
            <br />
            В одном месте.
          </h1>
          <p>Поставщики, детали, поставки и история цен — под защитой вашего аккаунта.</p>
        </div>

        <div className="auth-aside__art" aria-hidden="true">
          <CarIllustration variant="default" />
        </div>

        <p className="auth-aside__foot">© 2026 АвтоДеталь</p>
      </aside>

      <main className="auth-main">
        <div className="auth-main__mobile-brand">
          <Logo />
        </div>
        <section className="auth-card">{children}</section>
      </main>
    </div>
  );
}
