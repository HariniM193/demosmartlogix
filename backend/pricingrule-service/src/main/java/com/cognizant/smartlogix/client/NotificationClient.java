package com.cognizant.smartlogix.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import java.util.Map;

/**
 * Feign client for the carrieradapter-service Notification API.
 * Called after a carrier booking is created to notify the DISPATCHER.
 */
@FeignClient(name = "carrieradapter-service")
public interface NotificationClient {
    @PostMapping("/api/notifications")
    void createNotification(@RequestBody Map<String, String> body);
}
