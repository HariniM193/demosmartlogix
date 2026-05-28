package com.cognizant.smartlogix.controller;

import com.cognizant.smartlogix.dto.pricing.PricingRuleRequest;
import com.cognizant.smartlogix.dto.pricing.response.PricingRuleResponse;
import com.cognizant.smartlogix.security.RoleRequired;
import com.cognizant.smartlogix.service.PricingRuleService;
import io.github.resilience4j.ratelimiter.annotation.RateLimiter;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping({"/api/pricing-rules", "/pricingrule-service/api/pricing-rules"})
// Linked the fallback method to the class-level rate limiter
@RateLimiter(name = "pricingRuleApi", fallbackMethod = "pricingFallback")
public class PricingRuleController {

    private static final Logger logger = LoggerFactory.getLogger(PricingRuleController.class);
    private final PricingRuleService pricingRuleService;

    public PricingRuleController(PricingRuleService pricingRuleService) {
        this.pricingRuleService = pricingRuleService;
    }

    /**
     * UNIVERSAL FALLBACK
     * Standardizes error responses for Pricing Rules.
     */
    public ResponseEntity<Object> pricingFallback(Throwable t) {
        logger.error("Pricing-rule service failed. Reason: {}", t.getMessage());

        Map<String, Object> errorBody = new LinkedHashMap<>();
        errorBody.put("timestamp", LocalDateTime.now());
        errorBody.put("message", "Pricing-rule service Error: " + t.getMessage());

        // Handle the 401 (Token relay) and 503 (Service down) issues
        if (t.getMessage().contains("401")) {
            errorBody.put("status", 401);
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(errorBody);
        }

        if (t.getMessage().contains("503") || t.getMessage().contains("Load balancer")) {
            errorBody.put("status", 503);
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(errorBody);
        }

        // Specifically handle Rate Limit exhaustion (429)
        errorBody.put("status", 429);
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).body(errorBody);
    }

    /**
     * Creates a new pricing rule.
     */
    @PostMapping
    @RoleRequired({"ADMIN", "FINANCE_OFFICER", "LOGISTICS_MANAGER"})
    public ResponseEntity<PricingRuleResponse> createRule(
            @RequestBody PricingRuleRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(pricingRuleService.createPricingRule(request));
    }

    /**
     * List all pricing rules.
     */
    @GetMapping
    @RoleRequired({"ADMIN", "FINANCE_OFFICER", "LOGISTICS_MANAGER", "DISPATCHER", "CARRIER_MANAGER", "VIEWER"})
    public ResponseEntity<List<PricingRuleResponse>> getAllRules() {
        return ResponseEntity.ok(pricingRuleService.getAllPricingRules());
    }
}