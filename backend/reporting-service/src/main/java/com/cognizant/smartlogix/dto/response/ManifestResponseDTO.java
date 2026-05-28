package com.cognizant.smartlogix.dto.response;

import java.util.List;

public record ManifestResponseDTO(
        Long manifestId,
        String vehicleId,
        String status,
        String scheduledDate,
        List<StopDTO> stops,
        Double totalDistance,
        String totalTime
) {}
