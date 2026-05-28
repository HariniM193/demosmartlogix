package com.cognizant.smartlogix.controller;

import com.cognizant.smartlogix.dto.Manager.MerchantRequest;
import com.cognizant.smartlogix.dto.Manager.MerchantResponse;
import com.cognizant.smartlogix.security.RoleRequired;
import com.cognizant.smartlogix.service.MerchantService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * REST Controller for managing Merchant operations.
 * Secured with RBAC based on SmartLogix Primary Actors.
 */
@RestController
@RequestMapping({"/api/merchants", "/manager-service/api/merchants"})
@RequiredArgsConstructor
public class MerchantController {

    private static final Logger logger = LoggerFactory.getLogger(MerchantController.class);
    private final MerchantService merchantService;

    /**
     * UNIVERSAL FALLBACK
     * Standardizes error responses for Merchant-related operations.
     */
    public ResponseEntity<Object> merchantFallback(Throwable t) {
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
     * Create a new merchant.
     */
    @PostMapping
    @RoleRequired({"ADMIN", "LOGISTICS_MANAGER"})
    public ResponseEntity<MerchantResponse> createMerchant(@RequestBody MerchantRequest request) {
        return new ResponseEntity<>(merchantService.createMerchant(request), HttpStatus.CREATED);
    }

    /**
     * Get merchant by ID.
     */
    @GetMapping("/{id}")
    @RoleRequired({"ADMIN", "FINANCE_OFFICER", "MERCHANT"})
    public ResponseEntity<MerchantResponse> getMerchantById(@PathVariable Long id) {
        return ResponseEntity.ok(merchantService.getMerchantById(id));
    }

    /**
     * Get all merchants.
     */
    @GetMapping
    @RoleRequired({"ADMIN", "FINANCE_OFFICER", "MERCHANT", "CUSTOMER", "LOGISTICS_MANAGER"})
    public ResponseEntity<List<MerchantResponse>> getAllMerchants() {
        return ResponseEntity.ok(merchantService.getAllMerchants());
    }

    /**
     * Update merchant by ID.
     */
    @PutMapping("/{id}")
    @RoleRequired({"ADMIN", "LOGISTICS_MANAGER"})
    public ResponseEntity<MerchantResponse> updateMerchant(@PathVariable Long id, @RequestBody MerchantRequest request) {
        return ResponseEntity.ok(merchantService.updateMerchant(id, request));
    }

    /**
     * Delete merchant by ID.
     */
    @DeleteMapping("/{id}")
    @RoleRequired({"ADMIN"})
    public ResponseEntity<String> deleteMerchant(@PathVariable Long id) {
        merchantService.deleteMerchant(id);
        return ResponseEntity.ok("Merchant deleted successfully");
    }

    /**
     * Check if merchant exists by ID.
     * Primary endpoint for Fulfillment Service validation.
     */
    @GetMapping("/exists/{id}")
    public boolean existsById(@PathVariable("id") Long id) {
        // Letting exceptions propagate ensures Feign clients can distinguish
        // between a missing merchant and a security failure.
        return merchantService.existsById(id);
    }
}