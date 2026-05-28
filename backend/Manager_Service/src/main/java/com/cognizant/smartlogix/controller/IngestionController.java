package com.cognizant.smartlogix.controller;

import com.cognizant.smartlogix.dto.Manager.FulfillmentResponse;
import com.cognizant.smartlogix.dto.Manager.IngestRequest;
import com.cognizant.smartlogix.dto.Manager.ZoneCheckResponse;
import com.cognizant.smartlogix.security.RoleRequired;
import com.cognizant.smartlogix.service.FulfillmentService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

/**
 * REST controller for the v1 Order Ingestion pipeline.
 *
 * Endpoints:
 *   POST /api/v1/fulfillments/ingest   – Full 5-step ingestion with zone matching
 *   GET  /api/v1/fulfillments/zone-check – Stateless zone-badge preview
 *   GET  /api/v1/merchants/active       – Active merchants only (for order form dropdown)
 */
@RestController
@RequestMapping({"/api/v1", "/manager-service/api/v1"})
@RequiredArgsConstructor
public class IngestionController {

    private static final Logger log = LoggerFactory.getLogger(IngestionController.class);
    private final FulfillmentService fulfillmentService;

    // ── Order Ingestion ───────────────────────────────────────────────────────

    /**
     * Full v1 ingestion pipeline with zone matching, SLA validation,
     * capacity check, and idempotency enforcement.
     *
     * Returns 201 on success, 409 on duplicate, 422 on zone/capacity failure.
     *
     * Set forceReview=true in the body to use Option B (PENDING_REVIEW) instead
     * of a hard 422 when the address falls outside all service zones.
     */
    @PostMapping("/fulfillments/ingest")
    @RoleRequired({"MERCHANT", "ADMIN", "LOGISTICS_MANAGER"})
    public ResponseEntity<FulfillmentResponse> ingestOrder(@RequestBody IngestRequest request) {
        log.info("[v1] Ingesting order '{}' from merchant {} via '{}'",
                request.orderId(), request.merchantId(), request.channel());
        FulfillmentResponse response = fulfillmentService.ingestOrder(request);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    // ── Zone-Check Preview ────────────────────────────────────────────────────

    /**
     * Stateless zone-check used by the frontend live badge.
     * Fires on every debounced address/postal change without creating a record.
     *
     * Query params (at least one of postalCode or lat+lon required):
     *   postalCode           – PIN/ZIP code (primary match)
     *   lat, lon             – decimal degree coordinates (fallback)
     *   deliveryWindowStart  – ISO datetime, used to compute remaining slot capacity
     *
     * Example:
     *   GET /api/v1/fulfillments/zone-check?postalCode=600001
     *   GET /api/v1/fulfillments/zone-check?lat=13.08&lon=80.27&deliveryWindowStart=2026-05-22T10:00:00
     */
    @GetMapping("/fulfillments/zone-check")
    @RoleRequired({"MERCHANT", "CUSTOMER", "ADMIN", "LOGISTICS_MANAGER", "DISPATCHER"})
    public ResponseEntity<ZoneCheckResponse> zoneCheck(
            @RequestParam(required = false) String postalCode,
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lon,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime deliveryWindowStart) {

        ZoneCheckResponse result = fulfillmentService.zoneCheck(postalCode, lat, lon, deliveryWindowStart);
        return ResponseEntity.ok(result);
    }

    // ── Active Merchants ──────────────────────────────────────────────────────

    /**
     * Returns only ACTIVE merchants for the order-creation dropdown.
     * Inactive merchants are excluded so they cannot be assigned to new orders.
     */
    @GetMapping("/merchants/active")
    @RoleRequired({"MERCHANT", "CUSTOMER", "ADMIN", "LOGISTICS_MANAGER"})
    public ResponseEntity<List<?>> getActiveMerchants() {
        return ResponseEntity.ok(fulfillmentService.getActiveMerchants());
    }
}
