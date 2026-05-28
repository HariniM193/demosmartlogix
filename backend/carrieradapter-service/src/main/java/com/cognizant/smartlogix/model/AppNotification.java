package com.cognizant.smartlogix.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * Persistent notification record.
 * Used to deliver event-driven pings (carrier booked, manifest created/dispatched)
 * to the appropriate role (DISPATCHER, DRIVER) via REST polling from the frontend.
 * No Kafka — simple DB-backed store with a polling endpoint.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "app_notification")
public class AppNotification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Target role: DISPATCHER, DRIVER, ADMIN, etc. */
    private String role;

    /** Event type: CARRIER_BOOKED, MANIFEST_CREATED, MANIFEST_DISPATCHED */
    private String type;

    /** Human-readable message shown in the notification dropdown. */
    @Column(length = 512)
    private String message;

    /** Related entity ID (bookingId, manifestId, etc.) for deep-linking. */
    private String relatedId;

    @Column(name="`read`",nullable = false)
    private boolean read = false;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    void prePersist() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }
}
