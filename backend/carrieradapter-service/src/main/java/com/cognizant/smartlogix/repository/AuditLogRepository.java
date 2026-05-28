package com.cognizant.smartlogix.repository;

import com.cognizant.smartlogix.model.AuditLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

    List<AuditLog> findByOrderByTimestampDesc();

    List<AuditLog> findByActionIgnoreCaseOrderByTimestampDesc(String action);

    List<AuditLog> findByResourceTypeIgnoreCaseOrderByTimestampDesc(String resourceType);

    List<AuditLog> findByUserIdOrderByTimestampDesc(Long userId);
}
