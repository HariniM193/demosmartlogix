package com.cognizant.smartlogix.dto.manifest;

import java.util.List;
import com.cognizant.smartlogix.dto.manifest.StopDTO;

public record ManifestResponseDTO(
        Long manifestId,
        String vehicleId,
        String status,
        String driverId,
        String scheduledDate,
        List<StopDTO> stops,
        Double totalDistance,
        String totalTime
) {

}