package com.cognizant.smartlogix.dto.rbac;

import jakarta.validation.constraints.NotBlank;

public record PermissionRequest(
        @NotBlank(message = "Permission code cannot be empty")
        String code,

        @NotBlank(message = "Description cannot be empty")
        String description,

        @NotBlank(message = "Module cannot be empty")
        String module
) {}
