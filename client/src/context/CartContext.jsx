import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from 'react';

import {
  addToCart as apiAddToCart,
  clearCart as apiClearCart,
  createOrder,
  getCart,
  removeCartItem as apiRemoveCartItem,
  updateCartItem as apiUpdateCartItem
} from '../api/shop';
import { useAuth } from './AuthContext';

const EMPTY_CART = { items: [], total: 0 };
const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);

  const applyCart = useCallback((data) => {
    if (data && Array.isArray(data.items)) {
      setCart({ items: data.items, total: Number(data.total) || 0 });
    } else {
      setCart(EMPTY_CART);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    if (!user) {
      setCart(EMPTY_CART);
      return null;
    }

    setLoading(true);

    try {
      const data = await getCart();
      applyCart(data);
      return data;
    } catch (error) {
      return null;
    } finally {
      setLoading(false);
    }
  }, [user, applyCart]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = useCallback(
    async (offerId, quantity) => {
      const data = await apiAddToCart(offerId, quantity);
      applyCart(data);
      return data;
    },
    [applyCart]
  );

  const updateQuantity = useCallback(
    async (cartItemId, quantity) => {
      const data = await apiUpdateCartItem(cartItemId, quantity);
      applyCart(data);
      return data;
    },
    [applyCart]
  );

  const removeItem = useCallback(
    async (cartItemId) => {
      const data = await apiRemoveCartItem(cartItemId);
      applyCart(data);
      return data;
    },
    [applyCart]
  );

  const clearCart = useCallback(async () => {
    const data = await apiClearCart();
    applyCart(data);
    return data;
  }, [applyCart]);

  const checkout = useCallback(async () => {
    const order = await createOrder();
    setCart(EMPTY_CART);
    return order;
  }, []);

  const count = useMemo(
    () => cart.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0),
    [cart]
  );

  const value = useMemo(
    () => ({
      cart,
      count,
      loading,
      refreshCart,
      addToCart,
      updateQuantity,
      removeItem,
      clearCart,
      checkout
    }),
    [
      cart,
      count,
      loading,
      refreshCart,
      addToCart,
      updateQuantity,
      removeItem,
      clearCart,
      checkout
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error('useCart должен использоваться внутри CartProvider.');
  }

  return context;
}
