package com.cognizant.smartlogix.service;

import com.cognizant.smartlogix.model.AuditLog;

import java.util.List;

public interface AuditLogService {

    /** Return all audit entries, newest first. */
    List<AuditLog> findAll();

    /** Filter by action verb (case-insensitive). */
    List<AuditLog> findByAction(String action);

    /** Filter by resource type (case-insensitive). */
    List<AuditLog> findByResourceType(String resourceType);

    /** Filter by userId. */
    List<AuditLog> findByUserId(Long userId);

    /** Persist a new audit entry (used internally or by other services). */
    AuditLog create(AuditLog entry);
}
