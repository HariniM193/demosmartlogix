package com.cognizant.smartlogix.dto.FleetSec.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(

        @NotBlank(message = "Username cannot be empty")
        @Size(min = 3, max = 50, message = "Username must be 3 to 50 characters")
        String username,

        @NotBlank(message = "Password cannot be empty")
        @Size(min = 6, message = "Password must be at least 6 characters")
        String password,

        @NotBlank(message = "Role cannot be empty")
        @Pattern(
                regexp = "ADMIN|LOGISTICS_MANAGER|DISPATCHER|DRIVER|FINANCE_OFFICER|FINANCE|CARRIER_MANAGER|CARRIER_OPS|MERCHANT|CUSTOMER|VIEWER",
                message = "Role must be one of: ADMIN, LOGISTICS_MANAGER, DISPATCHER, DRIVER, FINANCE_OFFICER, FINANCE, CARRIER_MANAGER, CARRIER_OPS, MERCHANT, CUSTOMER, VIEWER"
        )
        String role
) {}