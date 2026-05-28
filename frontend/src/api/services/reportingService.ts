import apiClient from '../apiClient'
import type { AxiosResponse } from 'axios'

const REPORTS = '/reporting-service/api/reports'
const KPIS    = '/reporting-service/api/kpis'
const AUDITS  = '/reporting-service/api/audit-packages'

export const reportingService = {
  // KPIs
  getAllKpis: (): Promise<AxiosResponse<any>> => apiClient.get(KPIS),
  getKpi: (id: string | number): Promise<AxiosResponse<any>> => apiClient.get(`${KPIS}/${id}`),
  // body: KpiRequestDTO { name, definition, target, currentValue, reportingPeriod }
  createKpi: (body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.post(KPIS, body),
  updateKpi: (id: string | number, body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.put(`${KPIS}/${id}`, body),
  deleteKpi: (id: string | number): Promise<AxiosResponse<any>> => apiClient.delete(`${KPIS}/${id}`),
  // Returns AnalyticsDTO { totalManifests, completedManifests, successRate,
  //   totalDistanceCovered, manifestsByStatus }
  getDynamicSummary: (): Promise<AxiosResponse<any>> => apiClient.get(`${KPIS}/dynamic-summary`),

  // Reports
  getAllReports: (): Promise<AxiosResponse<any>> => apiClient.get(REPORTS),
  getReport: (id: string | number): Promise<AxiosResponse<any>> => apiClient.get(`${REPORTS}/${id}`),
  createReport: (body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.post(REPORTS, body),
  // Returns byte[] — use arraybuffer responseType
  exportKpiPdf: (): Promise<AxiosResponse<any>> =>
    apiClient.get(`${REPORTS}/export/kpi-summary`, { responseType: 'arraybuffer' }),
  exportDriverPdf: (driverId: string): Promise<AxiosResponse<any>> =>
    apiClient.get(`${REPORTS}/export/driver/${driverId}`, { responseType: 'arraybuffer' }),
  exportAnalyticsPdf: (): Promise<AxiosResponse<any>> =>
    apiClient.get(`${REPORTS}/export/analytics`, { responseType: 'arraybuffer' }),
  getDriverPerformance: (driverId: string): Promise<AxiosResponse<any>> =>
    apiClient.get(`${REPORTS}/dynamic/driver/${driverId}`),

  // Audit Packages
  // body: AuditPackageRequestDTO { periodStart, periodEnd, contentsJson, generatedAt, packageUri }
  getAllAuditPackages: (): Promise<AxiosResponse<any>> => apiClient.get(AUDITS),
  getAuditPackage: (id: string | number): Promise<AxiosResponse<any>> => apiClient.get(`${AUDITS}/${id}`),
  createAuditPackage: (body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.post(AUDITS, body),
  // ADMIN only
  deleteAuditPackage: (id: string | number): Promise<AxiosResponse<any>> => apiClient.delete(`${AUDITS}/${id}`),
}
