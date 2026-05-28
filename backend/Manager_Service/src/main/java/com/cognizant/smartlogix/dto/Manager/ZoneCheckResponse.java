package com.cognizant.smartlogix.dto.Manager;

import java.util.List;

/**
 * Response DTO for the zone-check preview endpoint.
 *
 * Used by the frontend to show the live "In-Zone / Out-of-Zone" badge
 * as the merchant types an address, without creating a Fulfillment.
 */
public record ZoneCheckResponse(
        /** Whether the address falls within an active ServiceZone. */
        boolean inZone,

        /**
         * Machine-readable outcome code:
         *   IN_ZONE | OUT_OF_ZONE | CAPACITY_EXCEEDED | INACTIVE_ZONE
         */
        String outcomeCode,

        /** Human-readable message shown in the UI badge. */
        String message,

        // ── Matched zone details (null when inZone=false) ─────────────────────
        String zoneId,
        String zoneName,
        String timeZone,

        /** Service levels supported by this zone (from slaConfigJson). */
        List<String> availableServiceLevels,

        /** Max weight allowed in this zone (from slaConfigJson). */
        Double maxWeightKg,

        /**
         * Remaining capacity slots for the queried delivery date.
         * Null when zone not found or no delivery date was supplied.
         */
        Integer remainingCapacity
) {}
