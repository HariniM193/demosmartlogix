package com.cognizant.smartlogix;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.domain.EntityScan;
import org.springframework.cloud.openfeign.EnableFeignClients;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
@EnableFeignClients
@EntityScan("com.cognizant.smartlogix.model")
@EnableJpaRepositories("com.cognizant.smartlogix.repository")
public class CarrierAdapterApplication {

    private static final Logger logger =
            LoggerFactory.getLogger(CarrierAdapterApplication.class);

    public static void main(String[] args) {
        SpringApplication.run(CarrierAdapterApplication.class, args);
    }

    @Bean
    public CommandLineRunner startupCheck() {
        return args -> {
            logger.info("================================================");
            logger.info("Carrier Adapter Service is STARTING");
            logger.info("Base Package: com.cognizant.carrieradapterservice");
            logger.info("================================================");
        };
    }
}