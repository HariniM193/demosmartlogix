package com.cognizant.smartlogix.dto.FleetSec.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record CarrierRequest(

        @NotBlank(message = "Carrier ID cannot be empty")
        String carrierId,

        @NotBlank(message = "Carrier name cannot be empty")
        @Size(min = 3, max = 100, message = "Carrier name must be 3 to 100 characters")
        String name,

        String contractTermsJson,

        String allowedZonesJson,

        @NotNull(message = "Max weight cannot be null")
        @Positive(message = "Max weight must be greater than 0")
        Double maxWeightKg,

        /** Optional: auth-service user ID of the CARRIER_MANAGER account for this carrier. */
        Long userId
) {}