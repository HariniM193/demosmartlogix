package com.cognizant.smartlogix.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import com.cognizant.smartlogix.client.FulfilmentClientFallback;

@FeignClient(name = "manager-service" , fallback = FulfilmentClientFallback.class)
public interface FulfillmentClient {
    @GetMapping("/api/fulfillments/exists/{id}")
    boolean existsById(@PathVariable("id") String id);

    @PatchMapping("/api/fulfillments/{id}/status")
    void updateFulfillmentStatus(@PathVariable("id") String id, @RequestParam("status") String status);
}
