package com.cognizant.smartlogix.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * Persistent audit-log record.
 * Maps to the audit_log table created in V20260414100000__reporting.sql.
 * Records every system action: who did what, on which resource, and when.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "audit_log")
public class AuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "audit_id")
    private Long auditId;

    /** ID of the user who triggered the action (nullable for system events). */
    @Column(name = "user_id")
    private Long userId;

    /** Verb describing the action, e.g. CREATE, UPDATE, DELETE, LOGIN. */
    @Column(name = "action")
    private String action;

    /** The type of resource affected, e.g. PRICING_RULE, CARRIER, MANIFEST. */
    @Column(name = "resource_type")
    private String resourceType;

    /** The ID of the resource affected. */
    @Column(name = "resource_id")
    private String resourceId;

    /** Optional JSON payload with extra detail (diff, request body snapshot, etc.). */
    @Column(name = "details_json")
    private String detailsJson;

    /** When the action occurred. */
    @Column(name = "timestamp")
    private LocalDateTime timestamp;

    @PrePersist
    void prePersist() {
        if (timestamp == null) timestamp = LocalDateTime.now();
    }
}
