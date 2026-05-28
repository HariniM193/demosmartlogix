package com.cognizant.smartlogix.dto.Manager;

import java.time.LocalDateTime;

/**
 * Response DTO returned after creating or fetching a fulfillment.
 * Includes enough detail for all roles to identify, track, and act on orders.
 */
public record FulfillmentResponse(
        String fulfillmentId,
        String orderId,
        String customerId,
        Long merchantId,
        String serviceZoneId,
        String serviceLevel,
        Double packageWeightKg,
        String status,
        LocalDateTime createdAt,
        String deliveryAddress,
        String deliveryPostalCode,
        Double deliveryLat,
        Double deliveryLon,
        LocalDateTime deliveryWindowStart,
        LocalDateTime deliveryWindowEnd,
        String productName
) {
}
