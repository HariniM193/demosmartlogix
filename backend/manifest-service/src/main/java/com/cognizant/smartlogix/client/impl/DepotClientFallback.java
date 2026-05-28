package com.cognizant.smartlogix.client.impl;

import com.cognizant.smartlogix.client.DepotClient;
import com.cognizant.smartlogix.dto.manifest.DepotCoordinatesDTO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * Fallback implementation of DepotClient.
 * Gracefully handles temporary unavailability of the Manager Service.
 */
@Component
public class DepotClientFallback implements DepotClient {

    private static final Logger logger = LoggerFactory.getLogger(DepotClientFallback.class);

    // Safe fallback constants (your original Chennai Hub metrics)
    private static final double FALLBACK_LAT = 13.0067;
    private static final double FALLBACK_LON = 80.2206;

    @Override
    public boolean existsById(Long id) {
        // Log a high-visibility warning to your console logs
        logger.error("FALLBACK TRIGGERED: Manager Service communication timeout or error for Depot ID: {}. Bypassing verification check.", id);

        // Returning true acts as a safe circuit bypass.
        // It lets your ManifestServiceImpl proceed with calculations during service disruptions.
        return true;
    }

    @Override
    public DepotCoordinatesDTO getDepotCoordinates(Long id) {
        logger.error("FALLBACK TRIGGERED (getDepotCoordinates): Manager Service offline for Depot ID: {}. Injecting fallback hub coordinates.", id);

        // Return a mock/stub DTO object matching the interface requirements
        return new DepotCoordinatesDTO(
                id,
                "FALLBACK-HUB-OFFLINE",
                FALLBACK_LAT,
                FALLBACK_LON
        );
    }
}