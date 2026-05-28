package com.cognizant.smartlogix.service.impl;

import com.cognizant.smartlogix.model.AppNotification;
import com.cognizant.smartlogix.model.AuditLog;
import com.cognizant.smartlogix.repository.AppNotificationRepository;
import com.cognizant.smartlogix.repository.AuditLogRepository;
import com.cognizant.smartlogix.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationServiceImpl implements NotificationService {

    private final AppNotificationRepository repo;
    private final AuditLogRepository auditRepo;

    @Override
    @Transactional
    public AppNotification create(Map<String, String> body) {
        AppNotification n = AppNotification.builder()
                .role(body.getOrDefault("role", "GENERAL").toUpperCase())
                .type(body.getOrDefault("type", "EVENT"))
                .message(body.get("message"))
                .relatedId(body.get("relatedId"))
                .read(false)
                .build();
        AppNotification saved = repo.save(n);
        log.info("Notification created — type: {} role: {} relatedId: {}", saved.getType(), saved.getRole(), saved.getRelatedId());

        // Write an audit log entry — action = the notification type so the audit tab
        // shows meaningful verbs (CARRIER_BOOKED, CARRIER_STATUS_UPDATE, etc.)
        try {
            String msg = saved.getMessage() != null ? saved.getMessage() : "";
            // Keep details_json under 255 chars (column limit)
            String details = "{\"role\":\"" + saved.getRole()
                    + "\",\"msg\":\"" + msg.replace("\"", "'").substring(0, Math.min(msg.length(), 180))
                    + "\",\"relatedId\":\"" + (saved.getRelatedId() != null ? saved.getRelatedId() : "") + "\"}";
            AuditLog audit = AuditLog.builder()
                    .action(saved.getType())                // e.g. CARRIER_BOOKED, CARRIER_STATUS_UPDATE
                    .resourceType("NOTIFICATION")
                    .resourceId(saved.getRelatedId())       // e.g. booking ID
                    .detailsJson(details)
                    .timestamp(LocalDateTime.now())
                    .build();
            auditRepo.save(audit);
        } catch (Exception ex) {
            log.warn("Failed to write audit log for notification #{}: {}", saved.getId(), ex.getMessage());
        }

        return saved;
    }

    @Override
    public List<AppNotification> getUnread(String role) {
        return repo.findByRoleAndReadFalseOrderByCreatedAtDesc(role.toUpperCase());
    }

    @Override
    public List<AppNotification> getAll(String role) {
        if (role == null || role.isBlank()) {
            return repo.findAllByOrderByCreatedAtDesc();
        }
        return repo.findByRoleOrderByCreatedAtDesc(role.toUpperCase());
    }

    @Override
    public long countUnread(String role) {
        return repo.countByRoleAndReadFalse(role.toUpperCase());
    }

    @Override
    @Transactional
    public AppNotification markRead(Long id) {
        AppNotification n = repo.findById(id)
                .orElseThrow(() -> new RuntimeException("Notification #" + id + " not found"));
        n.setRead(true);
        return repo.save(n);
    }

    @Override
    @Transactional
    public void markAllRead(String role) {
        List<AppNotification> unread = repo.findByRoleAndReadFalseOrderByCreatedAtDesc(role.toUpperCase());
        unread.forEach(n -> n.setRead(true));
        repo.saveAll(unread);
    }
}
