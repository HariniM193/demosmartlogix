package com.cognizant.smartlogix.dto.Manager;

/**
 * Response DTO for merchant information.
 */
public record MerchantResponse(
        Long merchantId,
        String username,
        String name,
        String contactInfoJson,
        String billingTermsJson,
        String status
) {
}
