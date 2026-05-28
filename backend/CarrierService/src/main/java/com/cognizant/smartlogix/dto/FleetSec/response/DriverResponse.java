package com.cognizant.smartlogix.dto.FleetSec.response;

import com.cognizant.smartlogix.model.data.DriverStatus;

public record DriverResponse(
        String driverId,
        Long userId,
        String name,
        String licenseNumber,
        String phone,
        String shiftScheduleJson,
        Integer maxDailyHours,
        DriverStatus status
) {}