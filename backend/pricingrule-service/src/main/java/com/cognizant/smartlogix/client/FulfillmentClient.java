package com.cognizant.smartlogix.client;

import com.cognizant.smartlogix.client.impl.FulfillmentClientFallback;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * Feign client for Manager Service - Fulfillment validation.
 * Used by pricing rule service to validate fulfillment IDs.
 */
@FeignClient(name = "manager-service", fallback = FulfillmentClientFallback.class)
public interface FulfillmentClient {

    @GetMapping("/api/fulfillments/exists/{id}")
    boolean existsById(@PathVariable("id") String id);

    /**
     * Returns the current status string of a fulfillment (e.g. DELIVERED, PENDING).
     * Used by return creation to ensure only delivered orders can be returned.
     * Returns null when the manager-service is unavailable (handled by fallback).
     */
    @GetMapping("/api/fulfillments/{id}/status")
    String getFulfillmentStatus(@PathVariable("id") String id);

    @org.springframework.web.bind.annotation.PatchMapping("/api/fulfillments/{id}/status")
    void updateFulfillmentStatus(@PathVariable("id") String id,
                                 @org.springframework.web.bind.annotation.RequestParam("status") String status);
}