package com.cognizant.smartlogix.service;

import com.cognizant.smartlogix.dto.FleetSec.response.AuthResponse;
import com.cognizant.smartlogix.dto.FleetSec.request.LoginRequest;
import com.cognizant.smartlogix.dto.FleetSec.request.RegisterRequest;
import com.cognizant.smartlogix.dto.FleetSec.response.ValidateResponse;

public interface AuthService {

    // registers a new user — returns success message
    String register(RegisterRequest request);

    // logs in a user — returns JWT token + username + role
    AuthResponse login(LoginRequest request);

    // validates a token — returns valid true/false + username + role
    ValidateResponse validate(String token);

    // returns who is making the request from the token
    ValidateResponse getUserContext(String token);
}