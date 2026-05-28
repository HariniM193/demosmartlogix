package com.cognizant.smartlogix.dto.manifest;

import java.time.LocalDate;

public record ManifestDetailsUpdateDTO(
        String vehicleId,
        String driverId,
        LocalDate scheduledDate
) {}
