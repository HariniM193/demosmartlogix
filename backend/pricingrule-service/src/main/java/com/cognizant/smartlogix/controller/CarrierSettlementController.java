package com.cognizant.smartlogix.controller;

import com.cognizant.smartlogix.dto.pricing.CarrierSettlementCreateRequest;
import com.cognizant.smartlogix.dto.pricing.response.CarrierSettlementResponse;
import com.cognizant.smartlogix.security.RoleRequired;
import com.cognizant.smartlogix.service.CarrierSettlementService;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.ratelimiter.annotation.RateLimiter;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping({"/api/carriers/settlements", "/pricingrule-service/api/carriers/settlements"})
@CircuitBreaker(name = "settlementService", fallbackMethod = "settlementFallback")
@RateLimiter(name = "settlementService")
public class CarrierSettlementController {

    private static final Logger logger = LoggerFactory.getLogger(CarrierSettlementController.class);
    private final CarrierSettlementService service;

    public CarrierSettlementController(CarrierSettlementService service) {
        this.service = service;
    }

    /**
     * UNIVERSAL FALLBACK
     * Standardizes error responses for sensitive financial settlement data.
     */
    public ResponseEntity<Object> settlementFallback(Throwable t) {
        logger.error("Pricing-rule service failed. Reason: {}", t.getMessage());

        Map<String, Object> errorBody = new LinkedHashMap<>();
        errorBody.put("timestamp", LocalDateTime.now());
        errorBody.put("message", "Pricing-rule service Error: " + t.getMessage());

        if (t.getMessage().contains("401")) {
            errorBody.put("status", 401);
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(errorBody);
        }

        if (t.getMessage().contains("503") || t.getMessage().contains("Load balancer")) {
            errorBody.put("status", 503);
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(errorBody);
        }

        errorBody.put("status", 500);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(errorBody);
    }

    /**
     * Create a new carrier settlement report.
     */
    @PostMapping
    @RoleRequired({"FINANCE_OFFICER", "ADMIN"})
    public ResponseEntity<CarrierSettlementResponse> createSettlement(
            @RequestBody CarrierSettlementCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createSettlement(request));
    }

    /**
     * Get settlements for a specific carrier.
     */
    @GetMapping("/{carrierId}")
    @RoleRequired({"FINANCE_OFFICER", "LOGISTICS_MANAGER", "CARRIER_MANAGER", "ADMIN"})
    public ResponseEntity<List<CarrierSettlementResponse>> getSettlements(
            @PathVariable String carrierId) {
        return ResponseEntity.ok(service.getCarrierSettlements(carrierId));
    }

    /**
     * Get all settlements across all carriers.
     */
    @GetMapping
    @RoleRequired({"FINANCE_OFFICER", "LOGISTICS_MANAGER", "ADMIN"})
    public ResponseEntity<List<CarrierSettlementResponse>> getAllSettlements() {
        return ResponseEntity.ok(service.getAllSettlements());
    }

    /**
     * Advance or change the status of an existing settlement.
     * Finance officers use this to move settlements through the lifecycle:
     * GENERATED → PENDING → VALIDATED → APPROVED → PAID (or DISPUTED).
     */
    @PatchMapping("/{settlementId}/status")
    @RoleRequired({"FINANCE_OFFICER", "ADMIN"})
    public ResponseEntity<CarrierSettlementResponse> updateStatus(
            @PathVariable Long settlementId,
            @RequestParam String status) {
        try {
            return ResponseEntity.ok(service.updateSettlementStatus(settlementId, status));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    /**
     * Auto-generate a settlement by aggregating carrier bookings for a period.
     *
     * Body: { "carrierId": "...", "periodStart": "2026-05-01T00:00:00", "periodEnd": "2026-05-31T23:59:59" }
     */
    @PostMapping("/generate")
    @RoleRequired({"FINANCE_OFFICER", "ADMIN"})
    public ResponseEntity<CarrierSettlementResponse> generateSettlement(
            @RequestBody Map<String, String> body) {

        String carrierId    = body.get("carrierId");
        String periodStart  = body.get("periodStart");
        String periodEnd    = body.get("periodEnd");

        if (carrierId == null || carrierId.isBlank()) {
            return ResponseEntity.badRequest().build();
        }

        LocalDateTime start = periodStart != null ? LocalDateTime.parse(periodStart) : LocalDateTime.now().withDayOfMonth(1).withHour(0).withMinute(0).withSecond(0);
        LocalDateTime end   = periodEnd   != null ? LocalDateTime.parse(periodEnd)   : LocalDateTime.now().withHour(23).withMinute(59).withSecond(59);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.generateSettlement(carrierId, start, end));
    }
}