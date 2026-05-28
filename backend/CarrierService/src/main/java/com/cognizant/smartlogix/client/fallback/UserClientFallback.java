package com.cognizant.smartlogix.client.fallback;

import com.cognizant.smartlogix.client.UserClient;
import org.springframework.stereotype.Component;

@Component
public class UserClientFallback implements UserClient {
    @Override
    public boolean existsById(String id) {
        // Fallback to false to prevent orphaned drivers 
        // if we can't verify the user.
        return false;
    }
}