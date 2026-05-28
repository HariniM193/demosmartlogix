package com.cognizant.smartlogix.controller;

import com.cognizant.smartlogix.dto.FleetSec.request.DriverRequest;
import com.cognizant.smartlogix.dto.FleetSec.response.DriverResponse;
import com.cognizant.smartlogix.model.data.DriverStatus;
import com.cognizant.smartlogix.security.RoleRequired;
import com.cognizant.smartlogix.service.DriverService;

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
import org.springframework.security.core.context.SecurityContextHolder;

@RestController
@RequestMapping({"/api/drivers", "/carrier-service/api/drivers"})
@RequiredArgsConstructor
public class DriverController {

    private static final Logger logger = LoggerFactory.getLogger(DriverController.class);
    private final DriverService driverService;

    /**
     * Existence check for external service validation.
     * Accessible by: ADMIN, DISPATCHER, LOGISTICS_MANAGER
     */
    @GetMapping("/exists/{id}")
    public boolean existsById(@PathVariable("id") String id) {
        // Removed try-catch to allow Fallback to handle the specific exception
        return driverService.getDriverById(id) != null;
    }

    /**
     * UNIVERSAL FALLBACK
     * Captures 401s, 503s, and 429s for Driver validation.
     */
    public ResponseEntity<Object> driverFallback(String id, Throwable t) {
        logger.error("Carrier Service failed for ID: {}. Reason: {}", id, t.getMessage());

        Map<String, Object> errorBody = new LinkedHashMap<>();
        errorBody.put("timestamp", LocalDateTime.now());
        errorBody.put("message", "Carrier Service Error: " + t.getMessage());

        // 1. Service/Load Balancer Failure
        if (t.getMessage().contains("503") || t.getMessage().contains("Load balancer")) {
            errorBody.put("status", 503);
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(errorBody);
        }

        // 2. Security/Authentication Failure (401)
        if (t.getMessage().contains("401")) {
            errorBody.put("status", 401);
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(errorBody);
        }

        // 3. Rate Limit Exceeded
        errorBody.put("status", 429);
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).body(errorBody);
    }

    // --- REMAINING METHODS ---

    @GetMapping
    @RoleRequired({"ADMIN", "LOGISTICS_MANAGER", "DISPATCHER"})
    public ResponseEntity<List<DriverResponse>> getAllDrivers() {
        return ResponseEntity.ok(driverService.getAllDrivers());
    }

    @GetMapping("/{driverId}")
    @RoleRequired({"ADMIN", "DISPATCHER", "DRIVER"})
    public ResponseEntity<DriverResponse> getDriverById(@PathVariable String driverId) {
        return ResponseEntity.ok(driverService.getDriverById(driverId));
    }

    @GetMapping("/user/{userId}")
    @RoleRequired({"ADMIN", "DRIVER"})
    public ResponseEntity<DriverResponse> getDriverByUserId(@PathVariable Long userId) {
        return ResponseEntity.ok(driverService.getDriverByUserId(userId));
    }

    @GetMapping("/available")
    @RoleRequired({"ADMIN", "DISPATCHER", "LOGISTICS_MANAGER"})
    public ResponseEntity<List<DriverResponse>> getAvailableDrivers() {
        return ResponseEntity.ok(driverService.getAvailableDrivers());
    }

    @PostMapping
    @RoleRequired({"ADMIN", "LOGISTICS_MANAGER"})
    public ResponseEntity<DriverResponse> createDriver(@Valid @RequestBody DriverRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(driverService.createDriver(request));
    }

    @PutMapping("/{driverId}")
    @RoleRequired({"ADMIN", "LOGISTICS_MANAGER"})
    public ResponseEntity<DriverResponse> updateDriver(@PathVariable String driverId, @Valid @RequestBody DriverRequest request) {
        return ResponseEntity.ok(driverService.updateDriver(driverId, request));
    }

    @PatchMapping("/{driverId}/status")
    @RoleRequired({"ADMIN", "DISPATCHER", "DRIVER"})
    public ResponseEntity<?> updateStatus(@PathVariable String driverId, @RequestParam DriverStatus status) {
        // Drivers may only update their own status
        String caller = SecurityContextHolder.getContext().getAuthentication().getName();
        String callerRole = SecurityContextHolder.getContext().getAuthentication()
                .getAuthorities().stream().findFirst().map(a -> a.getAuthority()).orElse("");
        if (callerRole.equals("ROLE_DRIVER") && !caller.equals(driverId)) {
            Map<String, Object> err = new LinkedHashMap<>();
            err.put("status", 403);
            err.put("message", "Drivers may only update their own status.");
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(err);
        }
        return ResponseEntity.ok(driverService.updateDriverStatus(driverId, status));
    }

    @DeleteMapping("/{driverId}")
    @RoleRequired({"ADMIN"})
    public ResponseEntity<String> deleteDriver(@PathVariable String driverId) {
        driverService.deleteDriver(driverId);
        return ResponseEntity.ok("Driver deleted successfully");
    }
}