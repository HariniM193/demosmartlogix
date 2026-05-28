package com.cognizant.smartlogix.controller;

import com.cognizant.smartlogix.model.AppNotification;
import com.cognizant.smartlogix.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Notification REST API.
 *
 * Inbound (from pricingrule-service / manifest-service via Feign):
 *   POST /api/notifications        — create a notification event
 *
 * Outbound (polled by the React frontend every 30 s):
 *   GET  /api/notifications/unread?role=DISPATCHER   — unread list
 *   GET  /api/notifications/count?role=DRIVER        — badge count
 *   GET  /api/notifications?role=DISPATCHER          — full history
 *   PATCH /api/notifications/{id}/read               — mark one read
 *   POST  /api/notifications/mark-all-read?role=X    — mark all read
 */
@Slf4j
@RestController
@RequestMapping({"/api/notifications", "/carrieradapter-service/api/notifications"})
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService service;

    /** Called by other services (pricingrule-service, manifest-service) to post an event. */
    @PostMapping
    public ResponseEntity<AppNotification> create(@RequestBody Map<String, String> body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(body));
    }

    /** Frontend polls this every 30 s — returns only unread notifications for the given role. */
    @GetMapping("/unread")
    public ResponseEntity<List<AppNotification>> getUnread(@RequestParam String role) {
        return ResponseEntity.ok(service.getUnread(role));
    }

    /** Unread count for the bell badge. */
    @GetMapping("/count")
    public ResponseEntity<Map<String, Long>> count(@RequestParam String role) {
        return ResponseEntity.ok(Map.of("unread", service.countUnread(role)));
    }

    /** Full notification history for a role (shown in dropdown).
     *  Omitting ?role returns everything — admin / debugging view. */
    @GetMapping
    public ResponseEntity<List<AppNotification>> getAll(
            @RequestParam(required = false) String role) {
        if (role != null && !role.isBlank()) {
            return ResponseEntity.ok(service.getAll(role));
        }
        return ResponseEntity.ok(service.getAll(null));
    }

    /** Mark a single notification as read (user clicked it). */
    @PatchMapping("/{id}/read")
    public ResponseEntity<AppNotification> markRead(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(service.markRead(id));
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    /** Dismiss all notifications for a role. */
    @PostMapping("/mark-all-read")
    public ResponseEntity<Void> markAllRead(@RequestParam String role) {
        service.markAllRead(role);
        return ResponseEntity.ok().build();
    }
}
