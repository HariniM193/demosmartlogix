package com.cognizant.smartlogix.dto.request;

public record KpiRequestDTO(

        String name,

        String definition,

        Long target,

        Long currentValue,

        String reportingPeriod

) {}
