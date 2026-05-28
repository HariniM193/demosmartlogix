package com.cognizant.smartlogix.service;

import com.cognizant.smartlogix.dto.response.AnalyticsDTO;
import com.cognizant.smartlogix.dto.response.KpiResponseDTO;

import java.util.List;

public interface PdfService {
    byte[] generateKpiSummaryPdf(List<KpiResponseDTO> kpis);
    byte[] generateDriverPerformancePdf(String driverId, AnalyticsDTO performance);
    byte[] generateAnalyticsPdf(AnalyticsDTO analytics);
}
