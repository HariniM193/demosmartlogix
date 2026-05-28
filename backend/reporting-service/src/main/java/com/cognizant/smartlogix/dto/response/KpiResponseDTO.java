package com.cognizant.smartlogix.dto.response;

public record KpiResponseDTO(

        Long kpiId,

        String name,

        String definition,

        Long target,

        Long currentValue,

        String reportingPeriod

) {}