import axios from 'axios';
 
const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
});
 
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('agri_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
 
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      const isAuthRoute = err.config?.url?.includes('/auth/');
      if (!isAuthRoute && window.location.pathname !== '/login') {
        localStorage.removeItem('agri_token');
        localStorage.removeItem('agri_user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);
 
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/password', data),
};
 
export const farmsAPI = {
  getAll: () => api.get('/farms'),
  create: (data) => api.post('/farms', data),
  get: (id) => api.get(`/farms/${id}`),
  update: (id, data) => api.put(`/farms/${id}`, data),
  addMember: (id, data) => api.post(`/farms/${id}/members`, data),
  getDashboard: (id) => api.get(`/farms/${id}/dashboard`),
};
 
export const fieldsAPI = {
  getAll: (farmId) => api.get(`/farms/${farmId}/fields`),
  create: (farmId, data) => api.post(`/farms/${farmId}/fields`, data),
  update: (farmId, id, data) => api.put(`/farms/${farmId}/fields/${id}`, data),
  delete: (farmId, id) => api.delete(`/farms/${farmId}/fields/${id}`),
};
 
export const cropsAPI = {
  getAll: (farmId, params) => api.get(`/farms/${farmId}/crops`, { params }),
  create: (farmId, data) => api.post(`/farms/${farmId}/crops`, data),
  update: (farmId, id, data) => api.put(`/farms/${farmId}/crops/${id}`, data),
  delete: (farmId, id) => api.delete(`/farms/${farmId}/crops/${id}`),
  getStats: (farmId) => api.get(`/farms/${farmId}/crops/stats`),
};
 
export const tasksAPI = {
  getAll: (farmId, params) => api.get(`/farms/${farmId}/tasks`, { params }),
  create: (farmId, data) => api.post(`/farms/${farmId}/tasks`, data),
  update: (farmId, id, data) => api.put(`/farms/${farmId}/tasks/${id}`, data),
  delete: (farmId, id) => api.delete(`/farms/${farmId}/tasks/${id}`),
};
 
export const labourAPI = {
  getAttendance: (farmId, params) => api.get(`/farms/${farmId}/attendance`, { params }),
  markAttendance: (farmId, data) => api.post(`/farms/${farmId}/attendance`, data),
  bulkMark: (farmId, data) => api.post(`/farms/${farmId}/attendance/bulk`, data),
  getWages: (farmId, params) => api.get(`/farms/${farmId}/wages`, { params }),
};
 
export const financeAPI = {
  getAll: (farmId, params) => api.get(`/farms/${farmId}/finance`, { params }),
  create: (farmId, data) => api.post(`/farms/${farmId}/finance`, data),
  update: (farmId, id, data) => api.put(`/farms/${farmId}/finance/${id}`, data),
  delete: (farmId, id) => api.delete(`/farms/${farmId}/finance/${id}`),
  getSummary: (farmId) => api.get(`/farms/${farmId}/finance/summary`),
};
 
export const livestockAPI = {
  getAll: (farmId, params) => api.get(`/farms/${farmId}/livestock`, { params }),
  create: (farmId, data) => api.post(`/farms/${farmId}/livestock`, data),
  update: (farmId, id, data) => api.put(`/farms/${farmId}/livestock/${id}`, data),
  delete: (farmId, id) => api.delete(`/farms/${farmId}/livestock/${id}`),
  getSummary: (farmId) => api.get(`/farms/${farmId}/livestock/summary`),
  getHealth: (farmId, id) => api.get(`/farms/${farmId}/livestock/${id}/health`),
  addHealth: (farmId, id, data) => api.post(`/farms/${farmId}/livestock/${id}/health`, data),
  addProduction: (farmId, data) => api.post(`/farms/${farmId}/livestock/production`, data),
  getProductionStats: (farmId) => api.get(`/farms/${farmId}/livestock/production/stats`),
};
 
export const inventoryAPI = {
  getAll: (farmId, params) => api.get(`/farms/${farmId}/inventory`, { params }),
  create: (farmId, data) => api.post(`/farms/${farmId}/inventory`, data),
  updateStock: (farmId, id, data) => api.put(`/farms/${farmId}/inventory/${id}/stock`, data),
  getAlerts: (farmId) => api.get(`/farms/${farmId}/inventory/alerts`),
};
 
export const marketAPI = {
  getListings: (params) => api.get('/marketplace', { params }),
  create: (data) => api.post('/marketplace', data),
  update: (id, data) => api.put(`/marketplace/${id}`, data),
  delete: (id) => api.delete(`/marketplace/${id}`),
  placeOrder: (id, data) => api.post(`/marketplace/${id}/order`, data),
  getMyOrders: (params) => api.get('/marketplace/orders', { params }),
  updateOrderStatus: (id, data) => api.put(`/marketplace/orders/${id}`, data),
};
 
export const advisoryAPI = {
  getWeather: (farmId) => api.get(`/farms/${farmId}/weather`),
  getAlerts: (farmId) => api.get(`/farms/${farmId}/weather/alerts`),
  askAI: (farmId, data) => api.post(`/farms/${farmId}/advisory`, data),
  getHistory: (farmId) => api.get(`/farms/${farmId}/advisory/history`),
};
 
export const notificationsAPI = {
  getAll: () => api.get('/notifications'),
  markRead: (id) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
};
 
export default api;
