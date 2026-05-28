package com.cognizant.smartlogix.dto.Manager;

/**
 * Request DTO for creating or updating a depot.
 */
public record DepotRequest(
        String name,
        String addressJson,
        String timeZone,
        String capacityJson,
        String status
) {
}
