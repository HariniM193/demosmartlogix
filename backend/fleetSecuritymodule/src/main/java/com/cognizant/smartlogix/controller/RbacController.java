package com.cognizant.smartlogix.controller;

import com.cognizant.smartlogix.dto.rbac.PermissionRequest;
import com.cognizant.smartlogix.dto.rbac.PermissionResponse;
import com.cognizant.smartlogix.dto.rbac.RoleRequest;
import com.cognizant.smartlogix.dto.rbac.RoleResponse;
import com.cognizant.smartlogix.security.RoleRequired;
import com.cognizant.smartlogix.service.PermissionService;
import com.cognizant.smartlogix.service.RoleService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * API for managing roles and permissions.
 * Only ADMIN users can access these endpoints.
 */
@RestController
@RequestMapping("/auth/rbac")
@RequiredArgsConstructor
@ConditionalOnProperty(name = "smartlogix.auth.enabled", havingValue = "true", matchIfMissing = false)
public class RbacController {

    private final RoleService roleService;
    private final PermissionService permissionService;

    // ==================== ROLE ENDPOINTS ====================

    /**
     * Create a new role.
     * Only ADMIN can create roles.
     */
    @PostMapping("/roles")
    @RoleRequired({"ADMIN"})
    public ResponseEntity<RoleResponse> createRole(@Valid @RequestBody RoleRequest request) {
        RoleResponse response = roleService.createRole(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /**
     * Retrieve a role by ID.
     */
    @GetMapping("/roles/{id}")
    @RoleRequired({"ADMIN", "LOGISTICS_MANAGER"})
    public ResponseEntity<RoleResponse> getRole(@PathVariable Long id) {
        RoleResponse response = roleService.getRole(id);
        return ResponseEntity.ok(response);
    }

    /**
     * Retrieve a role by name.
     */
    @GetMapping("/roles/name/{roleName}")
    @RoleRequired({"ADMIN", "LOGISTICS_MANAGER"})
    public ResponseEntity<RoleResponse> getRoleByName(@PathVariable String roleName) {
        RoleResponse response = roleService.getRoleByName(roleName);
        return ResponseEntity.ok(response);
    }

    /**
     * List all roles.
     */
    @GetMapping("/roles")
    @RoleRequired({"ADMIN", "LOGISTICS_MANAGER"})
    public ResponseEntity<List<RoleResponse>> getAllRoles() {
        List<RoleResponse> roles = roleService.getAllRoles();
        return ResponseEntity.ok(roles);
    }

    /**
     * Update a role.
     * Only ADMIN can update roles.
     */
    @PutMapping("/roles/{id}")
    @RoleRequired({"ADMIN"})
    public ResponseEntity<RoleResponse> updateRole(
            @PathVariable Long id,
            @Valid @RequestBody RoleRequest request) {
        RoleResponse response = roleService.updateRole(id, request);
        return ResponseEntity.ok(response);
    }

    /**
     * Delete (deactivate) a role.
     * Only ADMIN can delete roles.
     */
    @DeleteMapping("/roles/{id}")
    @RoleRequired({"ADMIN"})
    public ResponseEntity<Void> deleteRole(@PathVariable Long id) {
        roleService.deleteRole(id);
        return ResponseEntity.noContent().build();
    }

    /**
     * Get permissions for a role.
     */
    @GetMapping("/roles/{roleName}/permissions")
    @RoleRequired({"ADMIN", "LOGISTICS_MANAGER"})
    public ResponseEntity<List<String>> getRolePermissions(@PathVariable String roleName) {
        List<String> permissions = roleService.getRolePermissions(roleName);
        return ResponseEntity.ok(permissions);
    }

    // ==================== PERMISSION ENDPOINTS ====================

    /**
     * Create a new permission.
     * Only ADMIN can create permissions.
     */
    @PostMapping("/permissions")
    @RoleRequired({"ADMIN"})
    public ResponseEntity<PermissionResponse> createPermission(@Valid @RequestBody PermissionRequest request) {
        PermissionResponse response = permissionService.createPermission(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /**
     * Retrieve a permission by ID.
     */
    @GetMapping("/permissions/{id}")
    @RoleRequired({"ADMIN", "LOGISTICS_MANAGER"})
    public ResponseEntity<PermissionResponse> getPermission(@PathVariable Long id) {
        PermissionResponse response = permissionService.getPermission(id);
        return ResponseEntity.ok(response);
    }

    /**
     * List all permissions.
     */
    @GetMapping("/permissions")
    @RoleRequired({"ADMIN", "LOGISTICS_MANAGER"})
    public ResponseEntity<List<PermissionResponse>> getAllPermissions() {
        List<PermissionResponse> permissions = permissionService.getAllPermissions();
        return ResponseEntity.ok(permissions);
    }

    /**
     * Get permissions by module.
     */
    @GetMapping("/permissions/module/{module}")
    @RoleRequired({"ADMIN", "LOGISTICS_MANAGER"})
    public ResponseEntity<List<PermissionResponse>> getPermissionsByModule(@PathVariable String module) {
        List<PermissionResponse> permissions = permissionService.getPermissionsByModule(module);
        return ResponseEntity.ok(permissions);
    }

    /**
     * Update a permission.
     * Only ADMIN can update permissions.
     */
    @PutMapping("/permissions/{id}")
    @RoleRequired({"ADMIN"})
    public ResponseEntity<PermissionResponse> updatePermission(
            @PathVariable Long id,
            @Valid @RequestBody PermissionRequest request) {
        PermissionResponse response = permissionService.updatePermission(id, request);
        return ResponseEntity.ok(response);
    }

    /**
     * Delete (deactivate) a permission.
     * Only ADMIN can delete permissions.
     */
    @DeleteMapping("/permissions/{id}")
    @RoleRequired({"ADMIN"})
    public ResponseEntity<Void> deletePermission(@PathVariable Long id) {
        permissionService.deletePermission(id);
        return ResponseEntity.noContent().build();
    }
}
