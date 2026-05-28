package com.cognizant.smartlogix.service;

import com.cognizant.smartlogix.dto.Manager.ZoneCheckResponse;
import com.cognizant.smartlogix.model.ServiceZone;

import java.time.LocalDateTime;

/**
 * Service responsible for geographic zone matching and capacity validation
 * during the order-ingestion pipeline.
 *
 * Zone-matching strategy (in priority order):
 *   1. Postal/PIN code lookup against each active zone's postalCodesJson array.
 *   2. Coordinate bounding-box fallback if lat/lon are provided and no postal match.
 *   3. Throw OutOfServiceZoneException if no zone can be resolved.
 */
public interface ZoneValidationService {

    /**
     * Preview check — does NOT throw; always returns a response.
     * Used by the frontend zone-badge debounce call.
     *
     * @param postalCode delivery PIN/postal code (primary)
     * @param lat        latitude (fallback)
     * @param lon        longitude (fallback)
     * @param deliveryWindowStart optional — used to calculate remaining capacity
     */
    ZoneCheckResponse checkZone(String postalCode, Double lat, Double lon, LocalDateTime deliveryWindowStart);

    /**
     * Strict pipeline resolution — THROWS on failure.
     *
     * @return the matched active ServiceZone
     * @throws com.cognizant.smartlogix.exception.manager.OutOfServiceZoneException if no zone matches
     */
    ServiceZone resolveZone(String postalCode, Double lat, Double lon);

    /**
     * Validates that the zone still has capacity for the requested delivery slot.
     *
     * @throws com.cognizant.smartlogix.exception.manager.CapacityExceededException if slot is full
     */
    void validateCapacity(String zoneId, Integer capacityPerSlot, LocalDateTime deliveryWindowStart);

    /**
     * Validates that the requested service level is supported by the zone's SLA config.
     *
     * @throws com.cognizant.smartlogix.exception.manager.InvalidOrderException if level not supported
     */
    void validateSla(ServiceZone zone, String serviceLevel, Double packageWeightKg);
}
