package com.cognizant.smartlogix.controller;

import com.cognizant.smartlogix.dto.Manager.ServiceZoneRequest;
import com.cognizant.smartlogix.dto.Manager.ServiceZoneResponse;
import com.cognizant.smartlogix.security.RoleRequired;
import com.cognizant.smartlogix.service.ServiceZoneService;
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
 * Controller for managing Service Zones.
 * Implements RBAC using the UniversalRoleInterceptor.
 */
@RestController
@RequestMapping("/api/service-zones")
@RequiredArgsConstructor
public class ServiceZoneController {

    private static final Logger logger = LoggerFactory.getLogger(ServiceZoneController.class);
    private final ServiceZoneService serviceZoneService;

    /**
     * UNIVERSAL FALLBACK
     * Standardizes error responses for Service Zone operations.
     */
    public ResponseEntity<Object> zoneFallback(Throwable t) {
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
     * Get all service zones.
     */
    @GetMapping
    @RoleRequired({"ADMIN", "LOGISTICS_MANAGER", "DISPATCHER"})
    public ResponseEntity<List<ServiceZoneResponse>> getAllServiceZones() {
        return ResponseEntity.ok(serviceZoneService.getAllServiceZones());
    }

    /**
     * Create a new service zone.
     */
    @PostMapping
    @RoleRequired({"ADMIN", "LOGISTICS_MANAGER"})
    public ResponseEntity<ServiceZoneResponse> createServiceZone(@RequestBody ServiceZoneRequest request) {
        return new ResponseEntity<>(serviceZoneService.createServiceZone(request), HttpStatus.CREATED);
    }

    /**
     * Check if service zone exists by ID.
     * Propagates exceptions to reveal auth/connection issues to Feign clients.
     */
    @GetMapping("/exists/{id}")
    @RoleRequired({"ADMIN", "LOGISTICS_MANAGER", "DISPATCHER", "CARRIER_MANAGER"})
    public boolean existsById(@PathVariable("id") String id) {
        // Calling the service directly. If it throws a 404, Feign handles it.
        // If it throws a 401, the Manifest/Carrier service now knows WHY it failed.
        return serviceZoneService.getServiceZoneById(id) != null;
    }

    /**
     * Update the status of a specific service zone (ACTIVE / INACTIVE).
     */
    @PatchMapping("/{id}/status")
    @RoleRequired({"ADMIN", "LOGISTICS_MANAGER"})
    public ResponseEntity<ServiceZoneResponse> updateZoneStatus(
            @PathVariable("id") String id,
            @RequestParam("status") String status) {
        return ResponseEntity.ok(serviceZoneService.updateZoneStatus(id, status));
    }

    /**
     * Get details of a specific service zone.
     */
    @GetMapping("/{id}")
    @RoleRequired({"ADMIN", "LOGISTICS_MANAGER", "DISPATCHER"})
    public ResponseEntity<ServiceZoneResponse> getServiceZoneById(@PathVariable("id") String id) {
        return ResponseEntity.ok(serviceZoneService.getServiceZoneById(id));
    }
}