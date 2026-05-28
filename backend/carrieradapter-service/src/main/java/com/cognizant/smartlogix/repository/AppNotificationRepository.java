package com.cognizant.smartlogix.repository;

import com.cognizant.smartlogix.model.AppNotification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AppNotificationRepository extends JpaRepository<AppNotification, Long> {

    List<AppNotification> findByRoleAndReadFalseOrderByCreatedAtDesc(String role);

    List<AppNotification> findByRoleOrderByCreatedAtDesc(String role);

    /** All notifications across all roles, newest first (admin view). */
    List<AppNotification> findAllByOrderByCreatedAtDesc();

    long countByRoleAndReadFalse(String role);
}
