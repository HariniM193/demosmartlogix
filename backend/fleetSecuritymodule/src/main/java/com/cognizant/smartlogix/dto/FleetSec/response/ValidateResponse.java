package com.cognizant.smartlogix.dto.FleetSec.response;

public record ValidateResponse(
        boolean valid,
        String username,
        String role
) {}
