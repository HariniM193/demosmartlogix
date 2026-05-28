package com.cognizant.smartlogix.controller;

import com.cognizant.smartlogix.dto.request.AuditPackageRequestDTO;
import com.cognizant.smartlogix.dto.response.AuditPackageResponseDTO;
import com.cognizant.smartlogix.security.RoleRequired;
import com.cognizant.smartlogix.service.AuditPackageService;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.ratelimiter.annotation.RateLimiter;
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

@RestController
@RequestMapping({ "/api/audit-packages", "/reporting-service/api/audit-packages" })
@RequiredArgsConstructor
@CircuitBreaker(name = "auditService", fallbackMethod = "auditFallback")
@RateLimiter(name = "auditService")
public class AuditPackageController {

    private static final Logger logger = LoggerFactory.getLogger(AuditPackageController.class);
    private final AuditPackageService service;

    /**
     * UNIVERSAL FALLBACK
     * Protects the formal audit generation process from cascading failures.
     */
    public ResponseEntity<Object> auditFallback(Throwable t) {
        logger.error("Reporting Service operation failed. Reason: {}", t.getMessage());

        Map<String, Object> errorBody = new LinkedHashMap<>();
        errorBody.put("timestamp", LocalDateTime.now());
        errorBody.put("message", "Reporting Service Error: " + t.getMessage());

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
     * Create an Audit Package.
     */
    @PostMapping
    @RoleRequired({ "FINANCE_OFFICER", "ADMIN" })
    public ResponseEntity<AuditPackageResponseDTO> create(@RequestBody AuditPackageRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(dto));
    }

    /**
     * Get all Audit Packages.
     */
    @GetMapping
    @RoleRequired({ "FINANCE_OFFICER", "LOGISTICS_MANAGER", "ADMIN", "VIEWER", "DISPATCHER" })
    public ResponseEntity<List<AuditPackageResponseDTO>> getAll() {
        return ResponseEntity.ok(service.getAll());
    }

    /**
     * Get a specific Audit Package by ID.
     */
    @GetMapping("/{id}")
    @RoleRequired({ "FINANCE_OFFICER", "LOGISTICS_MANAGER", "ADMIN" })
    public ResponseEntity<AuditPackageResponseDTO> getById(@PathVariable Long id) {
        return ResponseEntity.ok(service.getById(id));
    }

    /**
     * Delete an Audit Package.
     */
    @DeleteMapping("/{id}")
    @RoleRequired({ "ADMIN" })
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}