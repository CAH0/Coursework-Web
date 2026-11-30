import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { getApiMessage } from '../api/errors';
import { getOrders } from '../api/shop';
import { AlertIcon, BoxIcon } from '../components/icons';
import Navbar from '../components/Navbar';
import { qualityClass } from '../constants/quality';
import { useToast } from '../context/ToastContext';
import { formatDate, formatPrice } from '../utils/format';

const STATUS_LABELS = {
  pending: 'В обработке',
  paid: 'Оплачен',
  shipped: 'Отправлен',
  completed: 'Завершён',
  cancelled: 'Отменён'
};

export default function Orders() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let active = true;

    getOrders()
      .then((data) => {
        if (active) {
          setOrders(data);
          setStatus('ready');
        }
      })
      .catch((error) => {
        if (active) {
          setStatus('error');
          showToast(getApiMessage(error, 'Не удалось загрузить заказы.'), {
            type: 'error'
          });
        }
      });

    return () => {
      active = false;
    };
  }, [showToast]);

  return (
    <div className="app-shell">
      <Navbar />

      <main className="dashboard">
        <div className="dashboard__inner">
          <header className="page-header">
            <div>
              <span className="page-header__eyebrow">Личный кабинет</span>
              <h1>Заказы</h1>
              <p>История ваших заказов и позиций.</p>
            </div>
            <div className="page-header__tools">
              <span className="count-chip">{status === 'ready' ? orders.length : '—'}</span>
            </div>
          </header>

          {status === 'loading' && (
            <div className="state-card">
              <p>Загружаем заказы…</p>
            </div>
          )}

          {status === 'error' && (
            <div className="state-card state-card--error">
              <span className="state-card__icon" aria-hidden="true">
                <AlertIcon />
              </span>
              <h3>Не удалось загрузить заказы</h3>
              <p>Проверьте, что сервер запущен, и обновите страницу.</p>
            </div>
          )}

          {status === 'ready' && orders.length === 0 && (
            <div className="state-card">
              <span className="state-card__icon" aria-hidden="true">
                <BoxIcon />
              </span>
              <h3>Заказов пока нет</h3>
              <p>Оформите первый заказ из корзины — он появится здесь.</p>
              <Link to="/" className="btn btn--primary">
                В каталог
              </Link>
            </div>
          )}

          {status === 'ready' && orders.length > 0 && (
            <div className="orders-list">
              {orders.map((order) => (
                <details className="order-card" key={order.order_id}>
                  <summary className="order-card__summary">
                    <span className="order-card__id">Заказ #{order.order_id}</span>
                    <span className="order-card__date">{formatDate(order.created_at)}</span>
                    <span className={`order-status order-status--${order.status}`}>
                      {STATUS_LABELS[order.status] || order.status}
                    </span>
                    <span className="order-card__total">{formatPrice(order.total_price)}</span>
                  </summary>

                  <div className="order-card__body">
                    <div className="table-scroll">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Деталь</th>
                            <th>Поставщик</th>
                            <th>Качество</th>
                            <th className="data-table__num">Кол-во</th>
                            <th className="data-table__num">Цена</th>
                            <th className="data-table__num">Сумма</th>
                          </tr>
                        </thead>
                        <tbody>
                          {order.items.map((item) => (
                            <tr key={item.order_item_id}>
                              <td data-label="Деталь">
                                <div className="cell-title">{item.i_name}</div>
                                <div className="cell-sub">{item.i_number}</div>
                              </td>
                              <td data-label="Поставщик">{item.provider_name}</td>
                              <td data-label="Качество">
                                <span className={qualityClass(item.quality_grade)}>
                                  {item.quality_grade}
                                </span>
                              </td>
                              <td data-label="Кол-во" className="data-table__num">
                                {item.quantity}
                              </td>
                              <td data-label="Цена" className="data-table__num">
                                {formatPrice(item.price_at_order)}
                              </td>
                              <td data-label="Сумма" className="data-table__num data-table__strong">
                                {formatPrice(item.price_at_order * item.quantity)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </details>
              ))}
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
