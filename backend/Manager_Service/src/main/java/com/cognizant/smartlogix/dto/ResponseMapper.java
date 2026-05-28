package com.cognizant.smartlogix.dto;

import com.cognizant.smartlogix.dto.Manager.FulfillmentResponse;
import com.cognizant.smartlogix.dto.Manager.ServiceZoneResponse;
import com.cognizant.smartlogix.model.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import java.util.stream.Collectors;
import java.util.List;



@Component
public class ResponseMapper {

    // --- Fulfillment Mapping ---
    public FulfillmentResponse toFulfillmentResponse(Fulfillment fulfillment) {
        if (fulfillment == null) return null;

        return new FulfillmentResponse(
                fulfillment.getFulfillmentId(),
                fulfillment.getOrderId(),
                fulfillment.getCustomerId(),
                fulfillment.getMerchantId(),
                fulfillment.getServiceZoneId(),
                fulfillment.getServiceLevel(),
                fulfillment.getPackageWeightKg() != null ? fulfillment.getPackageWeightKg().doubleValue() : null,
                fulfillment.getStatus() != null ? fulfillment.getStatus().name() : null,
                fulfillment.getCreatedAt(),
                fulfillment.getDeliveryAddress(),
                fulfillment.getDeliveryPostalCode(),
                fulfillment.getDeliveryLat(),
                fulfillment.getDeliveryLon(),
                fulfillment.getDeliveryWindowStart(),
                fulfillment.getDeliveryWindowEnd(),
                fulfillment.getProductName()
        );
    }

    public List<FulfillmentResponse> toFulfillmentResponseList(
            List<Fulfillment> fulfillments) {

        return fulfillments.stream()
                .map(this::toFulfillmentResponse)
                .collect(Collectors.toList());
    }

    // --- Service Zone Mapping ---
    public ServiceZoneResponse toServiceZoneResponse(ServiceZone zone) {
        if (zone == null) return null;

        return new ServiceZoneResponse(
                zone.getZoneId(),
                zone.getName(),
                zone.getStatus().name(),
                zone.getTimeZone(),
                zone.getCapacityPerSlot(),
                zone.getPostalCodesJson()
        );
    }

    public List<ServiceZoneResponse> toServiceZoneResponseList(
            List<ServiceZone> zones) {

        return zones.stream()
                .map(this::toServiceZoneResponse)
                .collect(Collectors.toList());
    }

}