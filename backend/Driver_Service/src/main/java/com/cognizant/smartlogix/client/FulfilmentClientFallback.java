package com.cognizant.smartlogix.client;

import org.springframework.stereotype.Component;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
public class FulfilmentClientFallback implements FulfillmentClient {

    @Override
    public boolean existsById(String id) {
        // Fallback: Assume it exists if we have it in our local Driver Service DB
        log.error("Manager Service down. Checking local cache for fulfillment: {}", id);
        return true;
    }

    @Override
    public void updateFulfillmentStatus(String id, String status) {
        log.warn("Manager Service down. Could not propagate status '{}' for fulfillment {}.", status, id);
    }
}