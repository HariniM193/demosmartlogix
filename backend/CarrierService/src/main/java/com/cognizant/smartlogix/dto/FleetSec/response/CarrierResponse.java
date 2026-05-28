package com.cognizant.smartlogix.dto.FleetSec.response;

import com.cognizant.smartlogix.model.data.CarrierStatus;

public record CarrierResponse(
        String carrierId,
        String name,
        String contractTermsJson,
        String allowedZonesJson,
        Double maxWeightKg,
        CarrierStatus status,
        Long userId
) {}
