package com.cognizant.smartlogix.service.impl;

import com.cognizant.smartlogix.dto.rbac.PermissionRequest;
import com.cognizant.smartlogix.dto.rbac.PermissionResponse;
import com.cognizant.smartlogix.auth.model.Permission;
import com.cognizant.smartlogix.auth.repository.PermissionRepository;
import com.cognizant.smartlogix.service.PermissionService;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@ConditionalOnProperty(name = "smartlogix.auth.enabled", havingValue = "true", matchIfMissing = false)
public class PermissionServiceImpl implements PermissionService {

    private final PermissionRepository permissionRepository;

    @Override
    public PermissionResponse createPermission(PermissionRequest request) {
        Permission permission = new Permission();
        permission.setCode(request.code());
        permission.setDescription(request.description());
        permission.setModule(request.module());
        permission.setActive(true);

        Permission saved = permissionRepository.save(permission);
        return mapToResponse(saved);
    }

    @Override
    public PermissionResponse getPermission(Long id) {
        Permission permission = permissionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Permission not found with id: " + id));
        return mapToResponse(permission);
    }

    @Override
    public List<PermissionResponse> getAllPermissions() {
        return permissionRepository.findAll().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public List<PermissionResponse> getPermissionsByModule(String module) {
        return permissionRepository.findAllByModule(module).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public PermissionResponse updatePermission(Long id, PermissionRequest request) {
        Permission permission = permissionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Permission not found with id: " + id));

        permission.setCode(request.code());
        permission.setDescription(request.description());
        permission.setModule(request.module());

        Permission updated = permissionRepository.save(permission);
        return mapToResponse(updated);
    }

    @Override
    public void deletePermission(Long id) {
        Permission permission = permissionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Permission not found with id: " + id));
        permission.setActive(false);
        permissionRepository.save(permission);
    }

    private PermissionResponse mapToResponse(Permission permission) {
        return new PermissionResponse(
                permission.getId(),
                permission.getCode(),
                permission.getDescription(),
                permission.getModule(),
                permission.getActive()
        );
    }
}
