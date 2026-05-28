package com.cognizant.smartlogix.dto.Manager;

public record ServiceZoneResponse(
        String zoneId,
        String name,
        String status,
        String timeZone,
        Integer capacityPerSlot,
        String postalCodesJson
) {
}
