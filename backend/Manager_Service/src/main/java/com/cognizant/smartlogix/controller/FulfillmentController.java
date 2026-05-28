package com.cognizant.smartlogix.controller;

import com.cognizant.smartlogix.dto.Manager.FulfillmentRequest;
import com.cognizant.smartlogix.dto.Manager.FulfillmentResponse;
import com.cognizant.smartlogix.dto.Manager.IngestRequest;
import com.cognizant.smartlogix.dto.Manager.MerchantDecisionRequest;
import com.cognizant.smartlogix.repository.FulfillmentRepository;
import com.cognizant.smartlogix.security.RoleRequired;
import com.cognizant.smartlogix.service.FulfillmentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * REST Controller for Order Ingestion and Fulfillment management.
 * Secured with RBAC for Merchants, Customers, and Logistics Staff.
 */
@RestController
@RequestMapping({"/api/fulfillments", "/manager-service/api/fulfillments"})
@RequiredArgsConstructor
public class FulfillmentController {

    private static final Logger logger = LoggerFactory.getLogger(FulfillmentController.class);
    private final FulfillmentService fulfillmentService;
    private final FulfillmentRepository fulfillmentRepository;

    /**
     * UNIVERSAL FALLBACK
     * Standardizes error responses for the Manager Service.
     */
    public ResponseEntity<Object> fulfillmentFallback(Throwable t) {
        logger.error("Manager Service failed. Reason: {}", t.getMessage());

        Map<String, Object> errorBody = new LinkedHashMap<>();
        errorBody.put("timestamp", LocalDateTime.now());
        errorBody.put("message", "Manager Service Error: " + t.getMessage());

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
     * Create a new fulfillment (Order Ingestion).
     */
    @PostMapping
    @RoleRequired({"MERCHANT", "CUSTOMER", "ADMIN"})
    public ResponseEntity<FulfillmentResponse> createFulfillment(@RequestBody FulfillmentRequest request) {
        FulfillmentResponse response = fulfillmentService.createFulfillment(request);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    /**
     * List fulfillments, optionally filtered by status.
     * MERCHANT role: returns only that merchant's own orders (resolved via JWT username).
     * All other roles: returns all fulfillments (unchanged behaviour).
     * Example: GET /api/fulfillments?status=PENDING
     */
    @GetMapping
    @RoleRequired({"DISPATCHER", "LOGISTICS_MANAGER", "ADMIN", "MERCHANT"})
    public ResponseEntity<List<FulfillmentResponse>> getAllFulfillments(
            @RequestParam(required = false) String status) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        boolean isMerchant = auth.getAuthorities().stream()
                .anyMatch(a -> "MERCHANT".equalsIgnoreCase(a.getAuthority().replace("ROLE_", "")));
        if (isMerchant) {
            return ResponseEntity.ok(fulfillmentService.getMerchantFulfillments(auth.getName(), status));
        }
        return ResponseEntity.ok(fulfillmentService.getAllFulfillments(status));
    }

    /**
     * Get fulfillment by ID.
     */
    @GetMapping("/{id}")
    @RoleRequired({"MERCHANT", "CUSTOMER", "LOGISTICS_MANAGER", "DISPATCHER", "DRIVER", "ADMIN"})
    public ResponseEntity<FulfillmentResponse> getFulfillmentById(@PathVariable String id) {
        return ResponseEntity.ok(fulfillmentService.getFulfillmentById(id));
    }

    /**
     * Check if fulfillment exists by ID.
     * Removed try-catch to reveal 401/503 errors to the Manifest/Carrier Service.
     */
    @GetMapping("/exists/{id}")
    public boolean existsById(@PathVariable("id") String id) {
        return fulfillmentRepository.existsById(id);
    }

    /**
     * Update fulfillment status — called by carrier service when delivery status changes.
     */
    @PatchMapping("/{id}/status")
    @RoleRequired({"DISPATCHER", "CARRIER_MANAGER", "LOGISTICS_MANAGER", "ADMIN", "DRIVER"})
    public ResponseEntity<FulfillmentResponse> updateStatus(
            @PathVariable String id, @RequestParam String status) {
        try {
            return ResponseEntity.ok(fulfillmentService.updateStatus(id, status));
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    // ── B2B2C endpoints ───────────────────────────────────────────────────────

    /**
     * Customer places a new order.
     * Stores customerId from JWT; always creates with AWAITING_MERCHANT status.
     */
    @PostMapping("/customer-order")
    @RoleRequired({"CUSTOMER"})
    public ResponseEntity<FulfillmentResponse> placeCustomerOrder(
            @Valid @RequestBody IngestRequest request) {
        String customerId = SecurityContextHolder.getContext().getAuthentication().getName();
        FulfillmentResponse response = fulfillmentService.placeCustomerOrder(request, customerId);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /**
     * Merchant approves or rejects an order awaiting stock confirmation.
     * Transitions: AWAITING_MERCHANT → MERCHANT_APPROVED or REJECTED.
     */
    @PatchMapping("/{id}/merchant-decision")
    @RoleRequired({"MERCHANT"})
    public ResponseEntity<FulfillmentResponse> merchantDecision(
            @PathVariable String id,
            @Valid @RequestBody MerchantDecisionRequest body) {
        return ResponseEntity.ok(
            fulfillmentService.merchantDecision(id, body.decision(), body.remarks()));
    }

    /**
     * Logistics manager releases a merchant-approved order into the dispatch queue.
     * Transition: MERCHANT_APPROVED → PENDING
     * The order then appears in the dispatcher's "Browse Pending" panel for manifest creation.
     * COMPLETED is set only after the carrier actually delivers the order.
     */
    @PatchMapping("/{id}/fulfill")
    @RoleRequired({"LOGISTICS_MANAGER", "ADMIN"})
    public ResponseEntity<FulfillmentResponse> fulfillOrder(@PathVariable String id) {
        return ResponseEntity.ok(fulfillmentService.fulfillOrder(id));
    }

    /**
     * Returns all orders in AWAITING_MERCHANT status — the merchant's review queue.
     * Any authenticated merchant can see and act on these orders.
     */
    @GetMapping("/merchant-queue")
    @RoleRequired({"MERCHANT"})
    public ResponseEntity<List<FulfillmentResponse>> getMerchantQueue() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(fulfillmentService.getMerchantQueue(username));
    }

    /**
     * Returns all orders placed by the currently authenticated customer.
     */
    @GetMapping("/my-orders")
    @RoleRequired({"CUSTOMER"})
    public ResponseEntity<List<FulfillmentResponse>> getMyOrders() {
        String customerId = SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(fulfillmentService.getMyOrders(customerId));
    }
}