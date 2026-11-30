import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { getApiMessage } from '../api/errors';
import { CartIcon } from '../components/icons';
import Navbar from '../components/Navbar';
import { qualityClass } from '../constants/quality';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatPrice, pluralize } from '../utils/format';

export default function Cart() {
  const { cart, loading, updateQuantity, removeItem, checkout } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [busyId, setBusyId] = useState(null);
  const [checkingOut, setCheckingOut] = useState(false);

  async function changeQuantity(item, nextQuantity) {
    if (nextQuantity < 1) {
      return;
    }

    setBusyId(item.cart_item_id);

    try {
      await updateQuantity(item.cart_item_id, nextQuantity);
    } catch (error) {
      showToast(getApiMessage(error, 'Не удалось изменить количество.'), {
        type: 'error'
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(item) {
    setBusyId(item.cart_item_id);

    try {
      await removeItem(item.cart_item_id);
      showToast('Позиция удалена из корзины.', { type: 'info' });
    } catch (error) {
      showToast(getApiMessage(error, 'Не удалось удалить позицию.'), {
        type: 'error'
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleCheckout() {
    setCheckingOut(true);

    try {
      await checkout();
      showToast('Заказ оформлен.', { type: 'success' });
      navigate('/orders');
    } catch (error) {
      showToast(getApiMessage(error, 'Не удалось оформить заказ.'), {
        type: 'error'
      });
    } finally {
      setCheckingOut(false);
    }
  }

  const isEmpty = cart.items.length === 0;

  return (
    <div className="app-shell">
      <Navbar />

      <main className="dashboard">
        <div className="dashboard__inner">
          <header className="page-header">
            <div>
              <span className="page-header__eyebrow">Покупка</span>
              <h1>Корзина</h1>
              <p>Выбранные предложения поставщиков.</p>
            </div>
            {!isEmpty && (
              <div className="page-header__tools">
                <span className="count-chip">{cart.items.length}</span>
              </div>
            )}
          </header>

          {loading && isEmpty && (
            <div className="state-card">
              <p>Загружаем корзину…</p>
            </div>
          )}

          {!loading && isEmpty && (
            <div className="state-card">
              <span className="state-card__icon" aria-hidden="true">
                <CartIcon />
              </span>
              <h3>Корзина пуста</h3>
              <p>Добавьте запчасти из каталога — они появятся здесь.</p>
              <Link to="/" className="btn btn--primary">
                В каталог
              </Link>
            </div>
          )}

          {!isEmpty && (
            <div className="cart-layout">
              <section className="panel cart-panel" aria-label="Позиции корзины">
                <div className="cart-list">
                  {cart.items.map((item) => (
                    <div className="cart-item" key={item.cart_item_id}>
                      <div className="cart-item__main">
                        <Link className="cart-item__title" to={`/items/${item.item.i_item_ID}`}>
                          {item.item.i_name}
                        </Link>
                        <div className="cart-item__sub">
                          <span>{item.item.i_number}</span>
                          <span className="cart-item__dot" aria-hidden="true" />
                          <span>{item.offer.provider_name}</span>
                          <span className={qualityClass(item.offer.quality_grade)}>
                            {item.offer.quality_grade}
                          </span>
                        </div>
                      </div>

                      <div className="cart-item__price">{formatPrice(item.offer.price)}</div>

                      <div className="qty-control">
                        <button
                          type="button"
                          onClick={() => changeQuantity(item, item.quantity - 1)}
                          disabled={busyId === item.cart_item_id || item.quantity <= 1}
                          aria-label="Уменьшить количество"
                        >
                          −
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => changeQuantity(item, item.quantity + 1)}
                          disabled={busyId === item.cart_item_id || item.quantity >= 999}
                          aria-label="Увеличить количество"
                        >
                          +
                        </button>
                      </div>

                      <div className="cart-item__subtotal">{formatPrice(item.subtotal)}</div>

                      <button
                        type="button"
                        className="cart-item__remove"
                        onClick={() => handleRemove(item)}
                        disabled={busyId === item.cart_item_id}
                        aria-label="Удалить позицию"
                      >
                        Удалить
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              <aside className="panel cart-summary" aria-label="Итог заказа">
                <h2>Итого</h2>
                <div className="cart-summary__row">
                  <span>
                    {cart.items.length}{' '}
                    {pluralize(cart.items.length, 'позиция', 'позиции', 'позиций')}
                  </span>
                  <span>{formatPrice(cart.total)}</span>
                </div>
                <div className="cart-summary__total">
                  <span>К оплате</span>
                  <strong>{formatPrice(cart.total)}</strong>
                </div>
                <button
                  type="button"
                  className="btn btn--primary btn--block"
                  onClick={handleCheckout}
                  disabled={checkingOut}
                >
                  {checkingOut ? 'Оформляем…' : 'Оформить заказ'}
                </button>
                <Link to="/" className="cart-summary__continue">
                  Продолжить покупки
                </Link>
              </aside>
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
