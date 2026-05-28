package com.cognizant.smartlogix.controller;

import com.cognizant.smartlogix.dto.FleetSec.response.AuthResponse;
import com.cognizant.smartlogix.dto.FleetSec.request.LoginRequest;
import com.cognizant.smartlogix.dto.FleetSec.request.RegisterRequest;
import com.cognizant.smartlogix.dto.FleetSec.response.ValidateResponse;
import com.cognizant.smartlogix.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping({"/auth", "/api/auth"})
@RequiredArgsConstructor
@ConditionalOnProperty(name = "smartlogix.auth.enabled", havingValue = "true", matchIfMissing = false)
public class AuthController {

    private final AuthService authService;
    private final com.cognizant.smartlogix.auth.repository.UserRepository userRepository;

    // POST /auth/register
    @PostMapping("/register")
    public ResponseEntity<String> register(
            @Valid @RequestBody RegisterRequest request) {
        String message = authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(message);
    }

    // POST /auth/login
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest request) {
        AuthResponse response = authService.login(request);
        return ResponseEntity.ok(response);
    }

    // GET /auth/validate?token=xxx
    @GetMapping("/validate")
    public ResponseEntity<ValidateResponse> validate(
            @RequestParam String token) {
        ValidateResponse response = authService.validate(token);
        return ResponseEntity.ok(response);
    }

    // GET /auth/user-context?token=xxx
    @GetMapping("/user-context")
    public ResponseEntity<ValidateResponse> getUserContext(
            @RequestParam String token) {
        ValidateResponse response = authService.getUserContext(token);
        return ResponseEntity.ok(response);
    }

    // GET /auth/exists/{id}
    @GetMapping("/exists/{id}")
    public boolean existsById(@PathVariable("id") String id) {
        try {
            return userRepository.existsById(Long.parseLong(id));
        } catch (NumberFormatException e) {
            return false;
        }
    }

    // GET /auth/users — list all users (ADMIN only)
    @GetMapping("/users")
    public ResponseEntity<?> getAllUsers() {
        if (!isAdminRole()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Insufficient permissions — ADMIN role required."));
        }
        List<Map<String, Object>> result = userRepository.findAll().stream().map(u -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id",       u.getId());
            m.put("username", u.getUsername());
            m.put("role",     u.getRole());
            return m;
        }).collect(Collectors.toList());
        return ResponseEntity.ok(result);
    }

    // PATCH /auth/users/{username}/role?role=DISPATCHER — update a user's role (ADMIN only)
    @PatchMapping("/users/{username}/role")
    public ResponseEntity<?> updateUserRole(
            @PathVariable String username,
            @RequestParam String role) {
        if (!isAdminRole()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Insufficient permissions — ADMIN role required."));
        }
        return userRepository.findByUsername(username)
                .<ResponseEntity<?>>map(user -> {
                    user.setRole(role.toUpperCase());
                    userRepository.save(user);
                    return ResponseEntity.ok(Map.of(
                            "message", "Role updated successfully.",
                            "username", username,
                            "newRole", role.toUpperCase()
                    ));
                })
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("message", "User not found: " + username)));
    }

    // DELETE /auth/users/{username} — delete a non-admin user (ADMIN only)
    @DeleteMapping("/users/{username}")
    public ResponseEntity<?> deleteUser(@PathVariable String username) {
        if (!isAdminRole()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Insufficient permissions — ADMIN role required."));
        }
        return userRepository.findByUsername(username)
                .<ResponseEntity<?>>map(user -> {
                    if ("ADMIN".equalsIgnoreCase(user.getRole())) {
                        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                                .body(Map.of("message", "Admin accounts cannot be deleted."));
                    }
                    userRepository.delete(user);
                    return ResponseEntity.ok(Map.of("message", "User deleted.", "username", username));
                })
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("message", "User not found: " + username)));
    }

    // ── Private helper ────────────────────────────────────────────────────────
    private boolean isAdminRole() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) return false;
        return auth.getAuthorities().stream().anyMatch(a ->
                a.getAuthority().equals("ROLE_ADMIN"));
    }
}