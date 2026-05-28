package com.cognizant.smartlogix.dto.rbac;

import java.util.List;

/**
 * Enhanced user context response with permissions and role details.
 */
public record EnhancedUserContext(
        String username,
        String role,
        List<String> permissions,
        Boolean isAuthenticated
) {}
