package com.cognizant.smartlogix.dto.FleetSec.request;
import com.cognizant.smartlogix.model.data.VehicleType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record VehicleRequest(

        @NotBlank(message = "Vehicle ID cannot be empty")
        String vehicleId,

        Long fleetId,

        @NotNull(message = "Vehicle type cannot be null")
        VehicleType type,

        @NotNull(message = "Capacity KG cannot be null")
        @Positive(message = "Capacity KG must be greater than 0")
        Double capacityKg,

        @Positive(message = "Capacity volume must be greater than 0")
        Double capacityVolumeM3,

        @NotBlank(message = "Registration number cannot be empty")
        String registrationNumber
) {}