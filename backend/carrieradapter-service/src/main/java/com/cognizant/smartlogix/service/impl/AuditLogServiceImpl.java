package com.cognizant.smartlogix.service.impl;

import com.cognizant.smartlogix.model.AuditLog;
import com.cognizant.smartlogix.repository.AuditLogRepository;
import com.cognizant.smartlogix.service.AuditLogService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AuditLogServiceImpl implements AuditLogService {

    private final AuditLogRepository repository;

    @Override
    public List<AuditLog> findAll() {
        return repository.findByOrderByTimestampDesc();
    }

    @Override
    public List<AuditLog> findByAction(String action) {
        return repository.findByActionIgnoreCaseOrderByTimestampDesc(action);
    }

    @Override
    public List<AuditLog> findByResourceType(String resourceType) {
        return repository.findByResourceTypeIgnoreCaseOrderByTimestampDesc(resourceType);
    }

    @Override
    public List<AuditLog> findByUserId(Long userId) {
        return repository.findByUserIdOrderByTimestampDesc(userId);
    }

    @Override
    public AuditLog create(AuditLog entry) {
        return repository.save(entry);
    }
}
