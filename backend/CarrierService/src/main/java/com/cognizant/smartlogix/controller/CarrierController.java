package com.cognizant.smartlogix.controller;

import com.cognizant.smartlogix.dto.FleetSec.request.CarrierRequest;
import com.cognizant.smartlogix.dto.FleetSec.response.CarrierResponse;
import com.cognizant.smartlogix.model.data.CarrierStatus;
import com.cognizant.smartlogix.security.RoleRequired;
import com.cognizant.smartlogix.service.CarrierService;
import jakarta.validation.Valid;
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
 * REST Controller for Managing 3PL Carrier Contracts and Onboarding.
 * Secured with Universal RBAC.
 */
@RestController
@RequestMapping({"/api/carriers", "/carrier-service/api/carriers"})
@RequiredArgsConstructor
public class CarrierController {

    private final CarrierService carrierService;

    /**
     * Get all carriers.
     * Accessible by: ADMIN, CARRIER_MANAGER, LOGISTICS_MANAGER
     */
    @GetMapping
    @RoleRequired({"ADMIN", "CARRIER_MANAGER", "LOGISTICS_MANAGER", "FINANCE_OFFICER", "DISPATCHER", "VIEWER"})
    public ResponseEntity<List<CarrierResponse>> getAllCarriers() {
        return ResponseEntity.ok(carrierService.getAllCarriers());
    }

    /**
     * Get carrier by ID.
     * Accessible by: ADMIN, CARRIER_MANAGER, DISPATCHER, LOGISTICS_MANAGER
     */
    @GetMapping("/{carrierId}")
    @RoleRequired({"ADMIN", "CARRIER_MANAGER", "DISPATCHER", "LOGISTICS_MANAGER"})
    public ResponseEntity<CarrierResponse> getCarrierById(@PathVariable String carrierId) {
        return ResponseEntity.ok(carrierService.getCarrierById(carrierId));
    }

    /**
     * Search active carriers by weight constraints.
     * Accessible by: ADMIN, CARRIER_MANAGER, DISPATCHER
     */
    @GetMapping("/active")
    @RoleRequired({"ADMIN", "CARRIER_MANAGER", "DISPATCHER"})
    public ResponseEntity<List<CarrierResponse>> getActiveCarriers(
            @RequestParam(required = false) Double minWeightKg) {

        if (minWeightKg != null) {
            return ResponseEntity.ok(carrierService.getActiveCarriersByWeight(minWeightKg));
        }
        return ResponseEntity.ok(carrierService.getActiveCarriers());
    }

    /**
     * Get carriers allowed in a specific zone.
     * Accessible by: ADMIN, DISPATCHER, CARRIER_MANAGER
     */
    @GetMapping("/zone/{zone}")
    @RoleRequired({"ADMIN", "DISPATCHER", "CARRIER_MANAGER"})
    public ResponseEntity<List<CarrierResponse>> getCarriersByZone(@PathVariable String zone) {
        return ResponseEntity.ok(carrierService.getCarriersByZone(zone));
    }

    /**
     * Register a new carrier (Onboarding).
     * Accessible by: ADMIN, CARRIER_MANAGER
     */
    @PostMapping
    @RoleRequired({"ADMIN", "CARRIER_MANAGER"})
    public ResponseEntity<CarrierResponse> createCarrier(@Valid @RequestBody CarrierRequest request) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(carrierService.createCarrier(request));
    }

    /**
     * Update carrier details.
     * Accessible by: ADMIN, CARRIER_MANAGER
     */
    @PutMapping("/{carrierId}")
    @RoleRequired({"ADMIN", "CARRIER_MANAGER"})
    public ResponseEntity<CarrierResponse> updateCarrier(
            @PathVariable String carrierId,
            @Valid @RequestBody CarrierRequest request) {
        return ResponseEntity.ok(carrierService.updateCarrier(carrierId, request));
    }

    /**
     * Update Carrier Status (e.g., Approving ONBOARDING to ACTIVE).
     * Accessible by: ADMIN, CARRIER_MANAGER
     */
    @PatchMapping("/{carrierId}/status")
    @RoleRequired({"ADMIN", "CARRIER_MANAGER"})
    public ResponseEntity<CarrierResponse> updateStatus(
            @PathVariable String carrierId,
            @RequestParam CarrierStatus status) {
        return ResponseEntity.ok(carrierService.updateCarrierStatus(carrierId, status));
    }

    /**
     * Update Contract Terms JSON.
     * Accessible by: ADMIN, CARRIER_MANAGER
     */
    @PatchMapping("/{carrierId}/contract")
    @RoleRequired({"ADMIN", "CARRIER_MANAGER"})
    public ResponseEntity<CarrierResponse> updateContract(
            @PathVariable String carrierId,
            @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(
                carrierService.updateContractTerms(carrierId, body.get("contractTermsJson")));
    }

    /**
     * Delete a carrier contract.
     * Accessible by: ADMIN
     */
    @DeleteMapping("/{carrierId}")
    @RoleRequired({"ADMIN"})
    public ResponseEntity<String> deleteCarrier(@PathVariable String carrierId) {
        carrierService.deleteCarrier(carrierId);
        return ResponseEntity.ok("Carrier deleted successfully");
    }

    /**
     * Existence check for external service validation (e.g., Manifest Service).
     * Accessible by: ADMIN, DISPATCHER, LOGISTICS_MANAGER
     */
    @GetMapping("/exists/{id}")
    public boolean existsById(@PathVariable("id") String id) {
        try {
            return carrierService.getCarrierById(id) != null;
        } catch (Exception e) {
            return false;
        }
    }
    private static final Logger logger = LoggerFactory.getLogger(CarrierController.class);
    public ResponseEntity<Object> carrierFallback(String id, Throwable t) {
        logger.error("Carrier Service failed for ID: {}. Reason: {}", id, t.getMessage());

        Map<String, Object> errorBody = new LinkedHashMap<>();
        errorBody.put("timestamp", LocalDateTime.now());
        errorBody.put("message", "Carrier Service Error: " + t.getMessage());

        // 1. Networking/Discovery Error
        if (t.getMessage().contains("503") || t.getMessage().contains("Load balancer")) {
            errorBody.put("status", 503);
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(errorBody);
        }

        // 2. Security/401 Error (The issue we are currently debugging)
        if (t.getMessage().contains("401")) {
            errorBody.put("status", 401);
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(errorBody);
        }

        // 3. Rate Limit
        errorBody.put("status", 429);
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).body(errorBody);
    }
}