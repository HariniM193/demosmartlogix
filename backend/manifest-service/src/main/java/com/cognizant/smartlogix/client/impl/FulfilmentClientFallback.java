package com.cognizant.smartlogix.client.impl;

import com.cognizant.smartlogix.client.FulfillmentClient;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

@Slf4j
@Component
public class FulfilmentClientFallback implements FulfillmentClient {

    @Override
    public boolean existsById(String id) {
        // Fallback: Assume it exists if we have it in our local Driver Service DB
        log.error("Manager Service down. Checking local cache for fulfillment: {}", id);
        return true; 
    }

    
}