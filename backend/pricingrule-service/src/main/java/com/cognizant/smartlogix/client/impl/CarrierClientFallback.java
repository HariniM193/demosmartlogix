package com.cognizant.smartlogix.client.impl; // REMOVE "main.java." from the start

import com.cognizant.smartlogix.client.CarrierClient;
import org.springframework.stereotype.Component;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
public class CarrierClientFallback implements CarrierClient {
    @Override
    public boolean existsById(String id) {
        log.warn("Carrier Service is DOWN. Deferring existence check for Carrier ID: {}", id);
        return true; 
    }
}