package com.cognizant.smartlogix.controller;

import com.cognizant.smartlogix.dto.FleetSec.request.VehicleRequest;
import com.cognizant.smartlogix.dto.FleetSec.response.VehicleResponse;
import com.cognizant.smartlogix.model.data.VehicleStatus;
import com.cognizant.smartlogix.model.data.VehicleType;
import com.cognizant.smartlogix.security.RoleRequired;
import com.cognizant.smartlogix.service.VehicleService;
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
 * REST Controller for managing Fleet Vehicles.
 * Secured with Universal RBAC.
 */
@RestController
@RequestMapping({"/api/vehicles", "/carrier-service/api/vehicles"})
@RequiredArgsConstructor
public class VehicleController {

    private static final Logger logger = LoggerFactory.getLogger(VehicleController.class);
    private final VehicleService vehicleService;

    /**
     * Existence check for Feign client validation.
     * Removed try-catch to prevent hiding 401/503 errors from the Caller.
     */
    @GetMapping("/exists/{id}")
    public boolean existsById(@PathVariable("id") String id) {
        // Letting exceptions propagate so the Manifest service knows if it's a
        // security issue (401) or a real "Not Found" case.
        return vehicleService.getVehicleById(id) != null;
    }

    /**
     * UNIVERSAL FALLBACK
     * Provided for consistency across the SmartLogix ecosystem.
     */
    public ResponseEntity<Object> vehicleFallback(String id, Throwable t) {
        logger.error("Carrier Service failed for ID: {}. Reason: {}", id, t.getMessage());

        Map<String, Object> errorBody = new LinkedHashMap<>();
        errorBody.put("timestamp", LocalDateTime.now());
        errorBody.put("message", "Carrier Service Error: " + t.getMessage());

        if (t.getMessage().contains("401")) {
            errorBody.put("status", 401);
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(errorBody);
        }

        errorBody.put("status", 500);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(errorBody);
    }

    // --- REMAINING METHODS ---

    @GetMapping
    @RoleRequired({"ADMIN", "LOGISTICS_MANAGER", "DISPATCHER"})
    public ResponseEntity<List<VehicleResponse>> getAllVehicles() {
        return ResponseEntity.ok(vehicleService.getAllVehicles());
    }

    @GetMapping("/{vehicleId}")
    @RoleRequired({"ADMIN", "DISPATCHER", "DRIVER"})
    public ResponseEntity<VehicleResponse> getVehicleById(@PathVariable String vehicleId) {
        return ResponseEntity.ok(vehicleService.getVehicleById(vehicleId));
    }

    @GetMapping("/available")
    @RoleRequired({"ADMIN", "DISPATCHER", "LOGISTICS_MANAGER"})
    public ResponseEntity<List<VehicleResponse>> getAvailableVehicles(
            @RequestParam(required = false) Double minCapacityKg) {
        if (minCapacityKg != null) {
            return ResponseEntity.ok(vehicleService.getAvailableVehiclesByCapacity(minCapacityKg));
        }
        return ResponseEntity.ok(vehicleService.getAvailableVehicles());
    }

    @PostMapping
    @RoleRequired({"ADMIN", "LOGISTICS_MANAGER"})
    public ResponseEntity<VehicleResponse> createVehicle(@Valid @RequestBody VehicleRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(vehicleService.createVehicle(request));
    }

    @PutMapping("/{vehicleId}")
    @RoleRequired({"ADMIN", "LOGISTICS_MANAGER"})
    public ResponseEntity<VehicleResponse> updateVehicle(
            @PathVariable String vehicleId,
            @Valid @RequestBody VehicleRequest request) {
        return ResponseEntity.ok(vehicleService.updateVehicle(vehicleId, request));
    }

    @PatchMapping("/{vehicleId}/status")
    @RoleRequired({"ADMIN", "DISPATCHER", "LOGISTICS_MANAGER"})
    public ResponseEntity<VehicleResponse> updateStatus(
            @PathVariable String vehicleId,
            @RequestParam VehicleStatus status) {
        return ResponseEntity.ok(vehicleService.updateVehicleStatus(vehicleId, status));
    }

    @DeleteMapping("/{vehicleId}")
    @RoleRequired({"ADMIN"})
    public ResponseEntity<String> deleteVehicle(@PathVariable String vehicleId) {
        vehicleService.deleteVehicle(vehicleId);
        return ResponseEntity.ok("Vehicle deleted successfully");
    }
}