package com.cognizant.smartlogix.dto.response;

import java.util.Map;

public record AnalyticsDTO(
        Long totalManifests,
        Long completedManifests,
        Double successRate,
        Double totalDistanceCovered,
        Map<String, Long> manifestsByStatus
) {}
