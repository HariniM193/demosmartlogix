package com.cognizant.smartlogix.service.impl;

import com.cognizant.smartlogix.dto.Manager.ServiceZoneRequest;
import com.cognizant.smartlogix.dto.Manager.ServiceZoneResponse;
import com.cognizant.smartlogix.exception.manager.InvalidOrderException;
import com.cognizant.smartlogix.model.ServiceZone;
import com.cognizant.smartlogix.model.data.ServiceZoneStatus;
import com.cognizant.smartlogix.repository.ServiceZoneRepository;
import com.cognizant.smartlogix.service.ServiceZoneService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Implementation of ServiceZoneService.
 * This service acts as the source of truth for geographic logistics boundaries.
 */
@Service
@Slf4j
@RequiredArgsConstructor
public class ServiceZoneServiceImpl implements ServiceZoneService {

    private final ServiceZoneRepository serviceZoneRepository;

    @Override
    public ServiceZoneResponse createServiceZone(ServiceZoneRequest request) {
        log.info("Creating new Service Zone: {}", request.name());

        // ===== Business Validations =====
        validateRequest(request);

        // ===== Entity Mapping =====
        ServiceZone zone = new ServiceZone();
        zone.setZoneId(request.zoneId() != null ? request.zoneId() : UUID.randomUUID().toString());
        zone.setName(request.name());
        zone.setPolygonGeoJson(request.polygonGeoJson());
        zone.setPostalCodesJson(request.postalCodesJson());
        zone.setSlaConfigJson(request.slaConfigJson());
        zone.setCapacityPerSlot(request.capacityPerSlot());
        zone.setTimeZone(request.timeZone());
        
        if (request.status() != null) {
            zone.setStatus(ServiceZoneStatus.valueOf(request.status()));
        } else {
            zone.setStatus(ServiceZoneStatus.ACTIVE);
        }

        // ===== Persist =====
        ServiceZone saved = serviceZoneRepository.save(zone);
        log.info("Service Zone created successfully with ID: {}", saved.getZoneId());

        return toResponse(saved);
    }

    private void validateRequest(ServiceZoneRequest request) {
        if (request.capacityPerSlot() == null || request.capacityPerSlot() <= 0) {
            throw new InvalidOrderException("Capacity per slot must be greater than zero");
        }

        if (request.name() == null || request.name().isBlank()) {
            throw new InvalidOrderException("Service zone name is mandatory");
        }
    }

    @Override
    public List<ServiceZoneResponse> getAllServiceZones() {
        log.debug("Fetching all Service Zones");
        return serviceZoneRepository.findAll().stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    public ServiceZoneResponse getServiceZoneById(String zoneId) {
        log.debug("Fetching Service Zone: {}", zoneId);
        ServiceZone zone = serviceZoneRepository.findById(zoneId)
                .orElseThrow(() -> new RuntimeException("Service Zone not found with ID: " + zoneId));
        
        return toResponse(zone);
    }

    @Override
    public ServiceZoneResponse updateZoneStatus(String zoneId, String status) {
        log.info("Updating status of Service Zone {} to {}", zoneId, status);
        ServiceZone zone = serviceZoneRepository.findById(zoneId)
                .orElseThrow(() -> new RuntimeException("Service Zone not found with ID: " + zoneId));
        zone.setStatus(ServiceZoneStatus.valueOf(status.toUpperCase()));
        return toResponse(serviceZoneRepository.save(zone));
    }

    /**
     * Primary check for external Feign clients (Fulfillment, Fleet, etc.)
     */
    @Override
    public boolean existsById(String zoneId) {
        log.debug("Feign check: Zone {} exists?", zoneId);
        return serviceZoneRepository.existsById(zoneId);
    }

    // Helper: Map Entity to Response DTO
    private ServiceZoneResponse toResponse(ServiceZone zone) {
        return new ServiceZoneResponse(
                zone.getZoneId(),
                zone.getName(),
                zone.getStatus() != null ? zone.getStatus().name() : null,
                zone.getTimeZone(),
                zone.getCapacityPerSlot(),
                zone.getPostalCodesJson()
        );
    }
}