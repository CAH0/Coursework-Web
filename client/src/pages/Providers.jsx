import { useCallback, useEffect, useState } from 'react';

import { getApiMessage } from '../api/errors';
import { getProviders } from '../api/shop';
import { AlertIcon, BoxIcon, RefreshIcon } from '../components/icons';
import Navbar from '../components/Navbar';
import { useToast } from '../context/ToastContext';

export default function Providers() {
  const { showToast } = useToast();
  const [providers, setProviders] = useState([]);
  const [status, setStatus] = useState('loading');

  const loadProviders = useCallback(async () => {
    setStatus('loading');

    try {
      const data = await getProviders();
      setProviders(data);
      setStatus('ready');
    } catch (error) {
      setStatus('error');
      showToast(getApiMessage(error, 'Не удалось загрузить поставщиков.'), {
        type: 'error'
      });
    }
  }, [showToast]);

  useEffect(() => {
    loadProviders();
  }, [loadProviders]);

  return (
    <div className="app-shell">
      <Navbar />

      <main className="dashboard">
        <div className="dashboard__inner">
          <header className="page-header">
            <div>
              <span className="page-header__eyebrow">Справочник</span>
              <h1>Поставщики</h1>
              <p>Компании и контакты, от которых поступают запчасти.</p>
            </div>
            <div className="page-header__tools">
              <span className="count-chip">{status === 'ready' ? providers.length : '—'}</span>
              <button
                type="button"
                className="icon-btn"
                onClick={loadProviders}
                disabled={status === 'loading'}
                aria-label="Обновить поставщиков"
              >
                <RefreshIcon />
              </button>
            </div>
          </header>

          {status === 'loading' && <TableSkeleton rows={3} />}

          {status === 'error' && (
            <div className="state-card state-card--error">
              <span className="state-card__icon" aria-hidden="true">
                <AlertIcon />
              </span>
              <h3>Не удалось загрузить поставщиков</h3>
              <p>Проверьте, что сервер запущен, и обновите страницу.</p>
              <button type="button" className="btn btn--secondary" onClick={loadProviders}>
                Повторить
              </button>
            </div>
          )}

          {status === 'ready' && providers.length === 0 && (
            <div className="state-card">
              <span className="state-card__icon" aria-hidden="true">
                <BoxIcon />
              </span>
              <h3>Поставщиков пока нет</h3>
              <p>Добавьте поставщика, чтобы начать учитывать поставки.</p>
            </div>
          )}

          {status === 'ready' && providers.length > 0 && (
            <div className="panel">
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Название</th>
                      <th>Адрес</th>
                      <th>Телефон</th>
                    </tr>
                  </thead>
                  <tbody>
                    {providers.map((provider) => (
                      <tr key={provider.p_user_ID}>
                        <td data-label="Название">{provider.p_name}</td>
                        <td data-label="Адрес">{provider.p_address}</td>
                        <td data-label="Телефон">{provider.p_phone}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="app-footer">
        <span>АвтоДеталь</span>
        <span>Курсовая работа, 2026</span>
      </footer>
    </div>
  );
}

function TableSkeleton({ rows }) {
  return (
    <div className="panel">
      <div className="skeleton-list">
        {Array.from({ length: rows }).map((_, index) => (
          <div className="skeleton-row" key={index}>
            <span className="skeleton skeleton--title" />
            <span className="skeleton skeleton--meta" />
          </div>
        ))}
      </div>
    </div>
  );
}
