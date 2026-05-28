package com.cognizant.smartlogix.config;

import com.cognizant.smartlogix.auth.model.AppUser;
import com.cognizant.smartlogix.auth.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "smartlogix.auth.enabled", havingValue = "true", matchIfMissing = false)
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        seedUser("admin@smartlogix.io", "Password@123", "ADMIN");
        seedUser("manager@smartlogix.io", "Password@123", "LOGISTICS_MANAGER");
        seedUser("dispatcher@smartlogix.io", "Password@123", "DISPATCHER");
        seedUser("driver@smartlogix.io", "Password@123", "DRIVER");
        seedUser("customer@smartlogix.io", "Password@123", "CUSTOMER");
        seedUser("merchant@smartlogix.io", "Password@123", "MERCHANT");
        seedUser("carrier@smartlogix.io", "Password@123", "CARRIER_MANAGER");
        seedUser("finance@smartlogix.io", "Password@123", "FINANCE_OFFICER");
        
        System.out.println(">>> Data Seeding Complete: All roles created for E2E Test.");
    }

    private void seedUser(String username, String password, String role) {
        AppUser user = userRepository.findByUsername(username).orElseGet(() -> {
            AppUser newUser = new AppUser();
            newUser.setUsername(username);
            return newUser;
        });
        
        user.setPassword(passwordEncoder.encode(password));
        user.setRole(role);
        userRepository.save(user);
    }
}
