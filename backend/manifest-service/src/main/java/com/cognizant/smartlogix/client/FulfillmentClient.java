package com.cognizant.smartlogix.client;

import com.cognizant.smartlogix.client.impl.FulfilmentClientFallback;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "manager-service" , fallback = FulfilmentClientFallback.class)
public interface FulfillmentClient {
    @GetMapping("/api/fulfillments/exists/{id}")
    boolean existsById(@PathVariable("id") String id);
}
