package com.cognizant.smartlogix.dto.Manager;

/**
 * Response DTO for depot information.
 */
public record DepotResponse(
        Long depotId,
        String name,
        String addressJson,
        String timeZone,
        String capacityJson,
        String status
) {
}
