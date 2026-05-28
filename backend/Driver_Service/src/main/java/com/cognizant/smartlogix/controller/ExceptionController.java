package com.cognizant.smartlogix.controller;

import com.cognizant.smartlogix.dto.Driver.request.ExceptionReportRequest;
import com.cognizant.smartlogix.dto.Driver.response.ExceptionResponse;
import com.cognizant.smartlogix.dto.ResponseMapper;
import com.cognizant.smartlogix.model.DeliveryException;
import com.cognizant.smartlogix.security.RoleRequired;
import com.cognizant.smartlogix.service.ExceptionService;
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

@RestController
@RequestMapping("/api/v1/driver/exceptions")
@RequiredArgsConstructor
public class ExceptionController {

    private static final Logger logger = LoggerFactory.getLogger(ExceptionController.class);
    private final ExceptionService exceptionService;
    private final ResponseMapper mapper;

    /**
     * UNIVERSAL FALLBACK
     * Handles unexpected errors in Exception Reporting/Resolution.
     */
    public ResponseEntity<Object> exceptionFallback(Throwable t) {
        logger.error("Driver service operation failed. Reason: {}", t.getMessage());

        Map<String, Object> errorBody = new LinkedHashMap<>();
        errorBody.put("timestamp", LocalDateTime.now());
        errorBody.put("message", "Driver Service Error: " + t.getMessage());

        // Handle common microservice error scenarios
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

    @PostMapping("/report")
    @RoleRequired({"DRIVER"})
    public ResponseEntity<ExceptionResponse> reportException(
            @Valid @RequestBody ExceptionReportRequest request) {

        DeliveryException ex = exceptionService.reportException(
                request.fulfillmentId(),
                request.driverId(),
                request.reasonCode(),
                request.details()
        );

        return ResponseEntity.ok(mapper.toExceptionResponse(ex));
    }

    @GetMapping("/open")
    @RoleRequired({"DISPATCHER", "LOGISTICS_MANAGER", "ADMIN"})
    public ResponseEntity<List<ExceptionResponse>> getOpenExceptions() {
        List<DeliveryException> openEx = exceptionService.getOpenExceptions();
        return ResponseEntity.ok(mapper.toExceptionResponseList(openEx));
    }

    @RoleRequired({"DISPATCHER", "LOGISTICS_MANAGER", "ADMIN"})
    @PatchMapping("/{exceptionId}/resolve")
    public ResponseEntity<ExceptionResponse> resolveException(
            @PathVariable Long exceptionId,
            @RequestParam String notes) {

        DeliveryException resolvedEx = exceptionService.resolveException(exceptionId, notes);
        return ResponseEntity.ok(mapper.toExceptionResponse(resolvedEx));
    }

    @GetMapping("/reasons")
    public ResponseEntity<List<String>> getValidReasonCodes() {
        return ResponseEntity.ok(exceptionService.getAvailableReasonCodes());
    }

    @GetMapping("/escalated")
    @RoleRequired({"DISPATCHER", "LOGISTICS_MANAGER", "ADMIN"})
    public ResponseEntity<List<ExceptionResponse>> getEscalatedExceptions() {
        List<DeliveryException> escalated = exceptionService.getExceptionsByStatus("ESCALATED");
        return ResponseEntity.ok(mapper.toExceptionResponseList(escalated));
    }

    /**
     * Returns all exceptions raised by a specific driver.
     * Accessible by the driver themselves, and by ops/admin staff for oversight.
     */
    @GetMapping("/my-exceptions")
    @RoleRequired({"DRIVER", "DISPATCHER", "LOGISTICS_MANAGER", "ADMIN"})
    public ResponseEntity<List<ExceptionResponse>> getMyExceptions(@RequestParam String driverId) {
        List<DeliveryException> exceptions = exceptionService.getExceptionsByDriver(driverId);
        return ResponseEntity.ok(mapper.toExceptionResponseList(exceptions));
    }

    /**
     * Get all exceptions for a specific fulfillment.
     * Accessible by the customer who placed the order, the merchant, and ops staff.
     */
    @GetMapping("/fulfillment/{fulfillmentId}")
    @RoleRequired({"CUSTOMER", "MERCHANT", "DISPATCHER", "LOGISTICS_MANAGER", "ADMIN"})
    public ResponseEntity<List<ExceptionResponse>> getExceptionsByFulfillment(
            @PathVariable String fulfillmentId) {
        List<DeliveryException> exceptions = exceptionService.getExceptionsByFulfillmentId(fulfillmentId);
        return ResponseEntity.ok(mapper.toExceptionResponseList(exceptions));
    }

    /**
     * Manually escalate an exception to ESCALATED status.
     * Accessible by dispatchers and managers (also DRIVER to self-escalate urgent items).
     */
    @PatchMapping("/{exceptionId}/escalate")
    @RoleRequired({"DISPATCHER", "LOGISTICS_MANAGER", "ADMIN", "DRIVER"})
    public ResponseEntity<Void> escalateException(@PathVariable Long exceptionId) {
        exceptionService.escalateException(exceptionId);
        return ResponseEntity.noContent().build();
    }
}