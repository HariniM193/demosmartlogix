package com.cognizant.smartlogix.controller;

import com.cognizant.smartlogix.model.AuditLog;
import com.cognizant.smartlogix.security.RoleRequired;
import com.cognizant.smartlogix.service.AuditLogService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Audit-log REST API (admin-only read + optional write).
 *
 *   GET  /api/audit-logs                          — all logs, newest first
 *   GET  /api/audit-logs?action=CREATE            — filter by action verb
 *   GET  /api/audit-logs?resourceType=CARRIER     — filter by resource type
 *   GET  /api/audit-logs?userId=42                — filter by user
 *   POST /api/audit-logs                          — create an entry (internal use)
 */
@Slf4j
@RestController
@RequestMapping({"/api/audit-logs", "/carrieradapter-service/api/audit-logs"})
@RequiredArgsConstructor
public class AuditLogController {

    private final AuditLogService service;

    /**
     * Returns audit log entries. Supports optional filters via query params.
     * Only one filter is applied at a time (priority: action > resourceType > userId).
     */
    @GetMapping
    @RoleRequired({"ADMIN", "SUPER_ADMIN", "FINANCE_OFFICER"})
    public ResponseEntity<List<AuditLog>> getAll(
            @RequestParam(required = false) String action,
            @RequestParam(required = false) String resourceType,
            @RequestParam(required = false) Long userId) {

        List<AuditLog> result;
        if (action != null && !action.isBlank()) {
            result = service.findByAction(action);
        } else if (resourceType != null && !resourceType.isBlank()) {
            result = service.findByResourceType(resourceType);
        } else if (userId != null) {
            result = service.findByUserId(userId);
        } else {
            result = service.findAll();
        }
        return ResponseEntity.ok(result);
    }

    /** Create an audit log entry (called internally by other services or admin tools). */
    @PostMapping
    @RoleRequired({"ADMIN", "SUPER_ADMIN"})
    public ResponseEntity<AuditLog> create(@RequestBody AuditLog entry) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(entry));
    }
}
