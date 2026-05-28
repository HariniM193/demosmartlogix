package com.cognizant.smartlogix.service;

import com.cognizant.smartlogix.dto.rbac.RoleRequest;
import com.cognizant.smartlogix.dto.rbac.RoleResponse;
import java.util.List;

public interface RoleService {
    RoleResponse createRole(RoleRequest request);
    RoleResponse getRole(Long id);
    RoleResponse getRoleByName(String roleName);
    List<RoleResponse> getAllRoles();
    RoleResponse updateRole(Long id, RoleRequest request);
    void deleteRole(Long id);
    List<String> getRolePermissions(String roleName);
}
