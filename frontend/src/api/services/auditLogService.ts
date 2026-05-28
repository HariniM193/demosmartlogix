import apiClient from '../apiClient'
import type { AxiosResponse } from 'axios'

const BASE = '/carrieradapter-service/api/audit-logs'

export const auditLogService = {
  /** Get all audit logs (newest first). Optional filters: action, resourceType, userId. */
  getAll: (params?: { action?: string; resourceType?: string; userId?: number }): Promise<AxiosResponse<any[]>> =>
    apiClient.get(BASE, { params }),
}
