import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { getApiMessage } from '../api/errors';
import { getBrands, getCategories, getItems, getModels } from '../api/shop';
import { AlertIcon, PackageIcon, RefreshIcon } from '../components/icons';
import Navbar from '../components/Navbar';
import { qualityClass } from '../constants/quality';
import { useToast } from '../context/ToastContext';
import { formatPrice, pluralize } from '../utils/format';

const PAGE_SIZE = 24;

const INITIAL_FILTERS = {
  search: '',
  categoryId: '',
  brandId: '',
  modelId: '',
  sort: 'name_asc'
};

const SORT_OPTIONS = [
  { value: 'name_asc', label: 'По названию' },
  { value: 'price_asc', label: 'Сначала дешёвые' },
  { value: 'price_desc', label: 'Сначала дорогие' },
  { value: 'quality_desc', label: 'Лучшее качество' }
];

function buildParams(filters, offset) {
  const params = { limit: PAGE_SIZE, offset: offset, sort: filters.sort };

  if (filters.search.trim()) {
    params.search = filters.search.trim();
  }
  if (filters.categoryId) {
    params.categoryId = filters.categoryId;
  }
  if (filters.brandId) {
    params.brandId = filters.brandId;
  }
  if (filters.modelId) {
    params.modelId = filters.modelId;
  }

  return params;
}

function priceRange(item) {
  if (item.min_price === null || item.min_price === undefined) {
    return 'Цена по запросу';
  }

  if (item.min_price === item.max_price) {
    return formatPrice(item.min_price);
  }

  return `от ${formatPrice(item.min_price)} до ${formatPrice(item.max_price)}`;
}

export default function Dashboard() {
  const { showToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [models, setModels] = useState([]);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState('loading');
  const [loadingMore, setLoadingMore] = useState(false);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [reloadToken, setReloadToken] = useState(0);
  const requestRef = useRef(0);

  useEffect(() => {
    let active = true;

    Promise.all([getCategories(), getBrands()])
      .then(([categoryList, brandList]) => {
        if (active) {
          setCategories(categoryList);
          setBrands(brandList);
        }
      })
      .catch((error) => {
        if (active) {
          showToast(getApiMessage(error, 'Не удалось загрузить фильтры.'), {
            type: 'error'
          });
        }
      });

    return () => {
      active = false;
    };
  }, [showToast]);

  useEffect(() => {
    let active = true;

    if (!filters.brandId) {
      setModels([]);
      return undefined;
    }

    getModels(filters.brandId)
      .then((data) => {
        if (active) {
          setModels(data);
        }
      })
      .catch(() => {
        if (active) {
          setModels([]);
        }
      });

    return () => {
      active = false;
    };
  }, [filters.brandId]);

  const loadPage = useCallback(
    async (offset, replace) => {
      const requestId = requestRef.current + 1;
      requestRef.current = requestId;

      if (replace) {
        setStatus('loading');
        setLoadingMore(false);
      } else {
        setLoadingMore(true);
      }

      try {
        const data = await getItems(buildParams(filters, offset));

        if (requestRef.current !== requestId) {
          return;
        }

        setItems((current) => (replace ? data.items : current.concat(data.items)));
        setTotal(data.total);
        setStatus('ready');
      } catch (error) {
        if (requestRef.current !== requestId) {
          return;
        }

        if (replace) {
          setStatus('error');
        }

        showToast(getApiMessage(error, 'Не удалось загрузить каталог.'), {
          type: 'error'
        });
      } finally {
        if (requestRef.current === requestId) {
          setLoadingMore(false);
        }
      }
    },
    [filters, showToast]
  );

  useEffect(() => {
    requestRef.current += 1;

    const timer = setTimeout(() => {
      loadPage(0, true);
    }, 250);

    return () => {
      clearTimeout(timer);
    };
  }, [filters, reloadToken, loadPage]);

  const updateFilter = useCallback((name, value) => {
    setFilters((current) => {
      const next = Object.assign({}, current, { [name]: value });

      if (name === 'brandId') {
        next.modelId = '';
      }

      return next;
    });
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
  }, []);

  const handleLoadMore = useCallback(() => {
    if (status !== 'ready' || loadingMore || items.length >= total) {
      return;
    }

    loadPage(items.length, false);
  }, [status, loadingMore, items.length, total, loadPage]);

  const hasActiveFilters =
    Boolean(filters.search) ||
    Boolean(filters.categoryId) ||
    Boolean(filters.brandId) ||
    Boolean(filters.modelId) ||
    filters.sort !== 'name_asc';

  const hasMore = items.length < total;

  return (
    <div className="app-shell">
      <Navbar />

      <main className="dashboard">
        <div className="dashboard__inner">
          <header className="page-header">
            <div>
              <span className="page-header__eyebrow">Каталог</span>
              <h1>Запчасти</h1>
              <p>Подбор по автомобилю, категории, цене и качеству.</p>
            </div>
            <div className="page-header__tools">
              <span className="count-chip">{status === 'ready' ? total : '—'}</span>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setReloadToken((token) => token + 1)}
                disabled={status === 'loading'}
                aria-label="Обновить каталог"
              >
                <RefreshIcon />
              </button>
            </div>
          </header>

          <div className="catalog-layout">
            <aside className="filters-panel" aria-label="Фильтры каталога">
              <div className="filters-panel__head">
                <h2>Фильтры</h2>
                {hasActiveFilters && (
                  <button type="button" className="filters-panel__reset" onClick={resetFilters}>
                    Сбросить
                  </button>
                )}
              </div>

              <label className="filter-field">
                <span className="filter-label">Поиск</span>
                <input
                  className="filter-input"
                  type="search"
                  placeholder="Название или артикул"
                  value={filters.search}
                  onChange={(event) => updateFilter('search', event.target.value)}
                />
              </label>

              <div className="filter-group">
                <span className="filter-label">Категория</span>
                <div className="chip-list">
                  <button
                    type="button"
                    className={`chip${filters.categoryId === '' ? ' chip--active' : ''}`}
                    onClick={() => updateFilter('categoryId', '')}
                  >
                    Все
                  </button>
                  {categories.map((category) => (
                    <button
                      key={category.category_id}
                      type="button"
                      className={`chip${
                        filters.categoryId === String(category.category_id)
                          ? ' chip--active'
                          : ''
                      }`}
                      onClick={() => updateFilter('categoryId', String(category.category_id))}
                    >
                      {category.name}
                    </button>
                  ))}
                </div>
              </div>

              <label className="filter-field">
                <span className="filter-label">Марка автомобиля</span>
                <select
                  className="filter-select"
                  value={filters.brandId}
                  onChange={(event) => updateFilter('brandId', event.target.value)}
                >
                  <option value="">Все марки</option>
                  {brands.map((brand) => (
                    <option key={brand.brand_id} value={String(brand.brand_id)}>
                      {brand.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="filter-field">
                <span className="filter-label">Модель</span>
                <select
                  className="filter-select"
                  value={filters.modelId}
                  onChange={(event) => updateFilter('modelId', event.target.value)}
                  disabled={!filters.brandId}
                >
                  <option value="">
                    {filters.brandId ? 'Все модели' : 'Сначала выберите марку'}
                  </option>
                  {models.map((model) => (
                    <option key={model.model_id} value={String(model.model_id)}>
                      {model.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="filter-field">
                <span className="filter-label">Сортировка</span>
                <select
                  className="filter-select"
                  value={filters.sort}
                  onChange={(event) => updateFilter('sort', event.target.value)}
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </aside>

            <section className="catalog-results" aria-live="polite">
              <div className="catalog-results__bar">
                <span>
                  {status === 'ready' ? `Показано ${items.length} из ${total}` : 'Загрузка…'}
                </span>
              </div>

              {status === 'loading' && <CatalogSkeleton />}

              {status === 'error' && (
                <div className="state-card state-card--error">
                  <span className="state-card__icon" aria-hidden="true">
                    <AlertIcon />
                  </span>
                  <h3>Не удалось загрузить каталог</h3>
                  <p>Проверьте, что сервер запущен, и попробуйте ещё раз.</p>
                  <button
                    type="button"
                    className="btn btn--secondary"
                    onClick={() => setReloadToken((token) => token + 1)}
                  >
                    Повторить
                  </button>
                </div>
              )}

              {status === 'ready' && items.length === 0 && (
                <div className="state-card">
                  <span className="state-card__icon" aria-hidden="true">
                    <PackageIcon />
                  </span>
                  <h3>Ничего не найдено</h3>
                  <p>Попробуйте изменить фильтры или сбросить их.</p>
                  {hasActiveFilters && (
                    <button type="button" className="btn btn--secondary" onClick={resetFilters}>
                      Сбросить фильтры
                    </button>
                  )}
                </div>
              )}

              {status === 'ready' && items.length > 0 && (
                <>
                  <div className="catalog-grid">
                    {items.map((item) => {
                      const compatible = item.compatible_models || [];
                      const visible = compatible.slice(0, 2);
                      const extra = compatible.length - visible.length;
                      const outOfStock = item.total_stock === 0;

                      return (
                        <article className="part-card" key={item.i_item_ID}>
                          <div className="part-card__top">
                            <span className="part-card__article">{item.i_number}</span>
                            <span className="part-card__category">
                              {item.category_name || 'Без категории'}
                            </span>
                          </div>

                          <h2 className="part-card__title">
                            <Link to={`/items/${item.i_item_ID}`}>{item.i_name}</Link>
                          </h2>

                          <div className="part-card__compat">
                            {compatible.length > 0 ? (
                              <>
                                <span className="part-card__compat-label">Подходит:</span>{' '}
                                {visible.join(', ')}
                                {extra > 0 && (
                                  <span className="part-card__compat-more"> +{extra}</span>
                                )}
                              </>
                            ) : (
                              <span className="part-card__compat-label">
                                Совместимость уточняется
                              </span>
                            )}
                          </div>

                          <div className="part-card__meta">
                            <span className="part-card__price">{priceRange(item)}</span>
                            <div className="part-card__badges">
                              {item.best_quality_grade && (
                                <span className={qualityClass(item.best_quality_grade)}>
                                  {item.best_quality_grade}
                                </span>
                              )}
                              {outOfStock && <span className="stock-badge">Нет в наличии</span>}
                            </div>
                          </div>

                          <div className="part-card__footer">
                            <span className="part-card__offers">
                              {item.offers_count}{' '}
                              {pluralize(
                                item.offers_count,
                                'предложение',
                                'предложения',
                                'предложений'
                              )}
                            </span>
                            <Link className="btn-detail" to={`/items/${item.i_item_ID}`}>
                              Подробнее
                            </Link>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  {hasMore && (
                    <div className="catalog-more">
                      <button
                        type="button"
                        className="btn btn--secondary"
                        onClick={handleLoadMore}
                        disabled={loadingMore}
                      >
                        {loadingMore ? 'Загружаем…' : `Показать ещё ${PAGE_SIZE}`}
                      </button>
                      <span className="catalog-more__hint">
                        Показано {items.length} из {total}
                      </span>
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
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
      {[0, 1, 2, 3, 4, 5].map((item) => (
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
