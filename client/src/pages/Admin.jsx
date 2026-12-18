import { useCallback, useEffect, useState } from 'react';

import {
  createAdminItem,
  createAdminOffer,
  deleteAdminItem,
  deleteAdminOffer,
  getAdminItems,
  getAdminOffers,
  getAdminOrders,
  getAdminStats,
  getAdminUsers,
  updateAdminItem,
  updateAdminOffer,
  updateOrderStatus,
  updateUserRole
} from '../api/admin';
import { getApiMessage, getFieldErrors } from '../api/errors';
import { getCategories, getProviders } from '../api/shop';
import {
  AlertIcon,
  BoxIcon,
  CartIcon,
  PackageIcon,
  RefreshIcon,
  ShieldIcon,
  UserIcon
} from '../components/icons';
import Navbar from '../components/Navbar';
import Spinner from '../components/Spinner';
import { QUALITY_GRADES, qualityClass } from '../constants/quality';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatPrice, pluralize } from '../utils/format';

const TABS = [
  { id: 'overview', label: 'Обзор' },
  { id: 'users', label: 'Пользователи' },
  { id: 'orders', label: 'Заказы' },
  { id: 'items', label: 'Товары' },
  { id: 'offers', label: 'Предложения' }
];

const STATUS_LABELS = {
  pending: 'В обработке',
  paid: 'Оплачен',
  shipped: 'Отправлен',
  completed: 'Завершён',
  cancelled: 'Отменён'
};

const STATUS_OPTIONS = ['pending', 'paid', 'shipped', 'completed', 'cancelled'];

const EMPTY_ITEM_FORM = { i_name: '', i_number: '', category_id: '' };
const EMPTY_OFFER_FORM = {
  item_id: '',
  provider_id: '',
  price: '',
  quality_grade: 'Economy',
  stock: '0',
  delivery_days: '3'
};

function itemPriceRange(item) {
  if (item.min_price === null || item.min_price === undefined) {
    return '—';
  }

  if (item.min_price === item.max_price) {
    return formatPrice(item.min_price);
  }

  return `${formatPrice(item.min_price)} – ${formatPrice(item.max_price)}`;
}

function FieldError({ message }) {
  if (!message) {
    return null;
  }

  return <span className="admin-field__error">{message}</span>;
}

export default function Admin() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [items, setItems] = useState([]);
  const [offers, setOffers] = useState([]);
  const [offerTotal, setOfferTotal] = useState(0);
  const [categories, setCategories] = useState([]);
  const [providers, setProviders] = useState([]);
  const [itemOptions, setItemOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [itemForm, setItemForm] = useState(EMPTY_ITEM_FORM);
  const [editingItemId, setEditingItemId] = useState(null);
  const [itemErrors, setItemErrors] = useState({});

  const [offerForm, setOfferForm] = useState(EMPTY_OFFER_FORM);
  const [editingOfferId, setEditingOfferId] = useState(null);
  const [offerErrors, setOfferErrors] = useState({});

  const loadStats = useCallback(async () => {
    try {
      setStats(await getAdminStats());
    } catch (error) {
      showToast(getApiMessage(error, 'Не удалось загрузить сводку.'), { type: 'error' });
    }
  }, [showToast]);

  const loadCurrent = useCallback(async () => {
    setLoading(true);

    try {
      if (tab === 'overview') {
        const [statsData, ordersData] = await Promise.all([
          getAdminStats(),
          getAdminOrders()
        ]);
        setStats(statsData);
        setOrders(ordersData);
      } else if (tab === 'users') {
        setUsers(await getAdminUsers(debouncedSearch));
      } else if (tab === 'orders') {
        setOrders(await getAdminOrders());
      } else if (tab === 'items') {
        setItems(await getAdminItems(debouncedSearch));
      } else if (tab === 'offers') {
        const data = await getAdminOffers({ search: debouncedSearch, limit: 100 });
        setOffers(data.items);
        setOfferTotal(data.total);
      }
    } catch (error) {
      showToast(getApiMessage(error, 'Не удалось загрузить данные.'), { type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [tab, debouncedSearch, showToast]);

  useEffect(() => {
    loadCurrent();
  }, [loadCurrent]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);

    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;

    Promise.all([getCategories(), getProviders(), getAdminItems('')])
      .then(([categoryList, providerList, itemList]) => {
        if (active) {
          setCategories(categoryList);
          setProviders(providerList);
          setItemOptions(itemList);
        }
      })
      .catch(() => {
        // Справочники загрузятся ещё раз при открытии соответствующей вкладки.
      });

    return () => {
      active = false;
    };
  }, []);

  const adminCount = users.filter((item) => item.role === 'admin').length;

  function switchTab(nextTab) {
    if (nextTab === tab) {
      return;
    }

    setTab(nextTab);
    setSearch('');
    setDebouncedSearch('');
    setItemErrors({});
    setOfferErrors({});
    setEditingItemId(null);
    setItemForm(EMPTY_ITEM_FORM);
    setEditingOfferId(null);
    setOfferForm(EMPTY_OFFER_FORM);
  }

  async function refreshItemOptions() {
    try {
      setItemOptions(await getAdminItems(''));
    } catch (error) {
      // Не критично для основной операции.
    }
  }

  async function handleUserRole(target, nextRole) {
    if (target.role === nextRole) {
      return;
    }

    setBusy(true);

    try {
      const updated = await updateUserRole(target.id, nextRole);
      setUsers((current) =>
        current.map((item) => (item.id === updated.id ? Object.assign({}, item, { role: updated.role }) : item))
      );
      showToast(`Роль пользователя ${target.username} изменена.`, { type: 'success' });
      await loadStats();
    } catch (error) {
      showToast(getApiMessage(error, 'Не удалось изменить роль.'), { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function handleOrderStatus(orderId, status) {
    setBusy(true);

    try {
      const updated = await updateOrderStatus(orderId, status);
      setOrders((current) =>
        current.map((order) => (order.order_id === orderId ? updated : order))
      );
      showToast(`Статус заказа №${orderId} обновлён.`, { type: 'success' });
      await loadStats();
    } catch (error) {
      showToast(getApiMessage(error, 'Не удалось изменить статус заказа.'), { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  function handleItemChange(event) {
    const { name, value } = event.target;
    setItemForm((current) => Object.assign({}, current, { [name]: value }));
    setItemErrors((current) => Object.assign({}, current, { [name]: undefined }));
  }

  async function handleItemSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setItemErrors({});

    try {
      const payload = {
        i_name: itemForm.i_name.trim(),
        i_number: itemForm.i_number.trim(),
        category_id: Number(itemForm.category_id)
      };
      await (editingItemId
        ? updateAdminItem(editingItemId, payload)
        : createAdminItem(payload));
      showToast(editingItemId ? 'Деталь обновлена.' : 'Деталь добавлена.', { type: 'success' });
      setItemForm(EMPTY_ITEM_FORM);
      setEditingItemId(null);
      await refreshItemOptions();
      if (tab === 'items') {
        setItems(await getAdminItems(debouncedSearch));
      }
      await loadStats();
    } catch (error) {
      setItemErrors(getFieldErrors(error));
      showToast(getApiMessage(error, 'Не удалось сохранить деталь.'), { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  function startEditItem(item) {
    setItemForm({
      i_name: item.i_name,
      i_number: item.i_number,
      category_id: item.category_id === null ? '' : String(item.category_id)
    });
    setEditingItemId(item.i_item_ID);
    setItemErrors({});
  }

  function cancelEditItem() {
    setEditingItemId(null);
    setItemForm(EMPTY_ITEM_FORM);
    setItemErrors({});
  }

  async function handleDeleteItem(item) {
    if (!window.confirm(`Удалить деталь «${item.i_name}»?`)) {
      return;
    }

    setBusy(true);

    try {
      await deleteAdminItem(item.i_item_ID);
      showToast('Деталь удалена.', { type: 'info' });
      if (editingItemId === item.i_item_ID) {
        cancelEditItem();
      }
      await refreshItemOptions();
      setItems(await getAdminItems(debouncedSearch));
      await loadStats();
    } catch (error) {
      showToast(getApiMessage(error, 'Не удалось удалить деталь.'), { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  function handleOfferChange(event) {
    const { name, value } = event.target;
    setOfferForm((current) => Object.assign({}, current, { [name]: value }));
    setOfferErrors((current) => Object.assign({}, current, { [name]: undefined }));
  }

  async function handleOfferSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setOfferErrors({});

    try {
      const payload = {
        item_id: Number(offerForm.item_id),
        provider_id: Number(offerForm.provider_id),
        price: Number(offerForm.price),
        quality_grade: offerForm.quality_grade,
        stock: Number(offerForm.stock),
        delivery_days: Number(offerForm.delivery_days)
      };
      await (editingOfferId
        ? updateAdminOffer(editingOfferId, payload)
        : createAdminOffer(payload));
      showToast(
        editingOfferId ? 'Предложение обновлено.' : 'Предложение добавлено.',
        { type: 'success' }
      );
      setOfferForm(EMPTY_OFFER_FORM);
      setEditingOfferId(null);
      const data = await getAdminOffers({ search: debouncedSearch, limit: 100 });
      setOffers(data.items);
      setOfferTotal(data.total);
      await loadStats();
    } catch (error) {
      setOfferErrors(getFieldErrors(error));
      showToast(getApiMessage(error, 'Не удалось сохранить предложение.'), { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  function startEditOffer(offer) {
    setOfferForm({
      item_id: String(offer.item_id),
      provider_id: String(offer.provider_id),
      price: String(offer.price),
      quality_grade: offer.quality_grade,
      stock: String(offer.stock),
      delivery_days: String(offer.delivery_days)
    });
    setEditingOfferId(offer.offer_id);
    setOfferErrors({});
  }

  function cancelEditOffer() {
    setEditingOfferId(null);
    setOfferForm(EMPTY_OFFER_FORM);
    setOfferErrors({});
  }

  async function handleDeleteOffer(offer) {
    if (!window.confirm(`Удалить предложение поставщика «${offer.provider_name}»?`)) {
      return;
    }

    setBusy(true);

    try {
      await deleteAdminOffer(offer.offer_id);
      showToast('Предложение удалено.', { type: 'info' });
      if (editingOfferId === offer.offer_id) {
        cancelEditOffer();
      }
      const data = await getAdminOffers({ search: debouncedSearch, limit: 100 });
      setOffers(data.items);
      setOfferTotal(data.total);
      await loadStats();
    } catch (error) {
      showToast(getApiMessage(error, 'Не удалось удалить предложение.'), { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  const statCards = stats
    ? [
        { label: 'Пользователи', value: stats.users, icon: <UserIcon />, tone: 'blue' },
        { label: 'Детали', value: stats.items, icon: <PackageIcon />, tone: 'green' },
        { label: 'Предложения', value: stats.offers, icon: <BoxIcon />, tone: 'violet' },
        { label: 'Заказы', value: stats.orders, icon: <CartIcon />, tone: 'orange' },
        { label: 'Выручка', value: formatPrice(stats.revenue), icon: <ShieldIcon />, tone: 'navy' },
        { label: 'Ожидают обработки', value: stats.pendingOrders, icon: <AlertIcon />, tone: 'orange' },
        { label: 'Детали без наличия', value: stats.outOfStockItems, icon: <BoxIcon />, tone: 'gray' }
      ]
    : [];

  return (
    <div className="app-shell">
      <Navbar />

      <main className="dashboard">
        <div className="dashboard__inner">
          <header className="page-header admin-page-head">
            <div>
              <span className="page-header__eyebrow">Администрирование</span>
              <h1>Панель управления</h1>
              <p>Пользователи, заказы, каталог и предложения поставщиков.</p>
            </div>
            <div className="page-header__tools">
              <span className="admin-role-chip">
                <ShieldIcon />
                Администратор
              </span>
              <button
                type="button"
                className="icon-btn"
                onClick={loadCurrent}
                disabled={loading}
                aria-label="Обновить данные"
              >
                <RefreshIcon />
              </button>
            </div>
          </header>

          <nav className="admin-tabs" aria-label="Разделы админ-панели">
            {TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`admin-tab${tab === item.id ? ' admin-tab--active' : ''}`}
                onClick={() => switchTab(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {loading && (
            <div className="admin-loading" role="status" aria-live="polite">
              <Spinner className="spinner--dark" />
              <span>Загружаем данные…</span>
            </div>
          )}

          {tab === 'overview' && (
            <section className="admin-section">
              {stats && (
                <div className="admin-stat-grid">
                  {statCards.map((card) => (
                    <article className="admin-stat" key={card.label}>
                      <span className={`admin-stat__icon admin-stat__icon--${card.tone}`} aria-hidden="true">
                        {card.icon}
                      </span>
                      <div>
                        <span className="admin-stat__label">{card.label}</span>
                        <strong className="admin-stat__value">{card.value}</strong>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              <div className="panel admin-panel">
                <div className="admin-panel__head">
                  <h2>Последние заказы</h2>
                  <button type="button" className="admin-link-btn" onClick={() => switchTab('orders')}>
                    Все заказы
                  </button>
                </div>

                {orders.length > 0 ? (
                  <div className="table-scroll">
                    <table className="data-table admin-table">
                      <thead>
                        <tr>
                          <th>Заказ</th>
                          <th>Покупатель</th>
                          <th>Дата</th>
                          <th>Статус</th>
                          <th className="data-table__num">Сумма</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.slice(0, 5).map((order) => (
                          <tr key={order.order_id}>
                            <td data-label="Заказ">№{order.order_id}</td>
                            <td data-label="Покупатель">{order.username}</td>
                            <td data-label="Дата">{formatDate(order.created_at)}</td>
                            <td data-label="Статус">
                              <span className={`order-status order-status--${order.status}`}>
                                {STATUS_LABELS[order.status] || order.status}
                              </span>
                            </td>
                            <td data-label="Сумма" className="data-table__num data-table__strong">
                              {formatPrice(order.total_price)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="admin-empty">Заказов пока нет.</p>
                )}
              </div>
            </section>
          )}

          {tab === 'users' && (
            <section className="admin-section">
              <div className="admin-toolbar">
                <h2>Пользователи</h2>
                <input
                  className="admin-search"
                  type="search"
                  placeholder="Имя или email"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>

              <div className="panel">
                <div className="table-scroll">
                  <table className="data-table admin-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Пользователь</th>
                        <th>Email</th>
                        <th>Роль</th>
                        <th className="data-table__num">Заказов</th>
                        <th className="data-table__num">Сумма</th>
                        <th>Дата регистрации</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((item) => {
                        const isSelf = item.id === currentUser.id;
                        const lastAdmin = item.role === 'admin' && adminCount <= 1;
                        const locked = isSelf || lastAdmin || busy;

                        return (
                          <tr key={item.id}>
                            <td data-label="ID">{item.id}</td>
                            <td data-label="Пользователь">
                              <div className="cell-title">{item.username}</div>
                              {isSelf && <div className="cell-sub">Это вы</div>}
                            </td>
                            <td data-label="Email">{item.email}</td>
                            <td data-label="Роль">
                              <select
                                className="admin-role-select"
                                value={item.role}
                                disabled={locked}
                                title={
                                  isSelf
                                    ? 'Нельзя изменить роль самому себе'
                                    : lastAdmin
                                      ? 'Нельзя снять роль с последнего администратора'
                                      : 'Изменить роль'
                                }
                                onChange={(event) => handleUserRole(item, event.target.value)}
                              >
                                <option value="user">Пользователь</option>
                                <option value="admin">Администратор</option>
                              </select>
                            </td>
                            <td data-label="Заказов" className="data-table__num">
                              {item.orders_count}
                            </td>
                            <td data-label="Сумма" className="data-table__num">
                              {formatPrice(item.total_spent)}
                            </td>
                            <td data-label="Дата регистрации">{formatDate(item.created_at)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {!loading && users.length === 0 && (
                  <p className="admin-empty">Пользователи не найдены.</p>
                )}
              </div>
            </section>
          )}

          {tab === 'orders' && (
            <section className="admin-section">
              <div className="admin-toolbar">
                <h2>Заказы</h2>
                <span className="count-chip">{orders.length}</span>
              </div>

              {orders.map((order) => (
                <details className="order-card admin-order" key={order.order_id}>
                  <summary className="order-card__summary">
                    <span className="order-card__id">Заказ №{order.order_id}</span>
                    <span className="order-card__date">
                      {order.username} · {formatDate(order.created_at)}
                    </span>
                    <span className={`order-status order-status--${order.status}`}>
                      {STATUS_LABELS[order.status] || order.status}
                    </span>
                    <span className="order-card__total">{formatPrice(order.total_price)}</span>
                  </summary>

                  <div className="order-card__body">
                    <div className="admin-order__controls">
                      <label>
                        Статус заказа
                        <select
                          className="admin-role-select"
                          value={order.status}
                          disabled={busy}
                          onChange={(event) => handleOrderStatus(order.order_id, event.target.value)}
                        >
                          {STATUS_OPTIONS.map((status) => (
                            <option key={status} value={status}>
                              {STATUS_LABELS[status]}
                            </option>
                          ))}
                        </select>
                      </label>
                      <span className="admin-order__customer">{order.email}</span>
                    </div>

                    {order.items.length > 0 ? (
                      <div className="table-scroll">
                        <table className="data-table admin-table">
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
                    ) : (
                      <p className="admin-empty">В заказе нет позиций.</p>
                    )}
                  </div>
                </details>
              ))}

              {!loading && orders.length === 0 && (
                <div className="panel admin-empty">Заказов пока нет.</div>
              )}
            </section>
          )}

          {tab === 'items' && (
            <section className="admin-section">
              <div className="admin-toolbar">
                <h2>Товары</h2>
                <input
                  className="admin-search"
                  type="search"
                  placeholder="Название или артикул"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>

              <form className="admin-form panel" onSubmit={handleItemSubmit}>
                <div className="admin-panel__head">
                  <h2>{editingItemId ? 'Редактирование детали' : 'Новая деталь'}</h2>
                  {editingItemId && (
                    <button type="button" className="admin-link-btn" onClick={cancelEditItem}>
                      Отмена
                    </button>
                  )}
                </div>

                <div className="admin-form__grid admin-form__grid--item">
                  <label className="admin-field">
                    <span>Название</span>
                    <input
                      name="i_name"
                      value={itemForm.i_name}
                      onChange={handleItemChange}
                      placeholder="Например, Фильтр масляный MANN"
                    />
                    <FieldError message={itemErrors.i_name} />
                  </label>

                  <label className="admin-field">
                    <span>Артикул</span>
                    <input
                      name="i_number"
                      value={itemForm.i_number}
                      onChange={handleItemChange}
                      placeholder="MANN-W914/2"
                    />
                    <FieldError message={itemErrors.i_number} />
                  </label>

                  <label className="admin-field">
                    <span>Категория</span>
                    <select
                      name="category_id"
                      value={itemForm.category_id}
                      onChange={handleItemChange}
                    >
                      <option value="">Выберите категорию</option>
                      {categories.map((category) => (
                        <option key={category.category_id} value={String(category.category_id)}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                    <FieldError message={itemErrors.category_id} />
                  </label>

                  <div className="admin-form__actions">
                    <button type="submit" className="btn btn--primary admin-submit" disabled={busy}>
                      {editingItemId ? 'Сохранить' : 'Добавить деталь'}
                    </button>
                  </div>
                </div>
              </form>

              <div className="panel">
                <div className="table-scroll">
                  <table className="data-table admin-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Артикул</th>
                        <th>Название</th>
                        <th>Категория</th>
                        <th className="data-table__num">Офферов</th>
                        <th className="data-table__num">Наличие</th>
                        <th>Цена</th>
                        <th>Действия</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item) => (
                        <tr key={item.i_item_ID}>
                          <td data-label="ID">{item.i_item_ID}</td>
                          <td data-label="Артикул">
                            <span className="part-card__article">{item.i_number}</span>
                          </td>
                          <td data-label="Название">
                            <div className="cell-title">{item.i_name}</div>
                          </td>
                          <td data-label="Категория">{item.category_name || '—'}</td>
                          <td data-label="Офферов" className="data-table__num">
                            {item.offers_count}
                          </td>
                          <td data-label="Наличие" className="data-table__num">
                            {item.total_stock === 0 ? (
                              <span className="stock-badge">Нет в наличии</span>
                            ) : (
                              item.total_stock
                            )}
                          </td>
                          <td data-label="Цена">{itemPriceRange(item)}</td>
                          <td data-label="Действия">
                            <div className="admin-row-actions">
                              <button
                                type="button"
                                className="admin-link-btn"
                                onClick={() => startEditItem(item)}
                                disabled={busy}
                              >
                                Изменить
                              </button>
                              <button
                                type="button"
                                className="admin-link-btn admin-link-btn--danger"
                                onClick={() => handleDeleteItem(item)}
                                disabled={busy}
                              >
                                Удалить
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!loading && items.length === 0 && (
                  <p className="admin-empty">Детали не найдены. Измените поиск или добавьте новую.</p>
                )}
              </div>
            </section>
          )}

          {tab === 'offers' && (
            <section className="admin-section">
              <div className="admin-toolbar">
                <h2>Предложения поставщиков</h2>
                <input
                  className="admin-search"
                  type="search"
                  placeholder="Деталь, артикул, поставщик, качество"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>

              <form className="admin-form panel" onSubmit={handleOfferSubmit}>
                <div className="admin-panel__head">
                  <h2>{editingOfferId ? 'Редактирование предложения' : 'Новое предложение'}</h2>
                  {editingOfferId && (
                    <button type="button" className="admin-link-btn" onClick={cancelEditOffer}>
                      Отмена
                    </button>
                  )}
                </div>

                <div className="admin-form__grid admin-form__grid--offer">
                  <label className="admin-field">
                    <span>Деталь</span>
                    <select
                      name="item_id"
                      value={offerForm.item_id}
                      onChange={handleOfferChange}
                      disabled={Boolean(editingOfferId)}
                    >
                      <option value="">Выберите деталь</option>
                      {itemOptions.map((item) => (
                        <option key={item.i_item_ID} value={String(item.i_item_ID)}>
                          {item.i_number} — {item.i_name}
                        </option>
                      ))}
                    </select>
                    <FieldError message={offerErrors.item_id} />
                  </label>

                  <label className="admin-field">
                    <span>Поставщик</span>
                    <select
                      name="provider_id"
                      value={offerForm.provider_id}
                      onChange={handleOfferChange}
                      disabled={Boolean(editingOfferId)}
                    >
                      <option value="">Выберите поставщика</option>
                      {providers.map((provider) => (
                        <option key={provider.p_user_ID} value={String(provider.p_user_ID)}>
                          {provider.p_name}
                        </option>
                      ))}
                    </select>
                    <FieldError message={offerErrors.provider_id} />
                  </label>

                  <label className="admin-field">
                    <span>Качество</span>
                    <select
                      name="quality_grade"
                      value={offerForm.quality_grade}
                      onChange={handleOfferChange}
                    >
                      {QUALITY_GRADES.map((grade) => (
                        <option key={grade} value={grade}>
                          {grade}
                        </option>
                      ))}
                    </select>
                    <FieldError message={offerErrors.quality_grade} />
                  </label>

                  <label className="admin-field">
                    <span>Цена, ₽</span>
                    <input
                      name="price"
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={offerForm.price}
                      onChange={handleOfferChange}
                    />
                    <FieldError message={offerErrors.price} />
                  </label>

                  <label className="admin-field">
                    <span>Наличие, шт</span>
                    <input
                      name="stock"
                      type="number"
                      min="0"
                      step="1"
                      value={offerForm.stock}
                      onChange={handleOfferChange}
                    />
                    <FieldError message={offerErrors.stock} />
                  </label>

                  <label className="admin-field">
                    <span>Срок, дней</span>
                    <input
                      name="delivery_days"
                      type="number"
                      min="1"
                      max="365"
                      step="1"
                      value={offerForm.delivery_days}
                      onChange={handleOfferChange}
                    />
                    <FieldError message={offerErrors.delivery_days} />
                  </label>
                </div>

                <div className="admin-form__footer">
                  <button type="submit" className="btn btn--primary admin-submit" disabled={busy}>
                    {editingOfferId ? 'Сохранить' : 'Добавить предложение'}
                  </button>
                  {editingOfferId && (
                    <span className="admin-hint">
                      Деталь и поставщик у существующего предложения не меняются.
                    </span>
                  )}
                </div>
              </form>

              <div className="admin-offers-note">
                Показано {offers.length} из {offerTotal}{' '}
                {pluralize(offerTotal, 'предложение', 'предложения', 'предложений')}.
                {offerTotal > offers.length && ' Уточните поиск, чтобы найти остальные.'}
              </div>

              <div className="panel">
                <div className="table-scroll">
                  <table className="data-table admin-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Деталь</th>
                        <th>Поставщик</th>
                        <th>Качество</th>
                        <th className="data-table__num">Цена</th>
                        <th className="data-table__num">Наличие</th>
                        <th className="data-table__num">Срок</th>
                        <th>Действия</th>
                      </tr>
                    </thead>
                    <tbody>
                      {offers.map((offer) => (
                        <tr key={offer.offer_id}>
                          <td data-label="ID">{offer.offer_id}</td>
                          <td data-label="Деталь">
                            <div className="cell-title">{offer.item_name}</div>
                            <div className="cell-sub">{offer.item_number}</div>
                          </td>
                          <td data-label="Поставщик">{offer.provider_name}</td>
                          <td data-label="Качество">
                            <span className={qualityClass(offer.quality_grade)}>
                              {offer.quality_grade}
                            </span>
                          </td>
                          <td data-label="Цена" className="data-table__num">
                            {formatPrice(offer.price)}
                          </td>
                          <td data-label="Наличие" className="data-table__num">
                            {offer.stock === 0 ? (
                              <span className="stock-badge">Нет в наличии</span>
                            ) : (
                              offer.stock
                            )}
                          </td>
                          <td data-label="Срок" className="data-table__num">
                            {offer.delivery_days} дн.
                          </td>
                          <td data-label="Действия">
                            <div className="admin-row-actions">
                              <button
                                type="button"
                                className="admin-link-btn"
                                onClick={() => startEditOffer(offer)}
                                disabled={busy}
                              >
                                Изменить
                              </button>
                              <button
                                type="button"
                                className="admin-link-btn admin-link-btn--danger"
                                onClick={() => handleDeleteOffer(offer)}
                                disabled={busy}
                              >
                                Удалить
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!loading && offers.length === 0 && (
                  <p className="admin-empty">Предложения не найдены. Измените поиск или добавьте новое.</p>
                )}
              </div>
            </section>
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
