package com.cognizant.smartlogix.dto.manifest;

import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.time.LocalDate;
import java.util.List;

public record ManifestRequestDTO(
        @NotNull
        Long depotId,

        @NotEmpty
        String vehicleId,

        @NotEmpty
        String driverId,

        @NotNull
        @FutureOrPresent
        LocalDate scheduledDate,

        @Positive
        Double maxCapacityKg,

        @Positive
        Double averageSpeedKmH, // Added this to match your Postman JSON

        @NotEmpty
        List<OrderInputDTO> orders
) {}