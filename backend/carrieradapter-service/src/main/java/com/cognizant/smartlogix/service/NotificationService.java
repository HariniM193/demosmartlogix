package com.cognizant.smartlogix.service;

import com.cognizant.smartlogix.model.AppNotification;

import java.util.List;
import java.util.Map;

public interface NotificationService {

    /** Create a new notification (called by other services via REST). */
    AppNotification create(Map<String, String> body);

    /** Unread notifications for a role — polled every ~30s by the frontend. */
    List<AppNotification> getUnread(String role);

    /** Full notification history for a role. */
    List<AppNotification> getAll(String role);

    /** Unread count for a role (badge). */
    long countUnread(String role);

    /** Mark a single notification as read. */
    AppNotification markRead(Long id);

    /** Mark all notifications as read for a role. */
    void markAllRead(String role);
}
