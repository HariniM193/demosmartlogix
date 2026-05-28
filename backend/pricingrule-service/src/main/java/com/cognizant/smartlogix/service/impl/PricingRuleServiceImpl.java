package com.cognizant.smartlogix.service.impl;

import com.cognizant.smartlogix.dto.pricing.PricingRuleRequest;
import com.cognizant.smartlogix.dto.pricing.response.PricingRuleResponse;
import com.cognizant.smartlogix.model.PricingRule;
import com.cognizant.smartlogix.model.data.PricingRuleStatus;
import com.cognizant.smartlogix.repository.PricingRuleRepository;
import com.cognizant.smartlogix.service.PricingRuleService;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class PricingRuleServiceImpl implements PricingRuleService {

    private final PricingRuleRepository pricingRuleRepository;
    private final ObjectMapper objectMapper;

    @Override
    @Transactional
    public PricingRuleResponse createPricingRule(PricingRuleRequest request) {
        PricingRule rule = new PricingRule();
        rule.setName(request.name());

        // Map -> String (for DB Storage)
        rule.setConditionsJson(writeMapToJson(request.conditionsJson()));
        rule.setCalculationJson(writeMapToJson(request.calculationJson()));

        rule.setEffectiveFrom(request.effectiveFrom());
        rule.setEffectiveTo(request.effectiveTo());
        rule.setPriority(request.priority());
        rule.setStatus(PricingRuleStatus.ACTIVE);

        PricingRule saved = pricingRuleRepository.save(rule);
        return map(saved);
    }

    /**
     * Logic for calculating price based on dynamic JSON rules.
     * Evaluates both weight bands and distance bands in priority order.
     */
    public BigDecimal calculatePrice(Double weight, Double distance) {
        List<PricingRule> activeRules = pricingRuleRepository
                .findByStatusAndEffectiveFromBeforeAndEffectiveToAfterOrderByPriorityDesc(
                        PricingRuleStatus.ACTIVE, LocalDate.now(), LocalDate.now());

        PricingRule matchedRule = activeRules.stream()
                .filter(rule -> matchesConditions(parseJsonToMap(rule.getConditionsJson()), weight, distance))
                .findFirst()
                .orElseThrow(() -> new RuntimeException(
                    "No matching pricing rule found for weight: " + weight + " kg, distance: " + distance + " km"));

        return performCalculation(parseJsonToMap(matchedRule.getCalculationJson()), distance, weight);
    }

    /**
     * Helper: String (JSON from DB) -> Map (for Java logic/API)
     */
    private Map<String, Object> parseJsonToMap(String json) {
        if (json == null || json.isEmpty()) return Collections.emptyMap();
        try {
            return objectMapper.readValue(json, new TypeReference<Map<String, Object>>() {});
        } catch (JsonProcessingException e) {
            log.error("Failed to parse JSON string to Map: {}", json, e);
            return Collections.emptyMap();
        }
    }

    /**
     * Helper: Map (from API Request) -> String (JSON for DB Entity)
     */
    private String writeMapToJson(Map<String, Object> map) {
        if (map == null) return "{}";
        try {
            return objectMapper.writeValueAsString(map);
        } catch (JsonProcessingException e) {
            log.error("Failed to serialize Map to JSON string", e);
            return "{}";
        }
    }

    /**
     * Evaluates all condition bands for a candidate rule.
     * Supported condition keys:
     *   minWeight       — inclusive lower bound (kg)
     *   maxWeight       — inclusive upper bound (kg)
     *   minDistanceKm   — inclusive lower bound (km)
     *   maxDistanceKm   — inclusive upper bound (km)
     * A missing key is treated as "no restriction on that axis".
     */
    private boolean matchesConditions(Map<String, Object> conditions, Double weight, Double distance) {
        if (conditions == null || conditions.isEmpty()) return true;
        try {
            if (conditions.containsKey("minWeight")) {
                double min = Double.parseDouble(conditions.get("minWeight").toString());
                if (weight < min) return false;
            }
            if (conditions.containsKey("maxWeight")) {
                double max = Double.parseDouble(conditions.get("maxWeight").toString());
                if (weight > max) return false;
            }
            if (distance != null) {
                if (conditions.containsKey("minDistanceKm")) {
                    double min = Double.parseDouble(conditions.get("minDistanceKm").toString());
                    if (distance < min) return false;
                }
                if (conditions.containsKey("maxDistanceKm")) {
                    double max = Double.parseDouble(conditions.get("maxDistanceKm").toString());
                    if (distance > max) return false;
                }
            }
            return true;
        } catch (NumberFormatException e) {
            log.warn("Malformed condition values in rule — skipping: {}", conditions);
            return false;
        }
    }

    /** Backward-compatible two-argument overload (no distance available). */
    private boolean matchesConditions(Map<String, Object> conditions, Double weight) {
        return matchesConditions(conditions, weight, null);
    }

    private BigDecimal performCalculation(Map<String, Object> calc, Double distance, Double weight) {
        double base    = Double.parseDouble(calc.getOrDefault("baseFee",  "0").toString());
        double perKm   = Double.parseDouble(calc.getOrDefault("perKm",    "0").toString());
        double perKg   = Double.parseDouble(calc.getOrDefault("perKg",    "0").toString());

        double total = base
                + (distance != null ? distance * perKm : 0)
                + (weight   != null ? weight   * perKg : 0);

        // Apply any flat premium multiplier (e.g. EXPRESS surcharge)
        if (calc.containsKey("premiumMultiplier")) {
            double mult = Double.parseDouble(calc.get("premiumMultiplier").toString());
            total *= mult;
        }

        return BigDecimal.valueOf(total).setScale(2, java.math.RoundingMode.HALF_UP);
    }

    @Override
    public List<PricingRuleResponse> getAllPricingRules() {
        return pricingRuleRepository.findAll()
                .stream()
                .map(this::map)
                .collect(Collectors.toList());
    }

    /**
     * Map Entity to DTO
     */
    private PricingRuleResponse map(PricingRule rule) {
        return new PricingRuleResponse(
                rule.getRuleId(),
                rule.getName(),
                parseJsonToMap(rule.getConditionsJson()), // Pass as Map
                parseJsonToMap(rule.getCalculationJson()), // Pass as Map
                rule.getEffectiveFrom(),
                rule.getEffectiveTo(),
                rule.getPriority(),
                rule.getStatus()
        );
    }
}