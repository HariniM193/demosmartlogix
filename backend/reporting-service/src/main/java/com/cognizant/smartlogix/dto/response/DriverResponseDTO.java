package com.cognizant.smartlogix.dto.response;

public record DriverResponseDTO(
        String driverId,
        Long userId,
        String licenseNumber,
        String phone,
        String status
) {}
