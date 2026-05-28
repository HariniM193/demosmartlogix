package com.cognizant.smartlogix.client.impl;

import com.cognizant.smartlogix.client.FulfillmentClient;
import org.springframework.stereotype.Component;

@Component
public class FulfillmentClientFallback implements FulfillmentClient {
    @Override
    public boolean existsById(String id) {
        // Log the failure and return a safe default (false)
        System.out.println("Manager Service is down! Fulfillment validation falling back to default 'false'.");
        return false;
    }

    @Override
    public String getFulfillmentStatus(String id) {
        System.out.println("Manager Service is down! getFulfillmentStatus falling back to null for ID: " + id);
        return null;
    }

    @Override
    public void updateFulfillmentStatus(String id, String status) {
        System.out.println("Manager Service is down! updateFulfillmentStatus skipped for ID: " + id);
    }
}
