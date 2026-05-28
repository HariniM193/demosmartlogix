package com.cognizant.smartlogix.dto.FleetSec.response;

import com.cognizant.smartlogix.model.data.VehicleStatus;
import com.cognizant.smartlogix.model.data.VehicleType;

public record VehicleResponse(
        String vehicleId,
        Long fleetId,
        VehicleType type,
        Double capacityKg,
        Double capacityVolumeM3,
        String registrationNumber,
        VehicleStatus status
) {}
