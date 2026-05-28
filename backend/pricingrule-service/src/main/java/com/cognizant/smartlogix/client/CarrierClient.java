package com.cognizant.smartlogix.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import com.cognizant.smartlogix.client.impl.CarrierClientFallback;
/**
 * Feign client for Carrier Service - Carrier validation.
 * Used by pricing rule and carrier adapter services to validate carrier IDs.
 */
@FeignClient(name = "carrier-service", fallback = CarrierClientFallback.class)
public interface CarrierClient {

    @GetMapping("/api/carriers/exists/{id}")
    boolean existsById(@PathVariable("id") String id); 
    
}

