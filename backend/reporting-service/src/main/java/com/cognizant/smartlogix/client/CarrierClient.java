package com.cognizant.smartlogix.client;

import com.cognizant.smartlogix.dto.response.DriverResponseDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.List;

@FeignClient(name = "carrier-service")
public interface CarrierClient {

    @GetMapping("/api/drivers")
    List<DriverResponseDTO> getAllDrivers();

    @GetMapping("/api/drivers/{driverId}")
    DriverResponseDTO getDriverById(@PathVariable("driverId") String driverId);
}
