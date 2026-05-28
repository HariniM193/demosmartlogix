package com.cognizant.smartlogix.dto.pricing.response;

import com.cognizant.smartlogix.model.data.PricingRuleStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Map;

public record PricingRuleResponse(
        Long ruleId,
        String name,
        Map<String, Object> conditionsJson, // Changed from String
        Map<String, Object> calculationJson,
        LocalDate effectiveFrom,
        LocalDate effectiveTo,
        Integer priority,
        PricingRuleStatus status
) {
}