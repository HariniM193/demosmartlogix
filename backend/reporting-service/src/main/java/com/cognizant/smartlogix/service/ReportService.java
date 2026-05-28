package com.cognizant.smartlogix.service;

import com.cognizant.smartlogix.dto.request.ReportRequestDTO;
import com.cognizant.smartlogix.dto.response.ReportResponseDTO;

import java.util.List;

public interface ReportService {

    ReportResponseDTO create(ReportRequestDTO dto);

    List<ReportResponseDTO> getAll();

    ReportResponseDTO getById(Long id);

    ReportResponseDTO update(Long id, ReportRequestDTO dto);

    void delete(Long id);

    com.cognizant.smartlogix.dto.response.AnalyticsDTO getDriverPerformance(String driverId);

    com.cognizant.smartlogix.dto.response.AnalyticsDTO getSystemAnalytics();
}

