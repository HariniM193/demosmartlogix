package com.cognizant.smartlogix.client;

import com.cognizant.smartlogix.client.impl.DepotClientFallback;
import com.cognizant.smartlogix.dto.manifest.DepotCoordinatesDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * Feign client for Manager Service - Depot validation.
 * Used by manifest service to validate depot IDs.
 */
@FeignClient(name = "manager-service", fallback = DepotClientFallback.class)
public interface DepotClient {
    @GetMapping("/api/depots/exists/{id}")
    boolean existsById(@PathVariable("id") Long id);

    @GetMapping("/api/depots/coordinates/{id}")
    DepotCoordinatesDTO getDepotCoordinates(@PathVariable("id") Long id);
}