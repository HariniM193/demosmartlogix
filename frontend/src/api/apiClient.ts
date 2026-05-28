import axios from 'axios'
import type { InternalAxiosRequestConfig } from 'axios'

const apiClient = axios.create({
  baseURL: '/',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

// Inject JWT Bearer token on every outgoing request
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('sl_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// 401 = session expired / invalid token → force re-login
// 403 = authenticated but insufficient role → let the component show an inline message
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    if (status === 401) {
      localStorage.removeItem('sl_token')
      localStorage.removeItem('sl_user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default apiClient

// Convenience service path constants matching gateway routing table
export const PATHS = {
  AUTH:             '/api/auth',
  MANAGER:          '/manager-service/api',
  PRICING:          '/pricingrule-service/api',
  MANIFEST:         '/manifest-service/api/v1',
  DRIVER:           '/driver-service/api/v1',
  CARRIER_ADAPTER:  '/carrieradapter-service/api',   // Notification hub
  CARRIER:          '/carrier-service/api',
  REPORTING:        '/reporting-service/api',
}
