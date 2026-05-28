package com.cognizant.smartlogix.client;

import com.cognizant.smartlogix.dto.response.ManifestResponseDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

import java.time.LocalDate;
import java.util.List;

@FeignClient(name = "manifest-service")
public interface ManifestClient {

    @GetMapping("/api/v1/manifests/search")
    List<ManifestResponseDTO> searchManifests(
            @RequestParam(value = "status", required = false) String status,
            @RequestParam(value = "driverId", required = false) String driverId,
            @RequestParam(value = "date", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    );

    @GetMapping("/api/v1/manifests/status/{status}")
    List<ManifestResponseDTO> getManifestsByStatus(@PathVariable("status") String status);
}
