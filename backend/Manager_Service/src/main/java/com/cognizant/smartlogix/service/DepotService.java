package com.cognizant.smartlogix.service;

import com.cognizant.smartlogix.dto.Manager.DepotCoordinatesDTO;
import com.cognizant.smartlogix.dto.Manager.DepotRequest;
import com.cognizant.smartlogix.dto.Manager.DepotResponse;

import java.util.List;

/**
 * Service interface for managing depots.
 */
public interface DepotService {

    /**
     * Create a new depot.
     */
    DepotResponse createDepot(DepotRequest request);

    /**
     * Get depot by ID.
     */
    DepotResponse getDepotById(Long depotId);

    /**
     * Get all depots.
     */
    List<DepotResponse> getAllDepots();

    /**
     * Update depot by ID.
     */
    DepotResponse updateDepot(Long depotId, DepotRequest request);

    /**
     * Delete depot by ID.
     */
    void deleteDepot(Long depotId);

    /**
     * Check if depot exists by ID.
     */
    boolean existsById(Long depotId);

    public DepotCoordinatesDTO getCoordinatesById(Long id);
}
