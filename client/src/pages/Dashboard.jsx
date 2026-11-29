import { useCallback, useEffect, useState } from 'react';

import { carsApi } from '../api';
import { getApiMessage } from '../api/errors';
import CarIllustration from '../components/CarIllustration';
import { AlertIcon, CarIcon, RefreshIcon, ShieldIcon } from '../components/icons';
import Navbar from '../components/Navbar';
import { CAR_FIELDS, formatCarField, getCarTitle } from '../constants/cars';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { carNoun, formatDate, getInitials, roleLabel } from '../utils/format';

export default function Dashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [cars, setCars] = useState([]);
  const [status, setStatus] = useState('loading');

  const loadCars = useCallback(async () => {
    setStatus('loading');

    try {
      const data = await carsApi.list();
      setCars(data.cars);
      setStatus('ready');
    } catch (error) {
      setStatus('error');
      showToast(getApiMessage(error, 'Не удалось загрузить список автомобилей.'), {
        type: 'error'
      });
    }
  }, [showToast]);

  useEffect(() => {
    loadCars();
  }, [loadCars]);

  const isAdmin = user && user.role === 'admin';
  const count = status === 'ready' ? cars.length : null;

  return (
    <div className="app-shell">
      <Navbar />

      <main className="dashboard">
        <div className="dashboard__inner">
          <section className="page-intro">
            <div className="page-intro__text">
              <span className="page-intro__eyebrow">Личный кабинет</span>
              <h1>Добро пожаловать, {user ? user.username : ''}</h1>
              <p>Ваш реестр автомобилей готов к работе.</p>
            </div>

            <aside className="garage-pass" aria-label="Сводка гаража">
              <div className="garage-pass__top">
                <span className="garage-pass__label">Гараж</span>
                <span className="garage-pass__chip">Личный доступ</span>
              </div>

              <div className="garage-pass__body">
                <div className="garage-pass__count">
                  <strong>{count === null ? '—' : count}</strong>
                  <span>{count === null ? 'загрузка' : carNoun(count)}</span>
                </div>
                <div className="garage-pass__art" aria-hidden="true">
                  <CarIllustration variant="compact" />
                </div>
              </div>

              <div className="garage-pass__foot">
                <span>{user ? getInitials(user.username) : ''}</span>
                <span className="garage-pass__dot" aria-hidden="true" />
                <span>{user ? roleLabel(user.role) : ''}</span>
              </div>
            </aside>
          </section>

          <div className="dashboard-grid">
            <section className="panel garage-panel" aria-labelledby="garage-heading">
              <header className="panel__head">
                <div>
                  <h2 id="garage-heading">Мои автомобили</h2>
                  <p>Записи, привязанные к вашему аккаунту.</p>
                </div>
                <div className="panel__tools">
                  <span className="count-chip">{count === null ? '—' : count}</span>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={loadCars}
                    disabled={status === 'loading'}
                    aria-label="Обновить список"
                  >
                    <RefreshIcon />
                  </button>
                </div>
              </header>

              <div className="panel__body">
                {status === 'loading' && <GarageSkeleton />}

                {status === 'error' && (
                  <div className="state-card state-card--error">
                    <span className="state-card__icon" aria-hidden="true">
                      <AlertIcon />
                    </span>
                    <h3>Не удалось загрузить список</h3>
                    <p>Проверьте, что сервер запущен, и обновите страницу.</p>
                    <button type="button" className="btn btn--secondary" onClick={loadCars}>
                      Повторить
                    </button>
                  </div>
                )}

                {status === 'ready' && cars.length === 0 && (
                  <div className="state-card">
                    <div className="state-card__art" aria-hidden="true">
                      <CarIllustration variant="empty" />
                    </div>
                    <h3>Гараж пока пуст</h3>
                    <p>Здесь появятся ваши автомобили. Пока в реестре нет ни одной записи.</p>
                  </div>
                )}

                {status === 'ready' && cars.length > 0 && (
                  <div className="car-list">
                    {cars.map((car) => (
                      <article className="car-item" key={car.id}>
                        <div className="car-item__main">
                          <span className="car-item__icon" aria-hidden="true">
                            <CarIcon />
                          </span>
                          <div>
                            <h3>{getCarTitle(car)}</h3>
                            <p>Добавлен {formatDate(car.created_at)}</p>
                          </div>
                        </div>

                        <dl className="car-item__fields">
                          {CAR_FIELDS.map((field) => (
                            <div key={field.key}>
                              <dt>{field.label}</dt>
                              <dd>{formatCarField(car, field)}</dd>
                            </div>
                          ))}
                        </dl>

                        {isAdmin && car.owner_username && (
                          <span className="car-item__owner">Владелец: {car.owner_username}</span>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </section>

            <aside className="panel profile-panel" aria-labelledby="profile-heading">
              <div className="profile-head">
                <div className="profile-avatar" aria-hidden="true">
                  {user ? getInitials(user.username) : '?'}
                </div>
                <div>
                  <h2 id="profile-heading">{user ? user.username : ''}</h2>
                  <span className={`role-badge role-badge--${user ? user.role : 'user'}`}>
                    {user ? roleLabel(user.role) : ''}
                  </span>
                </div>
              </div>

              <dl className="profile-list">
                <div>
                  <dt>Email</dt>
                  <dd>{user ? user.email : ''}</dd>
                </div>
                <div>
                  <dt>Имя пользователя</dt>
                  <dd>{user ? user.username : ''}</dd>
                </div>
                <div>
                  <dt>В реестре с</dt>
                  <dd>{user ? formatDate(user.created_at) : ''}</dd>
                </div>
              </dl>

              {isAdmin && (
                <div className="admin-note">
                  <span className="admin-note__icon" aria-hidden="true">
                    <ShieldIcon />
                  </span>
                  <p>Доступ администратора: в списке видны автомобили всех пользователей.</p>
                </div>
              )}
            </aside>
          </div>
        </div>
      </main>

      <footer className="app-footer">
        <span>Автопаспорт</span>
        <span>Курсовая работа, 2026</span>
      </footer>
    </div>
  );
}

function GarageSkeleton() {
  return (
    <div className="skeleton-list" aria-hidden="true">
      {[0, 1, 2].map((item) => (
        <div className="skeleton-row" key={item}>
          <span className="skeleton skeleton--icon" />
          <span className="skeleton skeleton--title" />
          <span className="skeleton skeleton--meta" />
        </div>
      ))}
    </div>
  );
}
