package com.cognizant.smartlogix.service.impl;

import com.cognizant.smartlogix.client.AccountClient;
import com.cognizant.smartlogix.client.DepotClient;
import com.cognizant.smartlogix.client.FleetClient;
import com.cognizant.smartlogix.client.FulfillmentClient;
import com.cognizant.smartlogix.client.NotificationClient;
import com.cognizant.smartlogix.dto.manifest.*;
import com.cognizant.smartlogix.exception.manifest.EntityNotFoundException;
import com.cognizant.smartlogix.model.Manifest;
import com.cognizant.smartlogix.repository.ManifestRepository;
import com.cognizant.smartlogix.repository.RouteLegRepository;
import com.cognizant.smartlogix.service.ManifestService;
import com.cognizant.smartlogix.service.PdfExportService;
import com.cognizant.smartlogix.service.RouteLegService;
import jakarta.transaction.Transactional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
public class ManifestServiceImpl implements ManifestService {

    private static final Logger logger = LoggerFactory.getLogger(ManifestServiceImpl.class);

    @Autowired
    private ManifestRepository manifestRepository;

    @Autowired
    private RouteLegRepository routeLegRepository;

    @Autowired
    private RouteLegService routeLegService;

    @Autowired
    private PdfExportService pdfExportService;

    @Autowired
    private ManifestMapper manifestMapper;

    @Autowired
    private FleetClient fleetClient;

    @Autowired
    private AccountClient accountClient;

    @Autowired
    private DepotClient depotClient;

    @Autowired
    private FulfillmentClient fulfillmentClient;

    @Autowired
    private NotificationClient notificationClient;

    private static final double AVG_SPEED_KMH = 30.0;
    private static final int SERVICE_TIME_MINS = 5;

    @Override
    @Transactional
    public ManifestResponseDTO generateDeterministicManifest(ManifestRequestDTO request) {
        validateExternalEntities(request.depotId(), request.vehicleId(), request.driverId());

        if (request.orders() != null) {
            for (OrderInputDTO order : request.orders()) {
                validateFulfillment(order.fulfillmentId());
            }
        }

        validateCoordinates(request.orders());
        DepotCoordinatesDTO depotCoords = fetchDepotCoordinates(request.depotId());

        Manifest manifest = Manifest.builder()
                .depotId(request.depotId())
                .vehicleId(request.vehicleId())
                .driverId(request.driverId())
                .date(request.scheduledDate())
                .status("OPTIMIZED")
                .build();

        LocalDateTime currentTime = LocalDateTime.of(request.scheduledDate(), LocalTime.of(8, 0));
        manifest.setStartAt(currentTime);

        List<StopDTO> stops = new ArrayList<>();
        double currentLat = depotCoords.latitude();
        double currentLon = depotCoords.longitude();
        double currentWeight = 0.0;
        int sequence = 1;

        for (OrderInputDTO order : request.orders()) {
            if (order.weight() == null) throw new IllegalArgumentException("Weight missing for fulfillment: " + order.fulfillmentId());
            if (currentWeight + order.weight() > request.maxCapacityKg()) continue;

            double distance = calculateHaversine(currentLat, currentLon, order.lat(), order.lng());
            currentTime = currentTime.plusMinutes((long) ((distance / AVG_SPEED_KMH) * 60));

            stops.add(new StopDTO(
                    order.fulfillmentId(),
                    sequence++,
                    currentTime.toString(),
                    "Weight: " + order.weight() + "kg",
                    order.lat(),
                    order.lng(),
                    "PENDING",
                    null
            ));

            currentWeight += order.weight();
            currentLat = order.lat();
            currentLon = order.lng();
            currentTime = currentTime.plusMinutes(SERVICE_TIME_MINS);
        }

        return finalizeManifest(manifest, stops, currentLat, currentLon, currentTime);
    }

    @Override
    @Transactional
    public ManifestResponseDTO updateManifestManualOverride(Long manifestId, List<StopDTO> stops) {
        Manifest manifest = findManifest(manifestId);

        if (isExecutionLocked(manifest.getStatus())) {
            throw new IllegalStateException("Updates prohibited: Manifest is currently " + manifest.getStatus());
        }

        if (stops != null) {
            for (StopDTO stop : stops) {
                validateFulfillmentExists(stop.fulfillmentId());
            }
        }

        DepotCoordinatesDTO depotCoords = fetchDepotCoordinates(manifest.getDepotId());

        LocalDateTime currentTime = manifest.getStartAt();
        double currentLat = depotCoords.latitude();
        double currentLon = depotCoords.longitude();
        List<StopDTO> updatedStops = new ArrayList<>();

        for (StopDTO stop : stops) {
            double distance = calculateHaversine(currentLat, currentLon, stop.latitude(), stop.longitude());
            currentTime = currentTime.plusMinutes((long) ((distance / AVG_SPEED_KMH) * 60));

            updatedStops.add(new StopDTO(
                    stop.fulfillmentId(), stop.sequence(), currentTime.toString(),
                    stop.handlingInstructions(), stop.latitude(), stop.longitude(),
                    stop.status(), stop.actualArrivalTime()
            ));

            currentLat = stop.latitude();
            currentLon = stop.longitude();
            currentTime = currentTime.plusMinutes(SERVICE_TIME_MINS);
        }

        manifest.setStatus("MANUALLY_OPTIMIZED");
        return finalizeManifest(manifest, updatedStops, currentLat, currentLon, currentTime);
    }

    @Override
    @Transactional
    public ManifestResponseDTO updateManifestDetails(Long manifestId, ManifestDetailsUpdateDTO dto) {
        Manifest manifest = findManifest(manifestId);

        if (isExecutionLocked(manifest.getStatus())) {
            throw new IllegalStateException("Detail updates prohibited: Manifest is currently " + manifest.getStatus());
        }

        if (dto.vehicleId() != null && !dto.vehicleId().isBlank()) {
            validateVehicle(dto.vehicleId());
            manifest.setVehicleId(dto.vehicleId());
        }
        if (dto.driverId() != null && !dto.driverId().isBlank()) {
            validateDriver(dto.driverId());
            manifest.setDriverId(dto.driverId());
        }
        if (dto.scheduledDate() != null) {
            manifest.setDate(dto.scheduledDate());
        }

        manifest.setStatus("MANUALLY_OPTIMIZED");
        return getResponse(manifestRepository.save(manifest));
    }

    @Override
    @Transactional
    public ManifestResponseDTO markStopAsCompleted(Long manifestId, String fulfillmentId) {
        Manifest manifest = findManifest(manifestId);

        if (!"STARTED".equals(manifest.getStatus())) {
            throw new IllegalStateException("Cannot complete stops until the trip has STARTED.");
        }

        List<StopDTO> stops = manifestMapper.deserializeStops(manifest.getStopsJson());

        StopDTO targetStop = stops.stream()
                .filter(s -> s.fulfillmentId().equals(fulfillmentId))
                .findFirst()
                .orElseThrow(() -> new EntityNotFoundException("Stop not found"));

        if ("COMPLETED".equalsIgnoreCase(targetStop.status())) {
            throw new IllegalStateException("Order already completed.");
        }

        int idx = stops.indexOf(targetStop);
        stops.set(idx, new StopDTO(
                targetStop.fulfillmentId(), targetStop.sequence(), targetStop.estimatedArrivalTime(),
                targetStop.handlingInstructions(), targetStop.latitude(), targetStop.longitude(),
                "COMPLETED", LocalDateTime.now().toString()
        ));

        routeLegRepository.updateStatusByManifestAndSequence(manifestId, targetStop.sequence(), "COMPLETED");

        manifest.setStopsJson(manifestMapper.serializeStops(stops));
        if (stops.stream().allMatch(s -> "COMPLETED".equals(s.status()))) {
            manifest.setStatus("COMPLETED");
        }

        return getResponse(manifestRepository.save(manifest));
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

    private void validateFulfillment(String fulfillmentId) {
        try {
            validateFulfillmentExists(fulfillmentId);

            if (manifestRepository.countFulfillmentInCompletedManifests(fulfillmentId) > 0) {
                throw new IllegalStateException("Fulfillment '" + fulfillmentId + "' has already been delivered.");
            }

            if (manifestRepository.countFulfillmentInActiveManifests(fulfillmentId) > 0) {
                throw new IllegalStateException("Fulfillment '" + fulfillmentId + "' is already assigned to an active manifest.");
            }
        } catch (Exception e) {
            logger.warn("Fulfillment validation failed for {}: {}", fulfillmentId, e.getMessage());
            throw e;
        }
    }

    private void validateFulfillmentExists(String fulfillmentId) {
        if (!fulfillmentClient.existsById(fulfillmentId)) {
            throw new EntityNotFoundException("Fulfillment ID: " + fulfillmentId + " not found");
        }
    }

    private void validateExternalEntities(Long depotId, String vehicleId, String driverId) {
        try {
            validateDepot(depotId);
            validateVehicle(vehicleId);
            validateDriver(driverId);
        } catch (Exception e) {
            throw new EntityNotFoundException("Failed to validate external entities: " + e.getMessage());
        }
    }

    private void validateDepot(Long depotId) {
        if (!depotClient.existsById(depotId)) throw new EntityNotFoundException("Depot ID: " + depotId + " not found");
    }

    private void validateVehicle(String vehicleId) {
        if (!fleetClient.existsById(vehicleId)) throw new EntityNotFoundException("Vehicle ID: " + vehicleId + " not found");
    }

    private void validateDriver(String driverId) {
        if (!accountClient.existsById(driverId)) throw new EntityNotFoundException("Driver ID: " + driverId + " not found");
    }

    private ManifestResponseDTO finalizeManifest(Manifest manifest, List<StopDTO> stops, double lastLat, double lastLon, LocalDateTime time) {
        DepotCoordinatesDTO depotCoords = fetchDepotCoordinates(manifest.getDepotId());

        double returnDist = calculateHaversine(lastLat, lastLon, depotCoords.latitude(), depotCoords.longitude());
        manifest.setEndAt(time.plusMinutes((long) ((returnDist / AVG_SPEED_KMH) * 60)));
        manifest.setStopsJson(manifestMapper.serializeStops(stops));

        Manifest saved = manifestRepository.save(manifest);

        // SYNCHRONIZED: Passing dynamic depotId directly down to routeLegService
        routeLegService.generateLegsForManifest(saved.getManifestId(), saved.getDepotId(), saved.getStopsJson());

        try {
            notificationClient.createNotification(Map.of(
                "role", "DRIVER",
                "type", "MANIFEST_CREATED",
                "message", "New manifest created for driver " + saved.getDriverId() + " on " + saved.getDate(),
                "relatedId", String.valueOf(saved.getManifestId())
            ));
        } catch (Exception ex) {
            logger.warn("Could not post manifest created notification: {}", ex.getMessage());
        }

        return getResponse(saved);
    }

    private ManifestResponseDTO getResponse(Manifest m) {
        List<StopDTO> stops = manifestMapper.deserializeStops(m.getStopsJson());
        double totalDist = 0.0;

        if (!stops.isEmpty()) {
            DepotCoordinatesDTO depotCoords = fetchDepotCoordinates(m.getDepotId());
            double cLat = depotCoords.latitude();
            double cLon = depotCoords.longitude();

            for (StopDTO s : stops) {
                totalDist += calculateHaversine(cLat, cLon, s.latitude(), s.longitude());
                cLat = s.latitude();
                cLon = s.longitude();
            }
            totalDist += calculateHaversine(cLat, cLon, depotCoords.latitude(), depotCoords.longitude());
        }
        return manifestMapper.toResponseDTO(m, totalDist);
    }

    private double calculateHaversine(double lat1, double lon1, double lat2, double lon2) {
        final int R = 6371;
        double latDistance = Math.toRadians(lat2 - lat1);
        double lonDistance = Math.toRadians(lon2 - lon1);

        double a = Math.sin(latDistance / 2) * Math.sin(latDistance / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(lonDistance / 2) * Math.sin(lonDistance / 2);

        return (R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)))) * 1.2;
    }

    private Manifest findManifest(Long id) {
        return manifestRepository.findById(id).orElseThrow(() -> new EntityNotFoundException("Manifest not found."));
    }

    private void validateCoordinates(List<OrderInputDTO> orders) {
        if (orders == null) return;
        orders.forEach(o -> {
            if (Math.abs(o.lat()) > 90 || Math.abs(o.lng()) > 180) throw new IllegalArgumentException("Invalid coordinates");
        });
    }

    private boolean isExecutionLocked(String status) {
        return List.of("STARTED", "COMPLETED", "CANCELLED").contains(status);
    }

    @Override
    @Transactional
    public ManifestResponseDTO dispatchManifest(Long id) {
        Manifest m = findManifest(id);
        if (!List.of("OPTIMIZED", "MANUALLY_OPTIMIZED").contains(m.getStatus())) {
            throw new IllegalStateException("Cannot dispatch in status: " + m.getStatus());
        }
        m.setStatus("DISPATCHED");
        Manifest dispatched = manifestRepository.save(m);
        try {
            notificationClient.createNotification(Map.of(
                "role", "DRIVER",
                "type", "MANIFEST_DISPATCHED",
                "message", "Manifest dispatched for driver " + dispatched.getDriverId() + " on " + dispatched.getDate(),
                "relatedId", String.valueOf(dispatched.getManifestId())
            ));
        } catch (Exception ex) {
            logger.warn("Could not post manifest dispatched notification: {}", ex.getMessage());
        }
        return getResponse(dispatched);
    }

    @Override
    @Transactional
    public ManifestResponseDTO startTrip(Long id) {
        Manifest m = findManifest(id);
        if (!"DISPATCHED".equals(m.getStatus())) throw new IllegalStateException("Manifest must be DISPATCHED first.");
        m.setStatus("STARTED");
        routeLegRepository.findByManifestManifestId(id).forEach(l -> {
            l.setStatus("IN_PROGRESS");
            routeLegRepository.save(l);
        });
        return getResponse(manifestRepository.save(m));
    }

    @Override
    @Transactional
    public void cancelManifest(Long id) {
        Manifest m = findManifest(id);
        m.setStatus("CANCELLED");
        manifestRepository.save(m);
        routeLegRepository.findByManifestManifestId(id).forEach(l -> {
            l.setStatus("CANCELLED");
            routeLegRepository.save(l);
        });
    }

    @Override
    public void deleteManifest(Long id) {
        Manifest manifest = manifestRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Manifest " + id + " not found"));
        manifest.setStatus("DELETED");
        manifestRepository.save(manifest);
        logger.info("Manifest #{} soft-deleted (status → DELETED)", id);
    }

    @Override public ManifestResponseDTO getManifestById(Long id) { return getResponse(findManifest(id)); }
    @Override public byte[] exportManifestToPdf(Long id) { return pdfExportService.generateManifestPdf(getManifestById(id)); }
    @Override public List<ManifestResponseDTO> getManifestsByStatus(String s) { return manifestRepository.findByStatus(s).stream().map(this::getResponse).toList(); }
    @Override public List<ManifestResponseDTO> getManifestsByVehicle(String v) { return manifestRepository.findByVehicleId(v).stream().map(this::getResponse).toList(); }

    @Override
    public List<ManifestResponseDTO> searchManifests(String s, String d, LocalDate dt) {
        List<Manifest> m = (s != null) ? manifestRepository.findByStatus(s) :
                (dt != null) ? manifestRepository.findByDate(dt) :
                        (d != null) ? manifestRepository.findByDriverId(d) :
                                manifestRepository.findAll();
        return m.stream().map(this::getResponse).toList();
    }
}