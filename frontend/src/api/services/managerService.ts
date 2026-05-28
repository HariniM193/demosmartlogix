import apiClient from '../apiClient'
import type { AxiosResponse } from 'axios'

const DEPOTS       = '/manager-service/api/depots'
const FULFILLMENTS = '/manager-service/api/fulfillments'
const MERCHANTS    = '/manager-service/api/merchants'
const ZONES        = '/manager-service/api/service-zones'
const V1           = '/manager-service/api/v1'

// ── TypeScript interfaces for the v1 ingestion pipeline ────────────────────────

export interface ZoneCheckResult {
  inZone: boolean
  outcomeCode: 'IN_ZONE' | 'OUT_OF_ZONE' | 'CAPACITY_EXCEEDED' | 'INACTIVE_ZONE'
  message: string
  zoneId:   string | null
  zoneName: string | null
  timeZone: string | null
  availableServiceLevels: string[]
  maxWeightKg: number | null
  remainingCapacity: number | null
}

export interface IngestPayload {
  orderId:              string
  merchantId:           number
  serviceLevel:         string
  packageWeightKg:      number
  packageVolumeM3?:     number | null
  dimensionsJson?:      string | null
  deliveryWindowStart?: string | null
  deliveryWindowEnd?:   string | null
  deliveryAddress?:     string | null
  deliveryPostalCode?:  string | null
  deliveryLat?:         number | null
  deliveryLon?:         number | null
  channel:              'REST' | 'CSV' | 'MARKETPLACE'
  forceReview:          boolean
  productName?:         string | null
}

export const managerService = {
  // ── Depots ──────────────────────────────────────────────────────────────────
  getAllDepots: (): Promise<AxiosResponse<any>> => apiClient.get(DEPOTS),
  getDepot: (id: string | number): Promise<AxiosResponse<any>> => apiClient.get(`${DEPOTS}/${id}`),
  createDepot: (body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.post(DEPOTS, body),
  updateDepot: (id: string | number, body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.put(`${DEPOTS}/${id}`, body),
  deleteDepot: (id: string | number): Promise<AxiosResponse<any>> => apiClient.delete(`${DEPOTS}/${id}`),

  // ── Fulfillments (legacy v0) ─────────────────────────────────────────────────
  getAllFulfillments: (status?: string): Promise<AxiosResponse<any>> =>
    apiClient.get(FULFILLMENTS, { params: status ? { status } : undefined }),
  getFulfillment: (id: string): Promise<AxiosResponse<any>> => apiClient.get(`${FULFILLMENTS}/${id}`),
  createFulfillment: (body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.post(FULFILLMENTS, body),

  // ── B2B2C workflow ───────────────────────────────────────────────────────────
  /**
   * Customer places a new order → creates with AWAITING_MERCHANT status.
   * Requires CUSTOMER role; customerId is extracted from JWT on the backend.
   */
  placeCustomerOrder: (body: IngestPayload): Promise<AxiosResponse<any>> =>
    apiClient.post(`${FULFILLMENTS}/customer-order`, body),

  /**
   * Merchant approves or rejects an order in AWAITING_MERCHANT state.
   * decision: "APPROVE" | "REJECT"
   */
  merchantDecision: (id: string, decision: 'APPROVE' | 'REJECT', remarks?: string): Promise<AxiosResponse<any>> =>
    apiClient.patch(`${FULFILLMENTS}/${id}/merchant-decision`, { decision, remarks }),

  /**
   * Logistics manager marks a MERCHANT_APPROVED order as COMPLETED.
   */
  fulfillOrder: (id: string): Promise<AxiosResponse<any>> =>
    apiClient.patch(`${FULFILLMENTS}/${id}/fulfill`),

  /**
   * Returns all AWAITING_MERCHANT orders — the merchant's stock review queue.
   */
  getMerchantQueue: (): Promise<AxiosResponse<any>> =>
    apiClient.get(`${FULFILLMENTS}/merchant-queue`),

  /**
   * Returns all orders placed by the currently authenticated customer.
   */
  getMyOrders: (): Promise<AxiosResponse<any>> =>
    apiClient.get(`${FULFILLMENTS}/my-orders`),

  // ── v1 Ingestion pipeline ────────────────────────────────────────────────────
  /**
   * Full pipeline: idempotency → zone match → SLA check → capacity → persist.
   * Returns 201 on success, 409 on duplicate orderId, 422 on zone/capacity failure.
   */
  ingestFulfillment: (body: IngestPayload): Promise<AxiosResponse<any>> =>
    apiClient.post(`${V1}/fulfillments/ingest`, body),

  /**
   * Stateless zone-badge preview — fires on debounced postal/coordinate change.
   * Never creates a record. Returns ZoneCheckResult immediately.
   */
  zoneCheck: (params: {
    postalCode?: string; lat?: number; lon?: number; deliveryWindowStart?: string
  }): Promise<AxiosResponse<ZoneCheckResult>> =>
    apiClient.get(`${V1}/fulfillments/zone-check`, { params }),

  // ── Merchants ────────────────────────────────────────────────────────────────
  getAllMerchants: (): Promise<AxiosResponse<any>> => apiClient.get(MERCHANTS),
  /** Returns only ACTIVE merchants — for the order-creation form dropdown. */
  getActiveMerchants: (): Promise<AxiosResponse<any>> => apiClient.get(`${V1}/merchants/active`),
  getMerchant: (id: string | number): Promise<AxiosResponse<any>> => apiClient.get(`${MERCHANTS}/${id}`),
  createMerchant: (body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.post(MERCHANTS, body),
  updateMerchant: (id: string | number, body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.put(`${MERCHANTS}/${id}`, body),
  deleteMerchant: (id: string | number): Promise<AxiosResponse<any>> => apiClient.delete(`${MERCHANTS}/${id}`),

  // ── Service Zones ────────────────────────────────────────────────────────────
  getAllZones: (): Promise<AxiosResponse<any>> => apiClient.get(ZONES),
  getZone: (id: string): Promise<AxiosResponse<any>> => apiClient.get(`${ZONES}/${id}`),
  createZone: (body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.post(ZONES, body),
  updateZoneStatus: (id: string, status: string): Promise<AxiosResponse<any>> =>
    apiClient.patch(`${ZONES}/${id}/status`, null, { params: { status } }),
}
