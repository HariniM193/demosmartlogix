package com.cognizant.smartlogix.service.impl;

import com.cognizant.smartlogix.dto.rbac.RoleRequest;
import com.cognizant.smartlogix.dto.rbac.RoleResponse;
import com.cognizant.smartlogix.auth.model.Role;
import com.cognizant.smartlogix.auth.repository.RoleRepository;
import com.cognizant.smartlogix.service.RoleService;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@ConditionalOnProperty(name = "smartlogix.auth.enabled", havingValue = "true", matchIfMissing = false)
public class RoleServiceImpl implements RoleService {

    private final RoleRepository roleRepository;
    private final ObjectMapper objectMapper;

    @Override
    public RoleResponse createRole(RoleRequest request) {
        Role role = new Role();
        role.setRoleName(request.roleName());
        role.setDescription(request.description());
        role.setPermissions(serializePermissions(request.permissions()));
        role.setActive(true);

        Role saved = roleRepository.save(role);
        return mapToResponse(saved);
    }

    @Override
    public RoleResponse getRole(Long id) {
        Role role = roleRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Role not found with id: " + id));
        return mapToResponse(role);
    }

    @Override
    public RoleResponse getRoleByName(String roleName) {
        Role role = roleRepository.findByRoleName(roleName)
                .orElseThrow(() -> new RuntimeException("Role not found: " + roleName));
        return mapToResponse(role);
    }

    @Override
    public List<RoleResponse> getAllRoles() {
        return roleRepository.findAll().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public RoleResponse updateRole(Long id, RoleRequest request) {
        Role role = roleRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Role not found with id: " + id));

        role.setRoleName(request.roleName());
        role.setDescription(request.description());
        role.setPermissions(serializePermissions(request.permissions()));

        Role updated = roleRepository.save(role);
        return mapToResponse(updated);
    }

    @Override
    public void deleteRole(Long id) {
        Role role = roleRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Role not found with id: " + id));
        role.setActive(false);
        roleRepository.save(role);
    }

    @Override
    public List<String> getRolePermissions(String roleName) {
        Role role = roleRepository.findByRoleName(roleName)
                .orElseThrow(() -> new RuntimeException("Role not found: " + roleName));
        return deserializePermissions(role.getPermissions());
    }

    private RoleResponse mapToResponse(Role role) {
        return new RoleResponse(
                role.getId(),
                role.getRoleName(),
                role.getDescription(),
                deserializePermissions(role.getPermissions()),
                role.getActive()
        );
    }

    private String serializePermissions(List<String> permissions) {
        try {
            return objectMapper.writeValueAsString(permissions);
        } catch (Exception e) {
            return "[]";
        }
    }

    private List<String> deserializePermissions(String permissionsJson) {
        try {
            if (permissionsJson == null || permissionsJson.isEmpty()) {
                return List.of();
            }
            return objectMapper.readValue(permissionsJson, new TypeReference<List<String>>(){});
        } catch (Exception e) {
            return List.of();
        }
    }
}
