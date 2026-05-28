package com.cognizant.smartlogix.controller;

import com.cognizant.smartlogix.dto.request.ReportRequestDTO;
import com.cognizant.smartlogix.dto.response.AnalyticsDTO;
import com.cognizant.smartlogix.dto.response.ReportResponseDTO;
import com.cognizant.smartlogix.security.RoleRequired;
import com.cognizant.smartlogix.service.KpiService;
import com.cognizant.smartlogix.service.PdfService;
import com.cognizant.smartlogix.service.ReportService;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.ratelimiter.annotation.RateLimiter;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping({ "/api/reports", "/reporting-service/api/reports" })
@RequiredArgsConstructor
@CircuitBreaker(name = "reportService", fallbackMethod = "reportFallback")
@RateLimiter(name = "reportService")
public class ReportController {

    private static final Logger logger = LoggerFactory.getLogger(ReportController.class);
    private final ReportService service;
    private final PdfService pdfService;
    private final KpiService kpiService;

    /**
     * UNIVERSAL FALLBACK
     */
    public ResponseEntity<Object> reportFallback(Throwable t) {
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
     * Trigger report generation.
     */
    @PostMapping
    @RoleRequired({ "LOGISTICS_MANAGER", "FINANCE_OFFICER", "ADMIN" })
    public ResponseEntity<ReportResponseDTO> create(@RequestBody ReportRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(dto));
    }

    /**
     * List all reports.
     */
    @GetMapping
    @RoleRequired({ "LOGISTICS_MANAGER", "FINANCE_OFFICER", "ADMIN", "VIEWER", "DISPATCHER" })
    public ResponseEntity<List<ReportResponseDTO>> getAll() {
        return ResponseEntity.ok(service.getAll());
    }

    /**
     * Get a specific report by ID.
     */
    @GetMapping("/{id}")
    @RoleRequired({ "LOGISTICS_MANAGER", "FINANCE_OFFICER", "ADMIN", "VIEWER", "DISPATCHER" })
    public ResponseEntity<ReportResponseDTO> getById(@PathVariable Long id) {
        return ResponseEntity.ok(service.getById(id));
    }

    /**
     * Update report metadata.
     */
    @PutMapping("/{id}")
    @RoleRequired({ "ADMIN" })
    public ResponseEntity<ReportResponseDTO> update(@PathVariable Long id, @RequestBody ReportRequestDTO dto) {
        return ResponseEntity.ok(service.update(id, dto));
    }

    /**
     * Delete a report.
     */
    @DeleteMapping("/{id}")
    @RoleRequired({ "ADMIN" })
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/dynamic/driver/{driverId}")
    @RoleRequired({ "LOGISTICS_MANAGER", "DISPATCHER", "ADMIN" })
    public ResponseEntity<AnalyticsDTO> getDriverPerformance(
            @PathVariable String driverId) {
        return ResponseEntity.ok(service.getDriverPerformance(driverId));
    }

    // --- PDF EXPORT ENDPOINTS ---

    @GetMapping(value = "/export/kpi-summary", produces = MediaType.APPLICATION_PDF_VALUE)
    @RoleRequired({ "LOGISTICS_MANAGER", "ADMIN" })
    public ResponseEntity<byte[]> exportKpiSummary() {
        byte[] pdf = pdfService.generateKpiSummaryPdf(kpiService.getAll());
        HttpHeaders headers = new HttpHeaders();
        headers.setContentDispositionFormData("attachment", "system-kpi-summary.pdf");
        return new ResponseEntity<>(pdf, headers, HttpStatus.OK);
    }

    @GetMapping(value = "/export/driver/{driverId}", produces = MediaType.APPLICATION_PDF_VALUE)
    @RoleRequired({ "LOGISTICS_MANAGER", "ADMIN", "DISPATCHER" })
    public ResponseEntity<byte[]> exportDriverPerformance(@PathVariable String driverId) {
        AnalyticsDTO performance = service.getDriverPerformance(driverId);
        byte[] pdf = pdfService.generateDriverPerformancePdf(driverId, performance);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentDispositionFormData("attachment", "driver-performance-" + driverId + ".pdf");
        return new ResponseEntity<>(pdf, headers, HttpStatus.OK);
    }

    @GetMapping(value = "/export/analytics", produces = MediaType.APPLICATION_PDF_VALUE)
    @RoleRequired({ "LOGISTICS_MANAGER", "ADMIN", "DISPATCHER" })
    public ResponseEntity<byte[]> exportAnalytics() {
        AnalyticsDTO analytics = service.getSystemAnalytics();
        byte[] pdf = pdfService.generateAnalyticsPdf(analytics);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentDispositionFormData("attachment",
                "manifest-analytics-" + java.time.LocalDate.now() + ".pdf");
        return new ResponseEntity<>(pdf, headers, HttpStatus.OK);
    }
}