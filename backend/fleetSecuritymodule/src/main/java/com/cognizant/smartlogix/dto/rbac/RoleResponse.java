package com.cognizant.smartlogix.dto.rbac;

import java.util.List;

public record RoleResponse(
        Long id,
        String roleName,
        String description,
        List<String> permissions,
        Boolean active
) {}
