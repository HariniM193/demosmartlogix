package com.cognizant.smartlogix.security;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Arrays;

/**
 * Universal RBAC interceptor — shared by all services via the auth-service dependency.
 * Checks if the authenticated user's role matches the @RoleRequired annotation on the endpoint.
 */
@Component
@Slf4j
public class UniversalRoleInterceptor implements HandlerInterceptor {

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler)
            throws Exception {

        if (!(handler instanceof HandlerMethod)) {
            return true;
        }

        HandlerMethod handlerMethod = (HandlerMethod) handler;
        RoleRequired roleRequired = handlerMethod.getMethodAnnotation(RoleRequired.class);

        // If endpoint doesn't require a specific role, allow access
        if (roleRequired == null) {
            return true;
        }

        // Get authenticated user from SecurityContext (set by JwtFilter)
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "User not authenticated");
            return false;
        }

        // Extract user role from authentication object
        String userRole = auth.getAuthorities().stream()
                .map(ga -> ga.getAuthority().replace("ROLE_", ""))
                .findFirst()
                .orElse(null);

        if (userRole == null) {
            response.sendError(HttpServletResponse.SC_FORBIDDEN, "No role assigned to user");
            return false;
        }

        // Check if user's role is in the required roles
        String[] requiredRoles = roleRequired.value();
        boolean hasRequiredRole = Arrays.asList(requiredRoles).contains(userRole);

        if (!hasRequiredRole) {
            log.warn("Access denied for user with role '{}' attempting to access {}",
                    userRole, request.getRequestURI());
            response.sendError(HttpServletResponse.SC_FORBIDDEN,
                    "User role '" + userRole + "' is not authorized. Required: "
                            + Arrays.toString(requiredRoles));
            return false;
        }

        return true;
    }
}
