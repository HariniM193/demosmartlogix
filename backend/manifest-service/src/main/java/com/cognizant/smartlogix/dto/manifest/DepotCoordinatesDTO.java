package com.cognizant.smartlogix.dto.manifest;

import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * Data Transfer Object representing coordinates of a dynamic warehouse hub node.
 * Used by the routing engine for calculating real-time haversine metrics.
 */
public record DepotCoordinatesDTO(
        @JsonProperty("id")
        Long id,

        @JsonProperty("name")
        String name,

        @JsonProperty("latitude")
        Double latitude,

        @JsonProperty("longitude")
        Double longitude
) {}