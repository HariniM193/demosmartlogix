package com.cognizant.smartlogix.client;

import com.cognizant.smartlogix.client.impl.VehicleClientFallback;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * Feign client for Carrier Service - Vehicle validation.
 * Used by manifest service to validate vehicle IDs.
 */
@FeignClient(name = "carrier-service", fallback = VehicleClientFallback.class)
public interface FleetClient {

    @GetMapping("/api/vehicles/exists/{id}")
    boolean existsById(@PathVariable("id") String id);

}
