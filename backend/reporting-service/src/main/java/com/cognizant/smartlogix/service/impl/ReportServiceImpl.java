package com.cognizant.smartlogix.service.impl;

import com.cognizant.smartlogix.client.ManifestClient;
import com.cognizant.smartlogix.dto.response.AnalyticsDTO;
import com.cognizant.smartlogix.dto.response.ManifestResponseDTO;
import com.cognizant.smartlogix.dto.request.ReportRequestDTO;
import com.cognizant.smartlogix.dto.response.ReportResponseDTO;
import com.cognizant.smartlogix.exception.ReportNotFoundException;
import com.cognizant.smartlogix.model.Report;
import com.cognizant.smartlogix.repository.ReportRepository;
import com.cognizant.smartlogix.service.ReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReportServiceImpl implements ReportService {

    private final ReportRepository repo;
    private final ManifestClient manifestClient;

    @Override
    public ReportResponseDTO create(ReportRequestDTO dto) {
        Report r = new Report();
        r.setScope(dto.scope());
        r.setParametersJson(dto.parametersJson());
        r.setMetricsJson(dto.metricsJson());
        r.setGeneratedBy(dto.generatedBy());
        r.setGeneratedAt(dto.generatedAt());
        r.setReportUri(dto.reportUri());

        r = repo.save(r);
        return mapToDTO(r);
    }

    @Override
    public List<ReportResponseDTO> getAll() {
        return repo.findAll().stream().map(this::mapToDTO).toList();
    }

    @Override
    public ReportResponseDTO getById(Long id) {
        Report r = repo.findById(id)
                .orElseThrow(() -> new ReportNotFoundException("Report not found"));
        return mapToDTO(r);
    }

    @Override
    public ReportResponseDTO update(Long id, ReportRequestDTO dto) {
        Report r = repo.findById(id)
                .orElseThrow(() -> new ReportNotFoundException("Report not found"));

        r.setScope(dto.scope());
        r.setParametersJson(dto.parametersJson());
        r.setMetricsJson(dto.metricsJson());
        r.setGeneratedBy(dto.generatedBy());
        r.setGeneratedAt(dto.generatedAt());
        r.setReportUri(dto.reportUri());

        r = repo.save(r);
        return mapToDTO(r);
    }

    @Override
    public void delete(Long id) {
        repo.deleteById(id);
    }

    @Override
    public AnalyticsDTO getSystemAnalytics() {
        // Fetch all manifests (no filter)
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

    @Override
    public AnalyticsDTO getDriverPerformance(String driverId) {
        List<ManifestResponseDTO> manifests = manifestClient.searchManifests(null, driverId, null);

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

    private ReportResponseDTO mapToDTO(Report r) {
        return new ReportResponseDTO(
                r.getReportId(),
                r.getScope(),
                r.getParametersJson(),
                r.getMetricsJson(),
                r.getGeneratedBy(),
                r.getGeneratedAt(),
                r.getReportUri()
        );
    }
}