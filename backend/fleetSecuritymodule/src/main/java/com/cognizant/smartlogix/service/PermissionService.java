package com.cognizant.smartlogix.service;

import com.cognizant.smartlogix.dto.rbac.PermissionRequest;
import com.cognizant.smartlogix.dto.rbac.PermissionResponse;
import java.util.List;

public interface PermissionService {
    PermissionResponse createPermission(PermissionRequest request);
    PermissionResponse getPermission(Long id);
    List<PermissionResponse> getAllPermissions();
    List<PermissionResponse> getPermissionsByModule(String module);
    PermissionResponse updatePermission(Long id, PermissionRequest request);
    void deletePermission(Long id);
}
