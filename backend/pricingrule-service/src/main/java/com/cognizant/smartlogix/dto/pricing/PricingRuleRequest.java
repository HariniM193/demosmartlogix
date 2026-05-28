package com.cognizant.smartlogix.dto.pricing;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Map;

public record PricingRuleRequest(
        String name,
        Map<String, Object> conditionsJson, // Change from String to Map
        Map<String, Object> calculationJson,
        LocalDate effectiveFrom,
        LocalDate effectiveTo,
        Integer priority
) {
}