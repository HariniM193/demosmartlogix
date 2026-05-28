package com.cognizant.smartlogix.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import com.cognizant.smartlogix.client.fallback.UserClientFallback;

@FeignClient(name = "auth-service", fallback = UserClientFallback.class)
public interface UserClient {
    @GetMapping("/auth/exists/{id}")
    boolean existsById(@PathVariable("id") String id);
}
