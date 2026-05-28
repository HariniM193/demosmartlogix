package com.cognizant.smartlogix.service.impl;

import com.cognizant.smartlogix.dto.request.AuditPackageRequestDTO;
import com.cognizant.smartlogix.dto.response.AuditPackageResponseDTO;
import com.cognizant.smartlogix.exception.AuditPackageNotFoundException;
import com.cognizant.smartlogix.model.AuditPackage;
import com.cognizant.smartlogix.repository.AuditPackageRepository;
import com.cognizant.smartlogix.service.AuditPackageService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AuditPackageServiceImpl implements AuditPackageService {

    private final AuditPackageRepository repo;

    @Override
    public AuditPackageResponseDTO create(AuditPackageRequestDTO dto) {

        // ✅ Audit package creation (export data)
        AuditPackage a = new AuditPackage();
        a.setPeriodStart(dto.periodStart());
        a.setPeriodEnd(dto.periodEnd());
        a.setContentsJson(dto.contentsJson());
        a.setGeneratedAt(dto.generatedAt());
        a.setPackageUri(dto.packageUri());

        a = repo.save(a);

        return mapToDTO(a);
    }

    @Override
    public List<AuditPackageResponseDTO> getAll() {
        return repo.findAll().stream().map(this::mapToDTO).toList();
    }

    @Override
    public AuditPackageResponseDTO getById(Long id) {
        AuditPackage a = repo.findById(id)
                .orElseThrow(() -> new AuditPackageNotFoundException("Audit package not found"));
        return mapToDTO(a);
    }

    @Override
    public void delete(Long id) {
        repo.deleteById(id);
    }

    private AuditPackageResponseDTO mapToDTO(AuditPackage a) {
        return new AuditPackageResponseDTO(
                a.getPackageId(),
                a.getPeriodStart(),
                a.getPeriodEnd(),
                a.getContentsJson(),
                a.getGeneratedAt(),
                a.getPackageUri()
        );
    }
}