package com.cognizant.smartlogix.dto.request;

import java.time.LocalDateTime;

public record ReportRequestDTO(

        String scope,

        String parametersJson,
        String metricsJson,

        Long generatedBy,

        LocalDateTime generatedAt,

        String reportUri

) {}