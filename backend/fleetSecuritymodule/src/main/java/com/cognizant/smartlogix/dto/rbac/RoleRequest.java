package com.cognizant.smartlogix.dto.rbac;

import jakarta.validation.constraints.NotBlank;
import java.util.List;

public record RoleRequest(
        @NotBlank(message = "Role name cannot be empty")
        String roleName,

        @NotBlank(message = "Description cannot be empty")
        String description,

        List<String> permissions
) {}
