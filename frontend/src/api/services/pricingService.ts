import apiClient from '../apiClient'
import type { AxiosResponse } from 'axios'

const RULES       = '/pricingrule-service/api/pricing-rules'
const BOOKINGS    = '/pricingrule-service/api/carriers'
const SETTLEMENTS = '/pricingrule-service/api/carriers/settlements'
const RETURNS     = '/pricingrule-service/api/returns'

export const pricingService = {
  // ── Pricing Rules ────────────────────────────────────────────────────────────
  getAllRules: (): Promise<AxiosResponse<any>> => apiClient.get(RULES),
  // body: PricingRuleRequest { name, conditionsJson, calculationJson,
  //   effectiveFrom, effectiveTo, priority }
  createRule: (body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.post(RULES, body),

  // ── Carrier Bookings ─────────────────────────────────────────────────────────
  getCarrierBookings: (carrierId: string | number): Promise<AxiosResponse<any>> =>
    apiClient.get(`${BOOKINGS}/${carrierId}/bookings`),

  /** Returns carrier bookings for a specific fulfillment. Empty array = no carrier booking. */
  getBookingsByFulfillment: (fulfillmentId: string): Promise<AxiosResponse<any>> =>
    apiClient.get(`${BOOKINGS}/bookings/fulfillment/${fulfillmentId}`),

  /** Returns ALL carrier bookings across every carrier — used to merge statuses into the fulfillment list. */
  getAllBookings: (): Promise<AxiosResponse<any>> =>
    apiClient.get(`${BOOKINGS}/bookings`),

  /** Update the delivery status of a carrier booking (IN_TRANSIT, DELIVERED, COMPLETED, CANCELLED…). */
  updateBookingStatus: (bookingId: number | string, status: string): Promise<AxiosResponse<any>> =>
    apiClient.patch(`${BOOKINGS}/bookings/${bookingId}/status`, null, { params: { status } }),
  // body: CarrierBookingCreateRequest { carrierId, fulfillmentId, externalRef,
  //   bookedAt, status, feeAmount, currency }
  createBooking: (body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.post(`${BOOKINGS}/bookings`, body),

  // ── Carrier Settlements ──────────────────────────────────────────────────────
  /** Fetch all settlements across every carrier. */
  getAllSettlements: (): Promise<AxiosResponse<any>> => apiClient.get(SETTLEMENTS),

  /** Fetch settlements filtered by carrierId. */
  getCarrierSettlements: (carrierId: string | number): Promise<AxiosResponse<any>> =>
    apiClient.get(`${SETTLEMENTS}/${carrierId}`),

  /** Alias used by CarrierPortal — same as getCarrierSettlements. */
  getSettlementsByCarrier: (carrierId: string | number): Promise<AxiosResponse<any>> =>
    apiClient.get(`${SETTLEMENTS}/${carrierId}`),

  // body: CarrierSettlementCreateRequest { carrierId, periodStart,
  //   periodEnd, grossBilled, carrierFees, commissions, netPayable,
  //   discrepanciesJson, generatedAt, status }
  createSettlement: (body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.post(SETTLEMENTS, body),

  /**
   * Auto-generate settlement by aggregating carrier bookings for a period.
   * body: { carrierId, periodStart: ISO string, periodEnd: ISO string }
   */
  generateSettlement: (body: { carrierId: string; periodStart: string; periodEnd: string }): Promise<AxiosResponse<any>> =>
    apiClient.post(`${SETTLEMENTS}/generate`, body),

  /** Advance the status of a settlement (GENERATED → PENDING → VALIDATED → APPROVED → PAID / DISPUTED). */
  updateSettlementStatus: (settlementId: number | string, status: string): Promise<AxiosResponse<any>> =>
    apiClient.patch(`${SETTLEMENTS}/${settlementId}/status`, null, { params: { status } }),

  // ── Returns ──────────────────────────────────────────────────────────────────
  /** List all returns (warehouse / manager view). */
  getAllReturns: (): Promise<AxiosResponse<any>> => apiClient.get(RETURNS),

  // body: ReturnCreateRequest { fulfillmentId, pickupWindowStart, pickupWindowEnd }
  createReturn: (body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.post(RETURNS, body),

  getReturn: (id: string | number): Promise<AxiosResponse<any>> => apiClient.get(`${RETURNS}/${id}`),

  getReturnsByFulfillment: (fulfillmentId: string): Promise<AxiosResponse<any>> =>
    apiClient.get(`${RETURNS}/fulfillment/${fulfillmentId}`),

  /**
   * Record warehouse inspection result and set disposition.
   * body: { resultJson: string (JSON), status: 'INSPECTED' | 'RESTOCKED' | 'REFUNDED' | 'SCRAPPED' }
   */
  inspectReturn: (returnId: string | number, body: { resultJson: string; status: string }): Promise<AxiosResponse<any>> =>
    apiClient.patch(`${RETURNS}/${returnId}/inspect`, body),
}
