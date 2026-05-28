package com.cognizant.smartlogix.dto.request;

import java.time.LocalDateTime;

public record AuditPackageRequestDTO(

        LocalDateTime periodStart,

        LocalDateTime periodEnd,

        String contentsJson,

        LocalDateTime generatedAt,

        String packageUri

) {}