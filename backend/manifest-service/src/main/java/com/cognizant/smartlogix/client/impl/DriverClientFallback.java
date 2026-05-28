package com.cognizant.smartlogix.client.impl;

import com.cognizant.smartlogix.client.AccountClient;
import org.springframework.stereotype.Component;

/**
 * Fallback implementation of AccountClient (Driver Client).
 * Handles failures when Carrier Service is unavailable.
 */
@Component
public class DriverClientFallback implements AccountClient {

    @Override
    public boolean existsById(String id) {
        // Log the failure so you know the circuit breaker triggered
        System.out.println("FALLBACK: Carrier Service is down. Cannot verify Driver ID: " + id);
        // Returning false prevents the manifest from being created with an unverified driver
        return false;
    }
}
