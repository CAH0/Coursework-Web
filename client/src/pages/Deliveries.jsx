import { useCallback, useEffect, useState } from 'react';

import { getApiMessage } from '../api/errors';
import { getDeliveries } from '../api/shop';
import { AlertIcon, BoxIcon, RefreshIcon } from '../components/icons';
import Navbar from '../components/Navbar';
import { useToast } from '../context/ToastContext';
import { formatDate, formatMoney } from '../utils/format';

export default function Deliveries() {
  const { showToast } = useToast();
  const [deliveries, setDeliveries] = useState([]);
  const [status, setStatus] = useState('loading');

  const loadDeliveries = useCallback(async () => {
    setStatus('loading');

    try {
      const data = await getDeliveries();
      setDeliveries(data);
      setStatus('ready');
    } catch (error) {
      setStatus('error');
      showToast(getApiMessage(error, 'Не удалось загрузить историю поставок.'), {
        type: 'error'
      });
    }
  }, [showToast]);

  useEffect(() => {
    loadDeliveries();
  }, [loadDeliveries]);

  return (
    <div className="app-shell">
      <Navbar />

      <main className="dashboard">
        <div className="dashboard__inner">
          <header className="page-header">
            <div>
              <span className="page-header__eyebrow">Журнал</span>
              <h1>История поставок</h1>
              <p>Последние поступления отсортированы по дате.</p>
            </div>
            <div className="page-header__tools">
              <span className="count-chip">{status === 'ready' ? deliveries.length : '—'}</span>
              <button
                type="button"
                className="icon-btn"
                onClick={loadDeliveries}
                disabled={status === 'loading'}
                aria-label="Обновить историю поставок"
              >
                <RefreshIcon />
              </button>
            </div>
          </header>

          {status === 'loading' && <TableSkeleton rows={4} />}

          {status === 'error' && (
            <div className="state-card state-card--error">
              <span className="state-card__icon" aria-hidden="true">
                <AlertIcon />
              </span>
              <h3>Не удалось загрузить историю</h3>
              <p>Проверьте, что сервер запущен, и обновите страницу.</p>
              <button type="button" className="btn btn--secondary" onClick={loadDeliveries}>
                Повторить
              </button>
            </div>
          )}

          {status === 'ready' && deliveries.length === 0 && (
            <div className="state-card">
              <span className="state-card__icon" aria-hidden="true">
                <BoxIcon />
              </span>
              <h3>Поставок пока нет</h3>
              <p>Когда появятся поставки, они отобразятся в этой таблице.</p>
            </div>
          )}

          {status === 'ready' && deliveries.length > 0 && (
            <div className="panel">
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Дата</th>
                      <th>Поставщик</th>
                      <th>Деталь</th>
                      <th className="data-table__num">Кол-во</th>
                      <th className="data-table__num">Цена</th>
                      <th className="data-table__num">Итого</th>
                    </tr>
                  </thead>
                  <tbody>
                    {deliveries.map((delivery) => (
                      <tr key={delivery.d_delivery_ID}>
                        <td data-label="Дата">{formatDate(delivery.d_date)}</td>
                        <td data-label="Поставщик">{delivery.provider_name}</td>
                        <td data-label="Деталь">
                          <div className="cell-stack">
                            <div className="cell-title">{delivery.item_name}</div>
                            <div className="cell-sub">{delivery.item_number}</div>
                          </div>
                        </td>
                        <td data-label="Кол-во" className="data-table__num">
                          {delivery.d_quantity}
                        </td>
                        <td data-label="Цена" className="data-table__num">
                          {formatMoney(delivery.d_price)}
                        </td>
                        <td data-label="Итого" className="data-table__num data-table__strong">
                          {formatMoney(delivery.d_quantity * delivery.d_price)}
                        </td>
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
