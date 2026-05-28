import apiClient from '../apiClient'
import type { AxiosResponse } from 'axios'

const POD        = '/driver-service/api/v1/driver/pod'
const EVENTS     = '/driver-service/api/v1/driver/events'
const EXCEPTIONS = '/driver-service/api/v1/driver/exceptions'

export const driverService = {
  // POD
  // body: PodSubmissionRequest { fulfillmentId, driverId, photoUris[], signatureUri,
  //   quantityDelivered, notes, location: { latitude, longitude, address }, metadata }
  submitPod: (body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.post(POD, body),

  getPodByFulfillment: (fulfillmentId: string): Promise<AxiosResponse<any>> => apiClient.get(`${POD}/fulfillment/${fulfillmentId}`),

  verifyPod: (podId: string | number): Promise<AxiosResponse<any>> => apiClient.get(`${POD}/${podId}/verify`),

  // Tracking events
  // type: EventType enum value (e.g. PICKUP, DELIVERED, FAILED_ATTEMPT …)
  recordEvent: (fulfillmentId: string, type: string, body: Record<string, any> = {}): Promise<AxiosResponse<any>> =>
    apiClient.post(`${EVENTS}/${fulfillmentId}`, body, { params: { type } }),

  getEventHistory: (fulfillmentId: string): Promise<AxiosResponse<any>> => apiClient.get(`${EVENTS}/${fulfillmentId}/history`),

  // body: List<TrackingEventRequest>
  syncOfflineEvents: (syncId: string, body: any[]): Promise<AxiosResponse<any>> =>
    apiClient.post(`${EVENTS}/sync`, body, { headers: { 'X-Sync-ID': syncId } }),

  // Exceptions
  // body: ExceptionReportRequest { fulfillmentId, driverId, reasonCode, details }
  reportException: (body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.post(`${EXCEPTIONS}/report`, body),

  getOpenExceptions: (): Promise<AxiosResponse<any>> => apiClient.get(`${EXCEPTIONS}/open`),

  getEscalatedExceptions: (): Promise<AxiosResponse<any>> => apiClient.get(`${EXCEPTIONS}/escalated`),

  // Returns all exceptions raised by a specific driver (DRIVER role)
  getMyExceptions: (driverId: string): Promise<AxiosResponse<any>> =>
    apiClient.get(`${EXCEPTIONS}/my-exceptions`, { params: { driverId } }),

  getExceptionsByFulfillment: (fulfillmentId: string): Promise<AxiosResponse<any>> =>
    apiClient.get(`${EXCEPTIONS}/fulfillment/${fulfillmentId}`),

  getReasonCodes: (): Promise<AxiosResponse<any>> => apiClient.get(`${EXCEPTIONS}/reasons`),

  resolveException: (exceptionId: string | number, notes: string): Promise<AxiosResponse<any>> =>
    apiClient.patch(`${EXCEPTIONS}/${exceptionId}/resolve`, null, { params: { notes } }),

  escalateException: (exceptionId: string | number): Promise<AxiosResponse<any>> =>
    apiClient.patch(`${EXCEPTIONS}/${exceptionId}/escalate`),
}
