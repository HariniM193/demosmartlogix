package com.cognizant.smartlogix.service;

import com.cognizant.smartlogix.dto.request.KpiRequestDTO;
import com.cognizant.smartlogix.dto.response.KpiResponseDTO;

import java.util.List;

public interface KpiService {

    KpiResponseDTO create(KpiRequestDTO dto);

    List<KpiResponseDTO> getAll();

    KpiResponseDTO getById(Long id);

    KpiResponseDTO update(Long id, KpiRequestDTO dto);

    void delete(Long id);

    com.cognizant.smartlogix.dto.response.AnalyticsDTO getDynamicAnalytics();
}