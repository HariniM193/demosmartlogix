package com.cognizant.smartlogix.client;

import com.cognizant.smartlogix.client.impl.DriverClientFallback;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * Feign client for Carrier Service - Driver validation.
 * Used by manifest service to validate driver IDs.
 */
@FeignClient(name = "carrier-service",contextId = "driverClient", fallback = DriverClientFallback.class)
public interface AccountClient {
    @GetMapping("/api/drivers/exists/{id}")
    boolean existsById(@PathVariable("id") String id);
}