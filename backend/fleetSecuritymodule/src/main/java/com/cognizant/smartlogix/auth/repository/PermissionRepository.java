package com.cognizant.smartlogix.auth.repository;

import com.cognizant.smartlogix.auth.model.Permission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PermissionRepository extends JpaRepository<Permission, Long> {
    Optional<Permission> findByCode(String code);
    List<Permission> findAllByModule(String module);
    List<Permission> findAllByActive(Boolean active);
}
