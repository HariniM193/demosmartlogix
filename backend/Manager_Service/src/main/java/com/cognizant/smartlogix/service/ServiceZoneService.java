
package com.cognizant.smartlogix.service;

import com.cognizant.smartlogix.dto.Manager.ServiceZoneRequest;
import com.cognizant.smartlogix.dto.Manager.ServiceZoneResponse;

import java.util.List;

/**
 * Service interface for service zone management.
 */
public interface ServiceZoneService {

    /**
     * Creates a service zone configuration.
     *
     * @param request service zone request
     * @return created service zone response
     */
    ServiceZoneResponse createServiceZone(ServiceZoneRequest request);

    /**
     * Get all service zones.
     */
    List<ServiceZoneResponse> getAllServiceZones();

    /**
     * Get service zone by ID.
     */
    ServiceZoneResponse getServiceZoneById(String zoneId);

    /**
     * Update the status of a service zone.
     */
    ServiceZoneResponse updateZoneStatus(String zoneId, String status);

    /**
     * Check if service zone exists by ID.
     */
    boolean existsById(String zoneId);
}
