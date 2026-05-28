package com.cognizant.smartlogix.dto.FleetSec.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record DriverRequest(

        @NotBlank(message = "Driver ID cannot be empty")
        String driverId,

        @NotNull(message = "User ID cannot be null")
        @Positive(message = "User ID must be positive")
        Long userId,

        String name,

        @NotBlank(message = "License number cannot be empty")
        @Size(min = 5, max = 20, message = "License number must be 5 to 20 characters")
        String licenseNumber,

        @Pattern(
                regexp = "^[0-9]{10}$",
                message = "Phone must be exactly 10 digits"
        )
        String phone,

        String shiftScheduleJson,

        @Positive(message = "Max daily hours must be positive")
        Integer maxDailyHours
) {}