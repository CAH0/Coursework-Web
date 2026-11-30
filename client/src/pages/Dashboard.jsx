import { useCallback, useEffect, useState } from 'react';

import { getApiMessage } from '../api/errors';
import { getItems } from '../api/shop';
import { AlertIcon, CartIcon, PackageIcon, RefreshIcon } from '../components/icons';
import Navbar from '../components/Navbar';
import { useToast } from '../context/ToastContext';
import { formatMoney } from '../utils/format';

export default function Dashboard() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('loading');

  const loadItems = useCallback(async () => {
    setStatus('loading');

    try {
      const data = await getItems();
      setItems(data);
      setStatus('ready');
    } catch (error) {
      setStatus('error');
      showToast(getApiMessage(error, 'Не удалось загрузить каталог.'), {
        type: 'error'
      });
    }
  }, [showToast]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  return (
    <div className="app-shell">
      <Navbar />

      <main className="dashboard">
        <div className="dashboard__inner">
          <header className="page-header">
            <div>
              <span className="page-header__eyebrow">Каталог</span>
              <h1>Запчасти</h1>
              <p>Актуальные цены и остатки из последних поставок.</p>
            </div>
            <div className="page-header__tools">
              <span className="count-chip">{status === 'ready' ? items.length : '—'}</span>
              <button
                type="button"
                className="icon-btn"
                onClick={loadItems}
                disabled={status === 'loading'}
                aria-label="Обновить каталог"
              >
                <RefreshIcon />
              </button>
            </div>
          </header>

          {status === 'loading' && <CatalogSkeleton />}

          {status === 'error' && (
            <div className="state-card state-card--error">
              <span className="state-card__icon" aria-hidden="true">
                <AlertIcon />
              </span>
              <h3>Не удалось загрузить каталог</h3>
              <p>Проверьте, что сервер запущен, и обновите страницу.</p>
              <button type="button" className="btn btn--secondary" onClick={loadItems}>
                Повторить
              </button>
            </div>
          )}

          {status === 'ready' && items.length === 0 && (
            <div className="state-card">
              <span className="state-card__icon" aria-hidden="true">
                <PackageIcon />
              </span>
              <h3>Каталог пуст</h3>
              <p>Пока нет ни одной детали. Добавьте товары в базу данных.</p>
            </div>
          )}

          {status === 'ready' && items.length > 0 && (
            <div className="catalog-grid">
              {items.map((item) => (
                <article className="part-card" key={item.i_item_ID}>
                  <div className="part-card__top">
                    <span className="part-card__article">{item.i_number}</span>
                    <span className="part-card__icon" aria-hidden="true">
                      <PackageIcon />
                    </span>
                  </div>

                  <h2 className="part-card__title">{item.i_name}</h2>

                  <div className="part-card__meta">
                    <span>Поставлено: {item.total_supplied} шт.</span>
                  </div>

                  <div className="part-card__footer">
                    <span className="part-card__price">{formatMoney(item.current_price)}</span>
                    <button type="button" className="btn-cart">
                      <CartIcon />
                      <span>В корзину</span>
                    </button>
                  </div>
                </article>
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

function CatalogSkeleton() {
  return (
    <div className="catalog-grid" aria-hidden="true">
      {[0, 1, 2, 3].map((item) => (
        <div className="part-card part-card--skeleton" key={item}>
          <span className="skeleton skeleton--article" />
          <span className="skeleton skeleton--line" />
          <span className="skeleton skeleton--line skeleton--short" />
          <span className="skeleton skeleton--price" />
        </div>
      ))}
    </div>
  );
}
