package com.cognizant.smartlogix.dto.manifest;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.LocalDateTime;

public record OrderInputDTO(
        @JsonProperty("fulfillmentId")
        String fulfillmentId,
        Double lat,
        Double lng,
        Double weight,
        LocalDateTime deliveryWindowStart
) {}