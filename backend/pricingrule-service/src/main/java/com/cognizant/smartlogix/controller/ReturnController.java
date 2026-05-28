package com.cognizant.smartlogix.controller;

import com.cognizant.smartlogix.dto.pricing.ReturnCreateRequest;
import com.cognizant.smartlogix.dto.pricing.response.ReturnResponse;
import com.cognizant.smartlogix.security.RoleRequired;
import com.cognizant.smartlogix.service.ReturnService;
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
import java.util.HashMap;

@RestController
@RequestMapping({"/api/returns", "/pricingrule-service/api/returns"})
@CircuitBreaker(name = "returnService", fallbackMethod = "returnFallback")
@RateLimiter(name = "returnService")
public class ReturnController {

    private static final Logger logger = LoggerFactory.getLogger(ReturnController.class);
    private final ReturnService returnService;

    public ReturnController(ReturnService returnService) {
        this.returnService = returnService;
    }

    /**
     * UNIVERSAL FALLBACK
     * Captures authentication (401) and service availability (503) errors.
     */
    public ResponseEntity<Object> returnFallback(Throwable t) {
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
     * Customer or merchant initiates a return request.
     */
    @PostMapping
    @RoleRequired({"CUSTOMER", "MERCHANT", "DISPATCHER", "LOGISTICS_MANAGER", "ADMIN"})
    public ResponseEntity<ReturnResponse> createReturn(
            @RequestBody ReturnCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(returnService.createReturn(request));
    }

    /**
     * View a return by its ID.
     */
    @GetMapping("/{returnId}")
    @RoleRequired({"CUSTOMER", "MERCHANT", "DISPATCHER", "LOGISTICS_MANAGER", "ADMIN"})
    public ResponseEntity<ReturnResponse> getReturnById(
            @PathVariable Long returnId) {
        return ResponseEntity.ok(returnService.getReturnById(returnId));
    }

    /**
     * View all returns for a fulfillment.
     * CUSTOMER can call this to see returns on their own orders.
     */
    @GetMapping("/fulfillment/{fulfillmentId}")
    @RoleRequired({"CUSTOMER", "MERCHANT", "DISPATCHER", "LOGISTICS_MANAGER", "ADMIN"})
    public ResponseEntity<List<ReturnResponse>> getReturnsByFulfillment(
            @PathVariable String fulfillmentId) {
        return ResponseEntity.ok(returnService.getReturnsByFulfillmentId(fulfillmentId));
    }

    /**
     * List all returns across all fulfillments.
     */
    @GetMapping
    @RoleRequired({"DISPATCHER", "LOGISTICS_MANAGER", "FINANCE_OFFICER", "ADMIN"})
    public ResponseEntity<List<ReturnResponse>> getAllReturns() {
        return ResponseEntity.ok(returnService.getAllReturns());
    }

    /**
     * Warehouse inspection — record result and set disposition.
     *
     * Body: { "resultJson": "{...}", "status": "RESTOCKED" | "REFUNDED" | "SCRAPPED" | "INSPECTED" }
     */
    @PatchMapping("/{returnId}/inspect")
    @RoleRequired({"LOGISTICS_MANAGER", "ADMIN"})
    public ResponseEntity<ReturnResponse> inspectReturn(
            @PathVariable Long returnId,
            @RequestBody Map<String, String> body) {

        String resultJson = body.getOrDefault("resultJson", "{}");
        String status     = body.get("status");

        if (status == null || status.isBlank()) {
            Map<String, Object> err = new HashMap<>();
            err.put("status", 400);
            err.put("message", "Request body must include 'status' field (INSPECTED | RESTOCKED | REFUNDED | SCRAPPED)");
            return ResponseEntity.badRequest().body(null);
        }

        return ResponseEntity.ok(returnService.inspectReturn(returnId, resultJson, status));
    }
}