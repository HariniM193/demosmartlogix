package com.cognizant.smartlogix.service.impl;

import com.cognizant.smartlogix.dto.Manager.DepotCoordinatesDTO;
import com.cognizant.smartlogix.dto.Manager.DepotRequest;
import com.cognizant.smartlogix.dto.Manager.DepotResponse;
import com.cognizant.smartlogix.model.Depot;
import com.cognizant.smartlogix.repository.DepotRepository;
import com.cognizant.smartlogix.service.DepotService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Implementation of DepotService.
 * Handles CRUD operations for depots.
 */
@Service
public class DepotServiceImpl implements DepotService {

    private static final Logger logger = LoggerFactory.getLogger(DepotServiceImpl.class);

    @Autowired
    private DepotRepository depotRepository;

    @Autowired
    private ObjectMapper objectMapper;

    @Override
    public DepotResponse createDepot(DepotRequest request) {
        logger.info("Creating new depot: {}", request.name());
        
        Depot depot = new Depot();
        depot.setName(request.name());
        depot.setAddressJson(request.addressJson());
        depot.setTimeZone(request.timeZone());
        depot.setCapacityJson(request.capacityJson());
        depot.setStatus(request.status() != null ? request.status() : "ACTIVE");

        Depot saved = depotRepository.save(depot);
        logger.info("Depot created successfully with ID: {}", saved.getDepotId());
        
        return toResponse(saved);
    }

    @Override
    public DepotResponse getDepotById(Long depotId) {
        logger.debug("Fetching depot with ID: {}", depotId);
        
        Depot depot = depotRepository.findById(depotId)
                .orElseThrow(() -> {
                    logger.warn("Depot not found with ID: {}", depotId);
                    return new RuntimeException("Depot not found with ID: " + depotId);
                });
        
        return toResponse(depot);
    }

    @Override
    public List<DepotResponse> getAllDepots() {
        logger.debug("Fetching all depots");
        
        return depotRepository.findAll().stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    public DepotResponse updateDepot(Long depotId, DepotRequest request) {
        logger.info("Updating depot with ID: {}", depotId);
        
        Depot depot = depotRepository.findById(depotId)
                .orElseThrow(() -> {
                    logger.warn("Depot not found with ID: {}", depotId);
                    return new RuntimeException("Depot not found with ID: " + depotId);
                });

        if (request.name() != null) depot.setName(request.name());
        if (request.addressJson() != null) depot.setAddressJson(request.addressJson());
        if (request.timeZone() != null) depot.setTimeZone(request.timeZone());
        if (request.capacityJson() != null) depot.setCapacityJson(request.capacityJson());
        if (request.status() != null) depot.setStatus(request.status());

        Depot updated = depotRepository.save(depot);
        logger.info("Depot updated successfully with ID: {}", updated.getDepotId());
        
        return toResponse(updated);
    }

    @Override
    public void deleteDepot(Long depotId) {
        logger.info("Deleting depot with ID: {}", depotId);
        
        if (!depotRepository.existsById(depotId)) {
            logger.warn("Attempting to delete non-existent depot with ID: {}", depotId);
            throw new RuntimeException("Depot not found with ID: " + depotId);
        }
        
        depotRepository.deleteById(depotId);
        logger.info("Depot deleted successfully with ID: {}", depotId);
    }

    @Override
    public boolean existsById(Long depotId) {
        logger.debug("Checking if depot exists with ID: {}", depotId);
        return depotRepository.existsById(depotId);
    }

    private DepotResponse toResponse(Depot depot) {
        return new DepotResponse(
                depot.getDepotId(),
                depot.getName(),
                depot.getAddressJson(),
                depot.getTimeZone(),
                depot.getCapacityJson(),
                depot.getStatus()
        );
    }

    @Override
    public DepotCoordinatesDTO getCoordinatesById(Long id) {
        Depot depot = depotRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Depot not found for ID: " + id));

        double latitude = 0.0;
        double longitude = 0.0;

        try {
            // Parse the addressJson block dynamically.
            // Accepts both "latitude"/"longitude" and the short "lat"/"lon" keys
            // so existing records and new records saved by the frontend both resolve correctly.
            if (depot.getAddressJson() != null && !depot.getAddressJson().isBlank()) {
                JsonNode addressNode = objectMapper.readTree(depot.getAddressJson());

                if (addressNode.has("latitude")) {
                    latitude = addressNode.get("latitude").asDouble();
                } else if (addressNode.has("lat")) {
                    latitude = addressNode.get("lat").asDouble();
                }

                if (addressNode.has("longitude")) {
                    longitude = addressNode.get("longitude").asDouble();
                } else if (addressNode.has("lon")) {
                    longitude = addressNode.get("lon").asDouble();
                }
            }
        } catch (Exception e) {
            throw new RuntimeException("Malformed addressJson profile for Depot ID: " + id, e);
        }

        if (latitude == 0.0 && longitude == 0.0) {
            logger.warn("Depot ID {} has no coordinates in addressJson — routing distances will be incorrect. " +
                        "Edit the depot and enter a valid Latitude/Longitude.", id);
        }

        // Return the structured DTO back to your controller and Feign Client
        return new DepotCoordinatesDTO(
                depot.getDepotId(),
                depot.getName(),
                latitude,
                longitude
        );
    }
}
