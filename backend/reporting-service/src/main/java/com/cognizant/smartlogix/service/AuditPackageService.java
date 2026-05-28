package com.cognizant.smartlogix.service;

import com.cognizant.smartlogix.dto.request.AuditPackageRequestDTO;
import com.cognizant.smartlogix.dto.response.AuditPackageResponseDTO;

import java.util.List;

public interface AuditPackageService {

    AuditPackageResponseDTO create(AuditPackageRequestDTO dto);

    List<AuditPackageResponseDTO> getAll();

    AuditPackageResponseDTO getById(Long id);

    void delete(Long id);
}