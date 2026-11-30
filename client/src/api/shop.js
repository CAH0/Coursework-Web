import api from './axios';

export function getItems() {
  return api.get('/shop/items').then((response) => response.data.items);
}

export function getProviders() {
  return api.get('/shop/providers').then((response) => response.data.providers);
}

export function getDeliveries() {
  return api.get('/shop/deliveries').then((response) => response.data.deliveries);
}

export function getPriceHistory(itemId) {
  return api
    .get(`/shop/price-history/${itemId}`)
    .then((response) => response.data.history);
}
