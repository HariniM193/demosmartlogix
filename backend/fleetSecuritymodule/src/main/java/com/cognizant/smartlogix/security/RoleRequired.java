package com.cognizant.smartlogix.security;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Annotation for role-based access control (RBAC).
 * 
 * Maps endpoints to required roles based on actor capabilities.
 * 
 * Usage:
 *   @RoleRequired({"ADMIN", "LOGISTICS_MANAGER"})
 *   @PostMapping("/create")
 *   public ResponseEntity<...> create(...) { ... }
 */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface RoleRequired {
    String[] value();
}
