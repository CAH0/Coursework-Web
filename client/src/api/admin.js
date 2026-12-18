import api from './axios';

const unwrap = (response) => response.data.data;

export function getAdminStats() {
  return api.get('/admin/stats').then(unwrap);
}

export function getAdminUsers(search) {
  return api.get('/admin/users', { params: { search } }).then(unwrap);
}

export function updateUserRole(userId, role) {
  return api.patch(`/admin/users/${userId}/role`, { role }).then(unwrap);
}

export function getAdminOrders() {
  return api.get('/admin/orders').then(unwrap);
}

export function updateOrderStatus(orderId, status) {
  return api.patch(`/admin/orders/${orderId}/status`, { status }).then(unwrap);
}

export function getAdminItems(search) {
  return api.get('/admin/items', { params: { search } }).then(unwrap);
}

export function createAdminItem(payload) {
  return api.post('/admin/items', payload).then(unwrap);
}

export function updateAdminItem(itemId, payload) {
  return api.patch(`/admin/items/${itemId}`, payload).then(unwrap);
}

export function deleteAdminItem(itemId) {
  return api.delete(`/admin/items/${itemId}`).then(unwrap);
}

export function getAdminOffers(params) {
  return api.get('/admin/offers', { params }).then((response) => ({
    items: response.data.data,
    total: response.data.total || 0
  }));
}

export function createAdminOffer(payload) {
  return api.post('/admin/offers', payload).then(unwrap);
}

export function updateAdminOffer(offerId, payload) {
  return api.patch(`/admin/offers/${offerId}`, payload).then(unwrap);
}

export function deleteAdminOffer(offerId) {
  return api.delete(`/admin/offers/${offerId}`).then(unwrap);
}
