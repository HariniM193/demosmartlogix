package com.cognizant.smartlogix.service;

import com.cognizant.smartlogix.dto.Manager.FulfillmentRequest;
import com.cognizant.smartlogix.dto.Manager.FulfillmentResponse;
import com.cognizant.smartlogix.dto.Manager.IngestRequest;
import com.cognizant.smartlogix.dto.Manager.ZoneCheckResponse;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Service interface for order ingestion and fulfillment creation.
 *
 * Module 4.1 – Order Ingestion & Validation
 */
public interface FulfillmentService {

    /**
     * Legacy single-channel create (used by existing MerchantPortal form).
     * Validates and persists a new fulfillment without the full pipeline.
     */
    FulfillmentResponse createFulfillment(FulfillmentRequest request);

    /**
     * Full v1 ingestion pipeline:
     *   1. Idempotency check (orderId uniqueness)
     *   2. Zone matching (postal code → bounding box fallback)
     *   3. SLA config validation (service level + max weight)
     *   4. Slot capacity check
     *   5. Persist with resolved serviceZoneId
     *
     * forceReview=true routes zone-miss to PENDING_REVIEW instead of 422.
     */
    FulfillmentResponse ingestOrder(IngestRequest request);

    /**
     * Stateless preview used by the frontend zone-badge debounce call.
     * Never creates a Fulfillment.
     */
    ZoneCheckResponse zoneCheck(String postalCode, Double lat, Double lon, LocalDateTime deliveryWindowStart);

    FulfillmentResponse getFulfillmentById(String id);

    boolean exists(String id);

    /**
     * Returns all fulfillments, optionally filtered by status (e.g. "PENDING").
     * Excludes PENDING_REVIEW orders from dispatcher view (they need review first).
     */
    List<FulfillmentResponse> getAllFulfillments(String status);

    /** Updates the status of an existing fulfillment (e.g. when carrier marks it DELIVERED). */
    FulfillmentResponse updateStatus(String id, String status);

    /** Returns ACTIVE merchants only — inactive merchants are hidden from the order form. */
    List<?> getActiveMerchants();

    // ── B2B2C workflow ─────────────────────────────────────────────────────────

    /**
     * Customer places a new order.
     * Stores customerId from JWT, always routes to AWAITING_MERCHANT status.
     * Zone matching runs gracefully (never returns 422 for out-of-zone).
     */
    FulfillmentResponse placeCustomerOrder(IngestRequest request, String customerId);

    /**
     * Merchant approves or rejects a customer order.
     * Valid transitions: AWAITING_MERCHANT → MERCHANT_APPROVED (APPROVE)
     *                    AWAITING_MERCHANT → REJECTED           (REJECT)
     */
    FulfillmentResponse merchantDecision(String id, String decision, String remarks);

    /**
     * Logistics manager marks a merchant-approved order as fulfilled (COMPLETED).
     * Valid transition: MERCHANT_APPROVED → COMPLETED
     */
    FulfillmentResponse fulfillOrder(String id);

    /**
     * Returns all AWAITING_MERCHANT orders for the merchant whose username matches
     * the currently authenticated user. Filters by merchantId derived from the username.
     */
    List<FulfillmentResponse> getMerchantQueue(String username);

    /**
     * Returns all orders placed by the given customer (by customerId = JWT username).
     */
    List<FulfillmentResponse> getMyOrders(String customerId);

    /**
     * Returns all fulfillments belonging to the merchant linked to username,
     * optionally filtered by status. Used when MERCHANT role calls GET /api/fulfillments
     * so they only see their own orders.
     */
    List<FulfillmentResponse> getMerchantFulfillments(String username, String status);
}

