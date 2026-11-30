import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { getApiMessage } from '../api/errors';
import { getItem } from '../api/shop';
import { AlertIcon, CartIcon, PackageIcon } from '../components/icons';
import Navbar from '../components/Navbar';
import Spinner from '../components/Spinner';
import { QUALITY_DESCRIPTIONS, qualityClass } from '../constants/quality';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatPrice, pluralize } from '../utils/format';

const SORT_BUTTONS = [
  { value: 'quality', label: 'По качеству ↓' },
  { value: 'price_asc', label: 'По цене ↑' },
  { value: 'price_desc', label: 'По цене ↓' }
];

export default function ItemPage() {
  const { id } = useParams();
  const { showToast } = useToast();
  const { addToCart } = useCart();

  const [data, setData] = useState(null);
  const [status, setStatus] = useState('loading');
  const [sort, setSort] = useState('quality');
  const [addingId, setAddingId] = useState(null);

  useEffect(() => {
    let active = true;
    setStatus('loading');

    getItem(id)
      .then((result) => {
        if (active) {
          setData(result);
          setStatus('ready');
        }
      })
      .catch((error) => {
        if (active) {
          setStatus('error');
          showToast(getApiMessage(error, 'Не удалось загрузить деталь.'), {
            type: 'error'
          });
        }
      });

    return () => {
      active = false;
    };
  }, [id, showToast]);

  const sortedOffers = useMemo(() => {
    if (!data) {
      return [];
    }

    const offers = data.offers.slice();

    offers.sort((a, b) => {
      const stockRank = (offer) => (offer.stock > 0 ? 0 : 1);
      const rankDiff = stockRank(a) - stockRank(b);

      if (rankDiff !== 0) {
        return rankDiff;
      }

      if (sort === 'price_asc') {
        return a.price - b.price;
      }
      if (sort === 'price_desc') {
        return b.price - a.price;
      }

      return b.quality_score - a.quality_score || a.price - b.price;
    });

    return offers;
  }, [data, sort]);

  const bestPriceId = useMemo(() => {
    if (!data || data.offers.length === 0) {
      return null;
    }

    return data.offers.reduce((best, offer) => (offer.price < best.price ? offer : best)).offer_id;
  }, [data]);

  const bestQualityId = useMemo(() => {
    if (!data || data.offers.length === 0) {
      return null;
    }

    return data.offers.reduce((best, offer) => {
      if (offer.quality_score > best.quality_score) {
        return offer;
      }
      if (offer.quality_score === best.quality_score && offer.price < best.price) {
        return offer;
      }
      return best;
    }).offer_id;
  }, [data]);

  const handleAdd = useCallback(
    async (offer) => {
      setAddingId(offer.offer_id);

      try {
        await addToCart(offer.offer_id, 1);
        showToast(`Добавлено в корзину: ${offer.provider_name}.`, { type: 'success' });
      } catch (error) {
        showToast(getApiMessage(error, 'Не удалось добавить в корзину.'), {
          type: 'error'
        });
      } finally {
        setAddingId(null);
      }
    },
    [addToCart, showToast]
  );

  return (
    <div className="app-shell">
      <Navbar />

      <main className="dashboard">
        <div className="dashboard__inner">
          <Link to="/" className="back-link">
            ← Назад в каталог
          </Link>

          {status === 'loading' && (
            <div className="state-card">
              <Spinner className="spinner--dark" />
              <p>Загружаем деталь…</p>
            </div>
          )}

          {status === 'error' && (
            <div className="state-card state-card--error">
              <span className="state-card__icon" aria-hidden="true">
                <AlertIcon />
              </span>
              <h3>Деталь не найдена</h3>
              <p>Вернитесь в каталог и выберите другую позицию.</p>
              <Link to="/" className="btn btn--secondary">
                В каталог
              </Link>
            </div>
          )}

          {status === 'ready' && data && (
            <div className="item-page">
              <header className="item-header">
                <div className="item-header__main">
                  <span className="part-card__article">{data.item.i_number}</span>
                  <h1>{data.item.i_name}</h1>
                  <p className="item-header__category">
                    <PackageIcon />
                    <span>{data.item.category_name || 'Без категории'}</span>
                  </p>
                </div>
              </header>

              <section className="item-section">
                <h2>Подходит для</h2>
                {data.compatible_models.length > 0 ? (
                  <div className="compat-chips">
                    {data.compatible_models.map((model) => (
                      <span className="compat-chip" key={model.model_id}>
                        {model.brand_name} {model.name}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="item-muted">Совместимость не указана.</p>
                )}
              </section>

              <section className="item-section" aria-labelledby="offers-heading">
                <div className="offers-head">
                  <h2 id="offers-heading">
                    Предложения поставщиков
                    <span className="offers-count">{data.offers.length}</span>
                  </h2>
                  <div className="offers-sort" role="group" aria-label="Сортировка предложений">
                    {SORT_BUTTONS.map((button) => (
                      <button
                        key={button.value}
                        type="button"
                        className={`sort-btn${sort === button.value ? ' sort-btn--active' : ''}`}
                        onClick={() => setSort(button.value)}
                      >
                        {button.label}
                      </button>
                    ))}
                  </div>
                </div>

                {sortedOffers.length === 0 && <p className="item-muted">Предложений пока нет.</p>}

                {sortedOffers.length > 0 && (
                  <div className="offers-list">
                    {sortedOffers.map((offer) => (
                      <div className="offer-row" key={offer.offer_id}>
                        <div className="offer-provider">
                          <span className="offer-provider__name">{offer.provider_name}</span>
                          <span
                            className={qualityClass(offer.quality_grade)}
                            title={QUALITY_DESCRIPTIONS[offer.quality_grade]}
                          >
                            {offer.quality_grade}
                          </span>
                          <div className="offer-badges">
                            {offer.offer_id === bestPriceId && (
                              <span className="offer-badge offer-badge--price">Лучшая цена</span>
                            )}
                            {offer.offer_id === bestQualityId && (
                              <span className="offer-badge offer-badge--quality">
                                Лучшее качество
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="offer-price">{formatPrice(offer.price)}</div>

                        <div className="offer-meta">
                          <span>{offer.stock > 0 ? `${offer.stock} шт.` : 'Нет в наличии'}</span>
                          <span>
                            {offer.delivery_days}{' '}
                            {pluralize(offer.delivery_days, 'день', 'дня', 'дней')}
                          </span>
                        </div>

                        <button
                          type="button"
                          className="btn-cart"
                          onClick={() => handleAdd(offer)}
                          disabled={addingId === offer.offer_id || offer.stock <= 0}
                        >
                          {offer.stock > 0 && <CartIcon />}
                          <span>
                            {offer.stock <= 0
                              ? 'Нет в наличии'
                              : addingId === offer.offer_id
                                ? 'Добавляем…'
                                : 'В корзину'}
                          </span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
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
