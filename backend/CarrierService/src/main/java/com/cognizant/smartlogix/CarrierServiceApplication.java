package com.cognizant.smartlogix;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.domain.EntityScan;
import org.springframework.cloud.openfeign.EnableFeignClients;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;

@SpringBootApplication
@EnableFeignClients
@EnableDiscoveryClient
@EntityScan("com.cognizant.smartlogix.model")
@EnableJpaRepositories("com.cognizant.smartlogix.repository")
public class CarrierServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(CarrierServiceApplication.class, args);
    }
}