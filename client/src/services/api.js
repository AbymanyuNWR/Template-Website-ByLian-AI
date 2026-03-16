// ============================================================
// ByLian AI – Axios API Service
// Interceptors untuk automatic token refresh dan global error handling
// Semua API call melalui file ini
// ============================================================

import axios from 'axios';
import toast from 'react-hot-toast';
import useStore from '../store';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Buat instance Axios
const api = axios.create({
  baseURL: `${BASE_URL}/api/v1`,
  withCredentials: true, // Kirim httpOnly cookies otomatis
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ── REQUEST INTERCEPTOR ─────────────────────────────────────
api.interceptors.request.use(
  (config) => {
    // Tambahkan socket ID di header jika ada (untuk AI streaming)
    const socketId = useStore.getState()._socketId;
    if (socketId) {
      config.headers['X-Socket-Id'] = socketId;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Track apakah sedang refresh token (cegah multiple refresh)
let isRefreshing = false;
let failedQueue = [];

function processQueue(error, token = null) {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
}

// ── RESPONSE INTERCEPTOR ─────────────────────────────────────
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Jika 401 dan belum pernah retry
    if (error.response?.status === 401 && !originalRequest._retry) {
      const errorCode = error.response.data?.code;

      // Jika session expired (bukan karena credential salah)
      if (errorCode !== 'INVALID_CREDENTIALS' && errorCode !== 'USER_NOT_FOUND') {
        if (isRefreshing) {
          // Antri request yang gagal selama refresh berlangsung
          return new Promise((resolve, reject) => {
            failedQueue.push({ resolve, reject });
          })
            .then(() => api(originalRequest))
            .catch((err) => Promise.reject(err));
        }

        originalRequest._retry = true;
        isRefreshing = true;

        try {
          // Backend auto-handle refresh via middleware
          // Jika server.js refresh berhasil, response mengandung cookie baru
          // Cukup retry request original
          await axios.post(`${BASE_URL}/api/v1/auth/refresh`, {}, { withCredentials: true });
          processQueue(null);
          return api(originalRequest);
        } catch (refreshError) {
          processQueue(refreshError, null);
          
          // Refresh gagal – logout user
          const store = useStore.getState();
          store.clearUser();
          
          // Redirect ke login
          window.location.href = '/login?reason=session_expired';
          return Promise.reject(refreshError);
        } finally {
          isRefreshing = false;
        }
      }
    }

    // Handle error responses
    const errorMessage = error.response?.data?.message;
    const errorCode = error.response?.data?.code;

    // Tampilkan toast untuk error tertentu
    if (error.response?.status === 402 && errorCode === 'CREDIT_INSUFFICIENT') {
      toast.error('Kredit Anda habis. Silakan beli credit untuk melanjutkan.', {
        duration: 5000,
        id: 'credit-insufficient-toast',
      });
    } else if (error.response?.status === 429) {
      toast.error('Terlalu banyak permintaan. Silakan tunggu sebentar.', {
        duration: 3000,
        id: 'rate-limit-toast',
      });
    } else if (error.response?.status >= 500) {
      toast.error('Terjadi kesalahan server. Silakan coba lagi nanti.', {
        duration: 4000,
        id: 'server-error-toast',
      });
    }

    return Promise.reject({
      message: errorMessage || 'Terjadi kesalahan tidak diketahui',
      code: errorCode,
      status: error.response?.status,
      errors: error.response?.data?.errors,
      original: error,
    });
  }
);

// ── API Service Methods ───────────────────────────────────────

// Auth
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (data) => api.post('/auth/reset-password', data),
};

// AI
export const aiAPI = {
  chat: (data) => api.post('/ai/chat', data),
  generate: (data) => api.post('/ai/generate', data),
  generateImage: (data) => api.post('/ai/image', data),
  getHistory: (params) => api.get('/ai/history', { params }),
  getThread: (threadId) => api.get(`/ai/chat/${threadId}`),
  deleteThread: (threadId) => api.delete(`/ai/chat/${threadId}`),
  shareThread: (threadId) => api.post(`/ai/chat/${threadId}/share`),
};

// Billing
export const billingAPI = {
  getPlans: () => api.get('/billing/plans'),
  createCheckout: (planId) => api.post('/billing/checkout', { planId }),
  getSubscriptions: (params) => api.get('/billing/subscriptions', { params }),
  getUsageStats: (period) => api.get('/billing/usage', { params: { period } }),
};

// Refund
export const refundAPI = {
  checkEligibility: (subscriptionId) => api.get(`/refund/eligibility/${subscriptionId}`),
  createRequest: (data) => api.post('/refund', data),
  getRefunds: (params) => api.get('/refund', { params }),
  getDetail: (id) => api.get(`/refund/${id}`),
};

// Admin
export const adminAPI = {
  listRefunds: (params) => api.get('/refund/admin/list', { params }),
  approveRefund: (id, data) => api.put(`/refund/admin/${id}/approve`, data),
  rejectRefund: (id, data) => api.put(`/refund/admin/${id}/reject`, data),
};

export default api;
