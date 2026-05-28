package com.cognizant.smartlogix.service.impl;

import com.cognizant.smartlogix.client.ManifestClient;
import com.cognizant.smartlogix.dto.response.AnalyticsDTO;
import com.cognizant.smartlogix.dto.response.ManifestResponseDTO;
import com.cognizant.smartlogix.dto.request.KpiRequestDTO;
import com.cognizant.smartlogix.dto.response.KpiResponseDTO;
import com.cognizant.smartlogix.exception.KpiNotFoundException;
import com.cognizant.smartlogix.model.Kpi;
import com.cognizant.smartlogix.repository.KpiRepository;
import com.cognizant.smartlogix.service.KpiService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class KpiServiceImpl implements KpiService {

    private final KpiRepository repo;
    private final ManifestClient manifestClient;

    @Override
    public KpiResponseDTO create(KpiRequestDTO dto) {
        Kpi k = new Kpi();
        k.setName(dto.name());
        k.setDefinition(dto.definition());
        k.setTarget(dto.target());
        k.setCurrentValue(dto.currentValue());
        k.setReportingPeriod(dto.reportingPeriod());

        k = repo.save(k);
        return mapToDTO(k);
    }

    @Override
    public List<KpiResponseDTO> getAll() {
        return repo.findAll().stream().map(this::mapToDTO).toList();
    }

    @Override
    public KpiResponseDTO getById(Long id) {
        Kpi k = repo.findById(id)
                .orElseThrow(() -> new KpiNotFoundException("KPI not found"));
        return mapToDTO(k);
    }

    @Override
    public KpiResponseDTO update(Long id, KpiRequestDTO dto) {
        Kpi k = repo.findById(id)
                .orElseThrow(() -> new KpiNotFoundException("KPI not found"));
        k.setCurrentValue(dto.currentValue());
        k = repo.save(k);
        return mapToDTO(k);
    }

    @Override
    public void delete(Long id) {
        repo.deleteById(id);
    }

    @Override
    public AnalyticsDTO getDynamicAnalytics() {
        List<ManifestResponseDTO> manifests = manifestClient.searchManifests(null, null, null);
        
        long total = manifests.size();
        long completed = manifests.stream()
                .filter(m -> "COMPLETED".equalsIgnoreCase(m.status()))
                .count();
        
        double successRate = total == 0 ? 0.0 : (double) completed / total * 100.0;
        
        double totalDist = manifests.stream()
                .mapToDouble(m -> m.totalDistance() != null ? m.totalDistance() : 0.0)
                .sum();

        Map<String, Long> byStatus = manifests.stream()
                .collect(Collectors.groupingBy(m -> m.status() != null ? m.status() : "UNKNOWN", Collectors.counting()));

        return new AnalyticsDTO(total, completed, successRate, totalDist, byStatus);
    }

    private KpiResponseDTO mapToDTO(Kpi k) {
        return new KpiResponseDTO(
                k.getKpiId(),
                k.getName(),
                k.getDefinition(),
                k.getTarget(),
                k.getCurrentValue(),
                k.getReportingPeriod()
        );
    }
}
