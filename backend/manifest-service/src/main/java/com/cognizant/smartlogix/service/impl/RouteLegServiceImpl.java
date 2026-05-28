package com.cognizant.smartlogix.service.impl;

import com.cognizant.smartlogix.client.DepotClient;
import com.cognizant.smartlogix.dto.manifest.DepotCoordinatesDTO;
import com.cognizant.smartlogix.dto.manifest.StopDTO;
import com.cognizant.smartlogix.model.Manifest;
import com.cognizant.smartlogix.model.RouteLeg;
import com.cognizant.smartlogix.repository.RouteLegRepository;
import com.cognizant.smartlogix.service.RouteLegService;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.transaction.Transactional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class RouteLegServiceImpl implements RouteLegService {

    private static final Logger logger = LoggerFactory.getLogger(RouteLegServiceImpl.class);

    @Autowired
    private RouteLegRepository routeLegRepository;

    @Autowired
    private ObjectMapper mapper;

    @Autowired
    private DepotClient depotClient;

    private static final int EARTH_RADIUS_KM = 6371;
    private static final double AVG_SPEED_KMH = 30.0;

    @Override
    @Transactional
    public void deleteByManifestId(Long manifestId) {
        routeLegRepository.deleteByManifestId(manifestId);
    }

    @Override
    @Transactional
    public void generateLegsForManifest(Long manifestId, Long depotId, String stopsJson) {
        try {
            List<StopDTO> realStops = mapper.readValue(stopsJson, new TypeReference<>() {});
            routeLegRepository.deleteByManifestId(manifestId);

            if (realStops == null || realStops.isEmpty()) return;

            // SYNCHRONIZED: Completely dynamic fetch using passed depotId parameters
            DepotCoordinatesDTO depotCoords = fetchDepotCoordinates(depotId);

            List<StopDTO> fullChain = new ArrayList<>();

            // Initializing Depot Point via dynamic metrics
            fullChain.add(new StopDTO("DEPOT", 0, null, "Depot Hub", depotCoords.latitude(), depotCoords.longitude(), "START", null));
            fullChain.addAll(realStops);
            // Returning Depot Point via dynamic metrics
            fullChain.add(new StopDTO("DEPOT", realStops.size() + 1, null, "Depot Return", depotCoords.latitude(), depotCoords.longitude(), "END", null));

            for (int i = 0; i < fullChain.size() - 1; i++) {
                StopDTO startNode = fullChain.get(i);
                StopDTO endNode = fullChain.get(i + 1);

                double distance = calculateHaversine(startNode.latitude(), startNode.longitude(),
                        endNode.latitude(), endNode.longitude());

                RouteLeg leg = RouteLeg.builder()
                        .manifest(Manifest.builder().manifestId(manifestId).build())
                        .sequence(i + 1)
                        .fromLocationJson(buildLocationJson(startNode))
                        .toLocationJson(buildLocationJson(endNode))
                        .distanceKm(Math.round(distance * 100.0) / 100.0)
                        .estimatedDurationMinutes((int) ((distance / AVG_SPEED_KMH) * 60))
                        .status("PLANNED")
                        .build();

                routeLegRepository.save(leg);
            }
        } catch (JsonProcessingException e) {
            throw new RuntimeException("Failed to process routing chain data structures", e);
        }
    }

    private DepotCoordinatesDTO fetchDepotCoordinates(Long depotId) {
        try {
            DepotCoordinatesDTO dynamicDepot = depotClient.getDepotCoordinates(depotId);
            if (dynamicDepot == null || dynamicDepot.latitude() == null || dynamicDepot.longitude() == null) {
                throw new IllegalStateException("Depot service returned empty coordinate profiles for ID: " + depotId);
            }
            return dynamicDepot;
        } catch (Exception e) {
            logger.error("Failed to dynamically look up coordinates for Depot ID: {}", depotId, e);
            throw new RuntimeException("Routing Engine Unreachable: Cannot calculate telemetry without fallback depot nodes.", e);
        }
    }

    private String buildLocationJson(StopDTO stop) throws JsonProcessingException {
        Map<String, Object> locationMap = new HashMap<>();
        locationMap.put("id", stop.fulfillmentId());
        locationMap.put("lat", stop.latitude());
        locationMap.put("lng", stop.longitude());

        return mapper.writeValueAsString(locationMap);
    }

    private double calculateHaversine(double lat1, double lon1, double lat2, double lon2) {
        double latDistance = Math.toRadians(lat2 - lat1);
        double lonDistance = Math.toRadians(lon2 - lon1);

        double a = Math.sin(latDistance / 2) * Math.sin(latDistance / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(lonDistance / 2) * Math.sin(lonDistance / 2);

        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

        return (EARTH_RADIUS_KM * c) * 1.2;
    }
}