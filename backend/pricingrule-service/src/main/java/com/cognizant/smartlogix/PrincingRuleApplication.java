package com.cognizant.smartlogix;

import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.domain.EntityScan;
import org.springframework.cloud.openfeign.EnableFeignClients;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.context.annotation.Bean;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@SpringBootApplication
@EnableFeignClients
@EnableDiscoveryClient
//@ConfigurationPropertiesScan("com.cognizant.smartlogix.security")
@EntityScan("com.cognizant.smartlogix.model")
@EnableJpaRepositories("com.cognizant.smartlogix.repository")
public class PrincingRuleApplication {

    private static final Logger logger = LoggerFactory.getLogger(PrincingRuleApplication.class);

    public static void main(String[] args) {
        SpringApplication.run(PrincingRuleApplication.class, args);
    }

    @Bean
    public CommandLineRunner PricingRuleStartupCheck() {
        return args -> {
            logger.info("================================================");
            logger.info("SmartLogix Last-Mile Orchestration is STARTING");
            logger.info("Base Package: com.cognizant.smartlogix");
            logger.info("================================================");
        };
    }
}