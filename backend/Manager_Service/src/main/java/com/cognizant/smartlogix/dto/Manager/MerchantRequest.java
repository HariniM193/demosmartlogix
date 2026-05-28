package com.cognizant.smartlogix.dto.Manager;

/**
 * Request DTO for creating or updating a merchant.
 * username must match the auth-service login username of the merchant's account.
 */
public record MerchantRequest(
        String username,
        String name,
        String contactInfoJson,
        String billingTermsJson,
        String status
) {
}
