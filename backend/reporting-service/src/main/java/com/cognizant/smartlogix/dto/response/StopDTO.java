package com.cognizant.smartlogix.dto.response;

import java.util.List;

public record StopDTO(
        String fulfillmentId,
        Integer sequence,
        String estimatedArrivalTime,
        String handlingInstructions,
        Double latitude,
        Double longitude,
        String status,
        String actualArrivalTime
) {}
