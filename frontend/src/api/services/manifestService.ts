import apiClient from '../apiClient'
import type { AxiosResponse } from 'axios'

const BASE = '/manifest-service/api/v1/manifests'

export const manifestService = {
  // Search with optional filters: { status, driverId, date }
  search: (params: Record<string, any> = {}): Promise<AxiosResponse<any>> => apiClient.get(`${BASE}/search`, { params }),

  getById: (id: string | number): Promise<AxiosResponse<any>> => apiClient.get(`${BASE}/${id}`),

  // body: ManifestRequestDTO { depotId, vehicleId, driverId, scheduledDate,
  //   maxCapacityKg, orders: [{ fulfillmentId, lat, lng, weight, deliveryWindowStart }] }
  generate: (body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.post(`${BASE}/generate`, body),

  dispatch: (id: string | number): Promise<AxiosResponse<any>> => apiClient.post(`${BASE}/${id}/dispatch`),

  startTrip: (id: string | number): Promise<AxiosResponse<any>> => apiClient.post(`${BASE}/${id}/start-trip`),

  // fulfillmentId passed as query param
  completeStop: (manifestId: string | number, fulfillmentId: string): Promise<AxiosResponse<any>> =>
    apiClient.patch(`${BASE}/${manifestId}/complete-stop`, null, { params: { fulfillmentId } }),

  // stops: List<StopDTO>
  overrideStops: (id: string | number, stops: any[]): Promise<AxiosResponse<any>> => apiClient.put(`${BASE}/${id}/override`, stops),

  cancel: (id: string | number): Promise<AxiosResponse<any>> => apiClient.post(`${BASE}/${id}/cancel`),

  // body: { vehicleId?, driverId?, scheduledDate? } — only allowed before DISPATCHED
  updateDetails: (id: string | number, body: Record<string, any>): Promise<AxiosResponse<any>> =>
    apiClient.patch(`${BASE}/${id}/details`, body),

  getByStatus: (status: string): Promise<AxiosResponse<any>> => apiClient.get(`${BASE}/status/${status}`),

  deleteManifest: (id: string | number): Promise<AxiosResponse<any>> => apiClient.delete(`${BASE}/${id}`),

  exportPdf: (id: string | number): Promise<AxiosResponse<any>> =>
    apiClient.get(`${BASE}/${id}/export-pdf`, { responseType: 'arraybuffer' }),
}
