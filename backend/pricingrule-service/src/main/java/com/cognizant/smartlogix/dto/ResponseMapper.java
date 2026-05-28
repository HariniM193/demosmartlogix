package com.cognizant.smartlogix.dto;

import com.cognizant.smartlogix.dto.pricing.response.*;
import com.cognizant.smartlogix.model.*;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
public class ResponseMapper {

    /* -------------------- RETURNS -------------------- */

    private final ObjectMapper objectMapper;

    public ReturnResponse toReturnResponse(Return ret) {
        if (ret == null) return null;

        return new ReturnResponse(
                ret.getReturnId(),
                ret.getFulfillmentId(),
                ret.getReturnLabelUri(),
                ret.getPickupWindowStart(),
                ret.getPickupWindowEnd(),
                ret.getStatus(),
                ret.getReceivedAt(),
                ret.getInspectionResultJson(),
                ret.getCustomerNote()
        );
    }

    public List<ReturnResponse> toReturnResponseList(List<Return> returns) {
        return returns.stream()
                .map(this::toReturnResponse)
                .collect(Collectors.toList());
    }

    /* -------------------- PRICING RULE -------------------- */

    public PricingRuleResponse toPricingRuleResponse(PricingRule rule) {
        if (rule == null) return null;

        return new PricingRuleResponse(
                rule.getRuleId(),
                rule.getName(),
                parseJsonToMap(rule.getConditionsJson()),
                parseJsonToMap(rule.getCalculationJson()),
                rule.getEffectiveFrom(),
                rule.getEffectiveTo(),
                rule.getPriority(),
                rule.getStatus()
        );
    }

    public List<PricingRuleResponse> toPricingRuleResponseList(
            List<PricingRule> rules) {

        return rules.stream()
                .map(this::toPricingRuleResponse)
                .collect(Collectors.toList());
    }

    /* -------------------- CARRIER BOOKING -------------------- */

    public CarrierBookingResponse toCarrierBookingResponse(
            CarrierBooking booking) {

        if (booking == null) return null;

        return new CarrierBookingResponse(
                booking.getCarrierBookingId(),
                booking.getCarrierId(),   // ✅ UUID → UUID
                booking.getFulfillmentId(),
                booking.getExternalRef(),
                booking.getBookedAt(),
                booking.getStatus(),
                booking.getFeeAmount(),
                booking.getCurrency()
        );
    }

    public List<CarrierBookingResponse> toCarrierBookingResponseList(
            List<CarrierBooking> bookings) {

        return bookings.stream()
                .map(this::toCarrierBookingResponse)
                .collect(Collectors.toList());
    }

    /* -------------------- CARRIER SETTLEMENT -------------------- */

    public CarrierSettlementResponse toCarrierSettlementResponse(
            CarrierSettlement settlement) {

        if (settlement == null) return null;

        return new CarrierSettlementResponse(
                settlement.getSettleId(),
                settlement.getCarrierId(),  // ✅ UUID → UUID
                settlement.getPeriodStart(),
                settlement.getPeriodEnd(),
                settlement.getGrossBilled(),
                settlement.getCarrierFees(),
                settlement.getCommissions(),
                settlement.getNetPayable(),
                settlement.getDiscrepanciesJson(),
                settlement.getGeneratedAt(),
                settlement.getStatus()
        );
    }

    public List<CarrierSettlementResponse> toCarrierSettlementResponseList(
            List<CarrierSettlement> settlements) {

        return settlements.stream()
                .map(this::toCarrierSettlementResponse)
                .collect(Collectors.toList());
    }

    private Map<String, Object> parseJsonToMap(String json) {
        if (json == null || json.isEmpty()) return Collections.emptyMap();
        try {
            return objectMapper.readValue(json, new TypeReference<Map<String, Object>>() {});
        } catch (JsonProcessingException e) {
            return Collections.emptyMap();
        }
    }
}