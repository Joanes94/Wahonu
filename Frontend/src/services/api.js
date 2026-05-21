import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

// ── REQUEST INTERCEPTOR ──────────────────────────────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('wahonu_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// ── RESPONSE INTERCEPTOR ─────────────────────────────────────────────────
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;

    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refreshToken = localStorage.getItem('wahonu_refresh_token');

      if (refreshToken) {
        try {
          const res = await axios.post(`${BASE_URL}/auth/refresh-token`, { refreshToken });
          const { accessToken, refreshToken: newRefresh } = res.data.data;
          localStorage.setItem('wahonu_token', accessToken);
          localStorage.setItem('wahonu_refresh_token', newRefresh);
          original.headers.Authorization = `Bearer ${accessToken}`;
          return api(original);
        } catch {
          localStorage.removeItem('wahonu_token');
          localStorage.removeItem('wahonu_refresh_token');
          window.location.href = '/login';
        }
      }
    }

    return Promise.reject(error);
  }
);

// ── AUTH ──────────────────────────────────────────────────────────────────
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  changePassword: (data) => api.put('/auth/change-password', data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, data) => api.put(`/auth/reset-password/${token}`, data),
  deleteAccount: (password) => api.delete('/auth/account', { data: { password } }),
};

// ── SHOPS ─────────────────────────────────────────────────────────────────
export const shopAPI = {
  getShops: (params) => api.get('/shops', { params }),
  getShop: (idOrSlug) => api.get(`/shops/${idOrSlug}`),
  getMyShops: () => api.get('/shops/vendor/my-shops'),
  createShop: (data) => api.post('/shops', data),
  updateShop: (id, data) => api.put(`/shops/${id}`, data),
  updateLogo: (id, formData) => api.put(`/shops/${id}/logo`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  updateBanner: (id, formData) => api.put(`/shops/${id}/banner`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  deleteShop: (id) => api.delete(`/shops/${id}`),
};

// ── PRODUCTS ──────────────────────────────────────────────────────────────
export const productAPI = {
  getProducts: (params) => api.get('/products', { params }),
  getProduct: (id) => api.get(`/products/${id}`),
  getShopProducts: (shopId, params) => api.get(`/shops/${shopId}/products`, { params }),
  getMyProducts: (params) => api.get('/products/vendor/my-products', { params }),
  createProduct: (formData) => api.post('/products', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  updateProduct: (id, formData) => api.put(`/products/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  deleteProduct: (id) => api.delete(`/products/${id}`),
};

// ── ADMIN ─────────────────────────────────────────────────────────────────
export const adminAPI = {
  getDashboard: () => api.get('/admin/dashboard'),
  getUsers: (params) => api.get('/admin/users', { params }),
  getUser: (id) => api.get(`/admin/users/${id}`),
  toggleActive: (id) => api.patch(`/admin/users/${id}/toggle-active`),
  suspendUser: (id, data) => api.patch(`/admin/users/${id}/suspend`, data),
  unsuspendUser: (id) => api.patch(`/admin/users/${id}/unsuspend`),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  toggleShop: (shopId, data) => api.patch(`/admin/shops/${shopId}/toggle`, data),
};

// ── NOTIFICATIONS ───────────────────────────────────────────────────────
export const notificationAPI = {
  getAll:       (params) => api.get('/notifications', { params }),
  getUnread:    ()       => api.get('/notifications/unread-count'),
  markRead:     (id)     => api.patch(`/notifications/${id}/read`),
  markAllRead:  ()       => api.patch('/notifications/read-all'),
  delete:       (id)     => api.delete(`/notifications/${id}`),
  clearAll:     ()       => api.delete('/notifications/clear'),
};

export default api;

// ── ORDERS ────────────────────────────────────────────────────────────────
export const orderAPI = {
  validateCart:    (items)        => api.post('/orders/validate-cart', { items }),
  createOrder:     (data)         => api.post('/orders', data),
  getMyOrders:     (params)       => api.get('/orders/my-orders', { params }),
  getShopOrders:   (params)       => api.get('/orders/shop-orders', { params }),
  getOrder:        (id)           => api.get(`/orders/${id}`),
  updateStatus:    (id, status)   => api.patch(`/orders/${id}/status`, { status }),
  getAllOrders:     (params)       => api.get('/orders', { params }),
};

// ── MESSAGES ──────────────────────────────────────────────────────────────
export const messageAPI = {
  getOrCreateConversation: (vendor_id, shop_id) =>
    api.post('/messages/conversations', { vendor_id, shop_id }),
  vendorInitConversation: (client_id, shop_id) =>
    api.post('/messages/conversations/vendor-init', { client_id, shop_id }),
  getConversations: ()             => api.get('/messages/conversations'),
  getMessages: (convId, params)    => api.get(`/messages/conversations/${convId}/messages`, { params }),
  sendMessage: (convId, formData)  => api.post(`/messages/conversations/${convId}/messages`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  getUnreadCount: ()               => api.get('/messages/unread-count'),
  getOrCreate: (data)              => api.post('/messages/conversations', data),
};
