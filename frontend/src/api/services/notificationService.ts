import apiClient from '../apiClient'
import type { AxiosResponse } from 'axios'

const BASE = '/carrieradapter-service/api/notifications'

export const notificationService = {
  /** Get unread notifications for a role (poll every ~30s). */
  getUnread: (role: string): Promise<AxiosResponse<any[]>> =>
    apiClient.get(`${BASE}/unread`, { params: { role } }),

  /** Unread count only — lightweight badge poll. */
  getUnreadCount: (role: string): Promise<AxiosResponse<{ unread: number }>> =>
    apiClient.get(`${BASE}/count`, { params: { role } }),

  /** Full notification history for a role. */
  getAll: (role?: string): Promise<AxiosResponse<any[]>> =>
    apiClient.get(BASE, role ? { params: { role } } : undefined),

  /** Mark a single notification as read. */
  markRead: (id: number | string): Promise<AxiosResponse<any>> =>
    apiClient.patch(`${BASE}/${id}/read`),

  /** Mark all notifications as read for a role. */
  markAllRead: (role: string): Promise<AxiosResponse<void>> =>
    apiClient.post(`${BASE}/mark-all-read`, null, { params: { role } }),
}
