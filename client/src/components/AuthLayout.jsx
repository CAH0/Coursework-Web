import { Link } from 'react-router-dom';

import CarIllustration from './CarIllustration';
import Logo from './Logo';

export default function AuthLayout({ children }) {
  return (
    <div className="auth-shell">
      <aside className="auth-aside">
        <div className="auth-aside__head">
          <Link to="/" className="auth-aside__brand" aria-label="Автопаспорт — на главную">
            <Logo variant="light" />
          </Link>
        </div>

        <div className="auth-aside__content">
          <span className="auth-aside__badge">
            <span className="auth-aside__dot" aria-hidden="true" />
            Личный реестр
          </span>
          <h1>
            Ваши автомобили.
            <br />
            Под надёжным замком.
          </h1>
          <p>Данные о машинах — в одном защищённом месте, доступном только вам.</p>
        </div>

        <div className="auth-aside__art" aria-hidden="true">
          <CarIllustration variant="default" />
        </div>

        <p className="auth-aside__foot">© 2026 Автопаспорт</p>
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
