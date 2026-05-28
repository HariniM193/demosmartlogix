package com.cognizant.smartlogix.controller;

import com.cognizant.smartlogix.dto.request.KpiRequestDTO;
import com.cognizant.smartlogix.dto.response.KpiResponseDTO;
import com.cognizant.smartlogix.security.RoleRequired;
import com.cognizant.smartlogix.service.KpiService;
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
@RequestMapping({ "/api/kpis", "/reporting-service/api/kpis" })
@RequiredArgsConstructor
@CircuitBreaker(name = "kpiService", fallbackMethod = "kpiFallback")
@RateLimiter(name = "kpiService")
public class KpiController {

    private static final Logger logger = LoggerFactory.getLogger(KpiController.class);
    private final KpiService service;

    /**
     * UNIVERSAL FALLBACK
     * Protects the analytics engine from cascading failures during data
     * aggregation.
     */
    public ResponseEntity<Object> kpiFallback(Throwable t) {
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
     * CREATE KPI
     * ACCESS: Admins and IT Technicians configure metrics.
     */
    @PostMapping
    @RoleRequired({ "ADMIN" })
    public ResponseEntity<KpiResponseDTO> create(@RequestBody KpiRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(dto));
    }

    /**
     * GET ALL KPI
     * ACCESS: Leadership and Managers.
     */
    @GetMapping
    @RoleRequired({ "ADMIN", "LOGISTICS_MANAGER", "FINANCE_OFFICER", "VIEWER", "DISPATCHER" })
    public ResponseEntity<List<KpiResponseDTO>> getAll() {
        return ResponseEntity.ok(service.getAll());
    }

    /**
     * GET KPI BY ID
     */
    @GetMapping("/{id}")
    @RoleRequired({ "ADMIN", "LOGISTICS_MANAGER", "FINANCE_OFFICER", "VIEWER", "DISPATCHER" })
    public ResponseEntity<KpiResponseDTO> getById(@PathVariable Long id) {
        return ResponseEntity.ok(service.getById(id));
    }

    /**
     * UPDATE KPI
     */
    @PutMapping("/{id}")
    @RoleRequired({ "ADMIN" })
    public ResponseEntity<KpiResponseDTO> update(@PathVariable Long id, @RequestBody KpiRequestDTO dto) {
        return ResponseEntity.ok(service.update(id, dto));
    }

    /**
     * DELETE KPI
     */
    @DeleteMapping("/{id}")
    @RoleRequired({ "ADMIN" })
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/dynamic-summary")
    @RoleRequired({ "ADMIN", "LOGISTICS_MANAGER", "FINANCE_OFFICER", "VIEWER", "DISPATCHER" })
    public ResponseEntity<com.cognizant.smartlogix.dto.response.AnalyticsDTO> getDynamicSummary() {
        return ResponseEntity.ok(service.getDynamicAnalytics());
    }
}