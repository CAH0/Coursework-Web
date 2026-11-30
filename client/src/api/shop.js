import api from './axios';

const unwrap = (response) => response.data.data;

export function getBrands() {
  return api.get('/shop/brands').then(unwrap);
}

export function getModels(brandId) {
  return api.get('/shop/models', { params: { brandId } }).then(unwrap);
}

export function getCategories() {
  return api.get('/shop/categories').then(unwrap);
}

export function getItems(params) {
  return api.get('/shop/items', { params }).then((response) => ({
    items: response.data.data,
    total: response.data.total || 0
  }));
}

export function getItem(itemId) {
  return api.get(`/shop/items/${itemId}`).then(unwrap);
}

export function getCart() {
  return api.get('/shop/cart').then(unwrap);
}

export function addToCart(offerId, quantity) {
  return api
    .post('/shop/cart', { offer_id: offerId, quantity: quantity || 1 })
    .then(unwrap);
}

export function updateCartItem(cartItemId, quantity) {
  return api.patch(`/shop/cart/${cartItemId}`, { quantity }).then(unwrap);
}

export function removeCartItem(cartItemId) {
  return api.delete(`/shop/cart/${cartItemId}`).then(unwrap);
}

export function clearCart() {
  return api.delete('/shop/cart').then(unwrap);
}

export function createOrder() {
  return api.post('/shop/orders').then(unwrap);
}

export function getOrders() {
  return api.get('/shop/orders').then(unwrap);
}

export function getProviders() {
  return api.get('/shop/providers').then(unwrap);
}

export function getDeliveries() {
  return api.get('/shop/deliveries').then(unwrap);
}

export function getPriceHistory(itemId) {
  return api.get(`/shop/price-history/${itemId}`).then(unwrap);
}
