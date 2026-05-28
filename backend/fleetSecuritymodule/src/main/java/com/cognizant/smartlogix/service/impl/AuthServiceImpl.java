package com.cognizant.smartlogix.service.impl;

import com.cognizant.smartlogix.dto.FleetSec.response.AuthResponse;
import com.cognizant.smartlogix.dto.FleetSec.request.LoginRequest;
import com.cognizant.smartlogix.dto.FleetSec.request.RegisterRequest;
import com.cognizant.smartlogix.dto.FleetSec.response.ValidateResponse;
import com.cognizant.smartlogix.exception.FleetSec.UserNotFoundException;
import com.cognizant.smartlogix.auth.model.AppUser;
import com.cognizant.smartlogix.auth.repository.UserRepository;
import com.cognizant.smartlogix.security.JwtUtil;
import com.cognizant.smartlogix.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@ConditionalOnProperty(name = "smartlogix.auth.enabled", havingValue = "true", matchIfMissing = false)
public class AuthServiceImpl implements AuthService {

    private final UserRepository        userRepository;
    private final JwtUtil               jwtUtil;
    private final BCryptPasswordEncoder passwordEncoder;

    @Override
    public String register(RegisterRequest request) {

        // check if username already exists
        if (userRepository.findByUsername(request.username()).isPresent()) {
            throw new RuntimeException("Username already exists: " + request.username());
        }

        // create new user — hash the password before saving
        AppUser user = new AppUser();
        user.setUsername(request.username());
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setRole(request.role());

        userRepository.save(user);
        return "User registered successfully";
    }

    @Override
    public AuthResponse login(LoginRequest request) {

        // find user by username — throw exception if not found
        AppUser user = userRepository.findByUsername(request.username())
                .orElseThrow(() -> new UserNotFoundException(
                        "User not found: " + request.username()));

        // check password matches the stored hash
        if (!passwordEncoder.matches(request.password(), user.getPassword())) {
            throw new RuntimeException("Invalid password");
        }

        // generate JWT token with username + role inside
        String token = jwtUtil.generateToken(user.getUsername(), user.getRole());

        return new AuthResponse(token, user.getUsername(), user.getRole(), user.getId());
    }

    @Override
    public ValidateResponse validate(String token) {

        boolean isValid = jwtUtil.validateToken(token);

        if (!isValid) {
            return new ValidateResponse(false, null, null);
        }

        String username = jwtUtil.extractUsername(token);
        String role     = jwtUtil.extractRole(token);

        return new ValidateResponse(true, username, role);
    }

    @Override
    public ValidateResponse getUserContext(String token) {

        if (!jwtUtil.validateToken(token)) {
            throw new RuntimeException("Invalid or expired token");
        }

        String username = jwtUtil.extractUsername(token);
        String role     = jwtUtil.extractRole(token);

        return new ValidateResponse(true, username, role);
    }
}