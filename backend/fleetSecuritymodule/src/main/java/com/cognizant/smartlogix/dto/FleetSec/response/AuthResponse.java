package com.cognizant.smartlogix.dto.FleetSec.response;

public record AuthResponse(
        String token,
        String username,
        String role,
        Long userId
) {}