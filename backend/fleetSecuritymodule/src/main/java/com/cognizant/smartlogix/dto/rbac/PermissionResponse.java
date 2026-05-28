package com.cognizant.smartlogix.dto.rbac;

public record PermissionResponse(
        Long id,
        String code,
        String description,
        String module,
        Boolean active
) {}
