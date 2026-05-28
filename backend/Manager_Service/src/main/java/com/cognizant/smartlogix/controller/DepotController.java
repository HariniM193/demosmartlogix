package com.cognizant.smartlogix.controller;

import com.cognizant.smartlogix.dto.Manager.DepotCoordinatesDTO;
import com.cognizant.smartlogix.dto.Manager.DepotRequest;
import com.cognizant.smartlogix.dto.Manager.DepotResponse;
import com.cognizant.smartlogix.security.RoleRequired;
import com.cognizant.smartlogix.service.DepotService;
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
 * REST Controller for managing Depot operations.
 * Secured with RBAC for Logistics Actors.
 */
@RestController
@RequestMapping({"/api/depots", "/manager-service/api/depots"})
@RequiredArgsConstructor
public class DepotController {

    private static final Logger logger = LoggerFactory.getLogger(DepotController.class);
    private final DepotService depotService;

    /**
     * UNIVERSAL FALLBACK
     * Standardizes error responses for Depot-related operations.
     */
    public ResponseEntity<Object> depotFallback(Throwable t) {
        logger.error("Manager Service failed. Reason: {}", t.getMessage());

        Map<String, Object> errorBody = new LinkedHashMap<>();
        errorBody.put("timestamp", LocalDateTime.now());
        errorBody.put("message", " Manager Service Error: " + t.getMessage());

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
     * Create a new depot.
     */
    @PostMapping
    @RoleRequired({"ADMIN", "LOGISTICS_MANAGER"})
    public ResponseEntity<DepotResponse> createDepot(@RequestBody DepotRequest request) {
        return new ResponseEntity<>(depotService.createDepot(request), HttpStatus.CREATED);
    }

    /**
     * Get depot by ID.
     */
    @GetMapping("/{id}")
    @RoleRequired({"ADMIN", "LOGISTICS_MANAGER", "DISPATCHER"})
    public ResponseEntity<DepotResponse> getDepotById(@PathVariable Long id) {
        return ResponseEntity.ok(depotService.getDepotById(id));
    }

    /**
     * Get all depots.
     */
    @GetMapping
    @RoleRequired({"ADMIN", "LOGISTICS_MANAGER", "DISPATCHER", "CARRIER_MANAGER", "VIEWER", "FINANCE_OFFICER"})
    public ResponseEntity<List<DepotResponse>> getAllDepots() {
        return ResponseEntity.ok(depotService.getAllDepots());
    }

    /**
     * Update depot by ID.
     */
    @PutMapping("/{id}")
    @RoleRequired({"ADMIN", "LOGISTICS_MANAGER"})
    public ResponseEntity<DepotResponse> updateDepot(@PathVariable Long id, @RequestBody DepotRequest request) {
        return ResponseEntity.ok(depotService.updateDepot(id, request));
    }

    /**
     * Delete depot by ID.
     */
    @DeleteMapping("/{id}")
    @RoleRequired({"ADMIN"})
    public ResponseEntity<String> deleteDepot(@PathVariable Long id) {
        depotService.deleteDepot(id);
        return ResponseEntity.ok("Depot deleted successfully");
    }

    /**
     * Check if depot exists by ID.
     * Primary endpoint for Manifest Service validation.
     */
    @GetMapping("/exists/{id}")
    @RoleRequired({"ADMIN", "LOGISTICS_MANAGER", "DISPATCHER", "CARRIER_MANAGER"})
    public boolean existsById(@PathVariable("id") Long id) {
        // No try-catch here. If the DB is down or security fails,
        // the exception will propagate to reveal the true cause.
        return depotService.existsById(id);
    }

    @GetMapping("/coordinates/{id}")
    public ResponseEntity<DepotCoordinatesDTO> getDepotCoordinates(@PathVariable Long id) {
        DepotCoordinatesDTO coords = depotService.getCoordinatesById(id);
        return ResponseEntity.ok(coords);
    }
}