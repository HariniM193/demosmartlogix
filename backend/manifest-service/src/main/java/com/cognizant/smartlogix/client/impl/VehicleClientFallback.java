package com.cognizant.smartlogix.client.impl;

import com.cognizant.smartlogix.client.FleetClient;
import org.springframework.stereotype.Component;

/**
 * Fallback implementation of FleetClient (Vehicle Client).
 * Handles failures when Carrier Service is unavailable.
 */
@Component
public class VehicleClientFallback implements FleetClient {
    
    @Override
    public boolean existsById(String id) {
        // Log the failure so you know the circuit breaker triggered
        System.out.println("FALLBACK: Carrier Service is down. Cannot verify Vehicle ID: " + id);
        // Returning false prevents the manifest from being created with an unverified vehicle
        return false;
    }
}
