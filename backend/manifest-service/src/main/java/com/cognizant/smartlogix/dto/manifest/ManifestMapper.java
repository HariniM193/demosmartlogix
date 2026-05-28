package com.cognizant.smartlogix.dto.manifest;


import com.cognizant.smartlogix.model.Manifest;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;

@Component
public class ManifestMapper {

    private final ObjectMapper objectMapper;

    public ManifestMapper(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    // --- JSON SERIALIZATION / DESERIALIZATION ---

    public String serializeStops(List<StopDTO> stops) {
        try {
            return objectMapper.writeValueAsString(stops);
        } catch (JsonProcessingException e) {
            throw new RuntimeException("JSON Mapping Error: Could not serialize stops", e);
        }
    }

    public List<StopDTO> deserializeStops(String json) {
        if (json == null || json.isEmpty()) return new ArrayList<>();
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (JsonProcessingException e) {
            throw new RuntimeException("JSON Mapping Error: Could not deserialize stops", e);
        }
    }

    // --- DTO MAPPING ---

    public ManifestResponseDTO toResponseDTO(Manifest m, double totalDist) {
        List<StopDTO> stops = deserializeStops(m.getStopsJson());

        return new ManifestResponseDTO(
                m.getManifestId(),
                m.getVehicleId(),
                m.getStatus(),
                m.getDriverId(),
                String.valueOf(m.getDate()),
                stops,
                Math.round(totalDist * 100.0) / 100.0,
                calculateDurationDisplay(m)
        );
    }

    // --- UTILITY FORMATTING (Previously in Service/PDF Logic) ---

    private String calculateDurationDisplay(Manifest m) {
        if (m.getStartAt() == null || m.getEndAt() == null) return "0h 0m";
        long totalMins = Duration.between(m.getStartAt(), m.getEndAt()).toMinutes();
        return (totalMins / 60) + "h " + (totalMins % 60) + "m";
    }

    public String formatTimeForPdf(String dateTime) {
        if (dateTime == null || "null".equals(dateTime) || dateTime.isEmpty()) return "--:--";
        try {
            return dateTime.contains("T") ? dateTime.split("T")[1].substring(0, 5) : dateTime;
        } catch (Exception e) {
            return "--:--";
        }
    }
}
