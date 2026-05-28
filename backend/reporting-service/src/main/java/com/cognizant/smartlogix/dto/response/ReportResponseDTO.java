package com.cognizant.smartlogix.dto.response;

import java.time.LocalDateTime;

public record ReportResponseDTO(

        Long reportId,

        String scope,

        String parametersJson,
        String metricsJson,

        Long generatedBy,

        LocalDateTime generatedAt,

        String reportUri

) {}
