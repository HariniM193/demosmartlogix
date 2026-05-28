package com.cognizant.smartlogix.service.impl;

import com.cognizant.smartlogix.dto.Manager.ZoneCheckResponse;
import com.cognizant.smartlogix.exception.manager.CapacityExceededException;
import com.cognizant.smartlogix.exception.manager.InvalidOrderException;
import com.cognizant.smartlogix.exception.manager.OutOfServiceZoneException;
import com.cognizant.smartlogix.model.ServiceZone;
import com.cognizant.smartlogix.model.data.ServiceZoneStatus;
import com.cognizant.smartlogix.repository.FulfillmentRepository;
import com.cognizant.smartlogix.repository.ServiceZoneRepository;
import com.cognizant.smartlogix.service.ZoneValidationService;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Implements geographic zone matching using two strategies:
 *
 * Strategy 1 – Postal/PIN Code Lookup:
 *   Each ServiceZone stores a JSON array of postal codes in postalCodesJson.
 *   We iterate active zones and check set membership. O(zones × codes) but
 *   zones are few and codes are cached in the JPA first-level cache.
 *
 * Strategy 2 – Coordinate Bounding Box (fallback):
 *   If no postal match, parse the polygonGeoJson of each zone, compute the
 *   axis-aligned bounding box, and check if (lat, lon) falls inside.
 *   Not a true point-in-polygon, but deterministic and avoids PostGIS dependency.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class ZoneValidationServiceImpl implements ZoneValidationService {

    private final ServiceZoneRepository serviceZoneRepository;
    private final FulfillmentRepository fulfillmentRepository;
    private final ObjectMapper objectMapper;

    // ── Public preview (never throws) ────────────────────────────────────────

    @Override
    public ZoneCheckResponse checkZone(String postalCode, Double lat, Double lon,
                                        LocalDateTime deliveryWindowStart) {
        try {
            ServiceZone zone = resolveZoneInternal(postalCode, lat, lon);

            List<String> levels  = parseSlaLevels(zone.getSlaConfigJson());
            Double       maxWt   = parseSlaMaxWeight(zone.getSlaConfigJson());
            Integer      remaining = null;

            if (deliveryWindowStart != null && zone.getCapacityPerSlot() != null) {
                LocalDate day      = deliveryWindowStart.toLocalDate();
                LocalDateTime start = day.atStartOfDay();
                LocalDateTime end   = day.plusDays(1).atStartOfDay();
                long used           = fulfillmentRepository.countActiveInZoneForSlot(zone.getZoneId(), start, end);
                remaining = (int) Math.max(0, zone.getCapacityPerSlot() - used);
                if (remaining == 0) {
                    return new ZoneCheckResponse(false, "CAPACITY_EXCEEDED",
                            "Zone '" + zone.getName() + "' is at maximum capacity for this delivery slot.",
                            zone.getZoneId(), zone.getName(), zone.getTimeZone(), levels, maxWt, 0);
                }
            }

            return new ZoneCheckResponse(true, "IN_ZONE",
                    "Delivery location is within service zone '" + zone.getName() + "'.",
                    zone.getZoneId(), zone.getName(), zone.getTimeZone(), levels, maxWt, remaining);

        } catch (OutOfServiceZoneException e) {
            return new ZoneCheckResponse(false, "OUT_OF_ZONE",
                    "Delivery location is outside all active service zones.", null, null, null,
                    Collections.emptyList(), null, null);
        } catch (Exception e) {
            log.warn("Zone check failed unexpectedly: {}", e.getMessage());
            return new ZoneCheckResponse(false, "OUT_OF_ZONE",
                    "Unable to determine service zone. Verify the address.", null, null, null,
                    Collections.emptyList(), null, null);
        }
    }

    // ── Strict pipeline resolution (throws on failure) ────────────────────────

    @Override
    public ServiceZone resolveZone(String postalCode, Double lat, Double lon) {
        return resolveZoneInternal(postalCode, lat, lon);
    }

    @Override
    public void validateCapacity(String zoneId, Integer capacityPerSlot, LocalDateTime deliveryWindowStart) {
        if (capacityPerSlot == null || deliveryWindowStart == null) return;

        LocalDate     day   = deliveryWindowStart.toLocalDate();
        LocalDateTime start = day.atStartOfDay();
        LocalDateTime end   = day.plusDays(1).atStartOfDay();

        long used = fulfillmentRepository.countActiveInZoneForSlot(zoneId, start, end);
        if (used >= capacityPerSlot) {
            throw new CapacityExceededException(
                "Zone '" + zoneId + "' has reached its slot capacity of " + capacityPerSlot +
                " orders for " + day + ". Choose a different delivery date or zone.");
        }
        log.debug("Zone {} capacity OK: {}/{}", zoneId, used, capacityPerSlot);
    }

    @Override
    public void validateSla(ServiceZone zone, String serviceLevel, Double packageWeightKg) {
        if (serviceLevel == null) return;

        List<String> supported = parseSlaLevels(zone.getSlaConfigJson());
        if (!supported.isEmpty() && !supported.contains(serviceLevel.toUpperCase())) {
            throw new InvalidOrderException(
                "Service level '" + serviceLevel + "' is not available in zone '" + zone.getName() +
                "'. Supported levels: " + supported);
        }

        Double maxWeight = parseSlaMaxWeight(zone.getSlaConfigJson());
        if (maxWeight != null && packageWeightKg != null && packageWeightKg > maxWeight) {
            throw new InvalidOrderException(
                "Package weight " + packageWeightKg + " kg exceeds zone '" + zone.getName() +
                "' maximum of " + maxWeight + " kg.");
        }
    }

    // ── Internal zone-resolution logic ────────────────────────────────────────

    private ServiceZone resolveZoneInternal(String postalCode, Double lat, Double lon) {
        List<ServiceZone> activeZones = serviceZoneRepository.findByStatus(ServiceZoneStatus.ACTIVE);

        if (activeZones.isEmpty()) {
            throw new OutOfServiceZoneException("No active service zones are configured.");
        }

        // Strategy 1: postal code lookup
        if (postalCode != null && !postalCode.isBlank()) {
            Optional<ServiceZone> byPostal = matchByPostalCode(activeZones, postalCode.trim());
            if (byPostal.isPresent()) {
                log.debug("Zone matched by postal code '{}' → {}", postalCode, byPostal.get().getZoneId());
                return byPostal.get();
            }
        }

        // Strategy 2: bounding-box coordinate fallback
        if (lat != null && lon != null) {
            Optional<ServiceZone> byCoords = matchByBoundingBox(activeZones, lat, lon);
            if (byCoords.isPresent()) {
                log.debug("Zone matched by coords ({},{}) → {}", lat, lon, byCoords.get().getZoneId());
                return byCoords.get();
            }
        }

        throw new OutOfServiceZoneException(
            "Delivery location (postal: " + postalCode + ", coords: " + lat + "," + lon +
            ") is outside all active service zones.");
    }

    // ── Strategy 1: postal code ───────────────────────────────────────────────

    private Optional<ServiceZone> matchByPostalCode(List<ServiceZone> zones, String postalCode) {
        for (ServiceZone zone : zones) {
            if (zone.getPostalCodesJson() == null) continue;
            try {
                List<String> codes = objectMapper.readValue(
                        zone.getPostalCodesJson(), new TypeReference<List<String>>() {});
                if (codes.stream().anyMatch(postalCode::equalsIgnoreCase)) {
                    return Optional.of(zone);
                }
            } catch (Exception e) {
                log.warn("Could not parse postalCodesJson for zone {}: {}", zone.getZoneId(), e.getMessage());
            }
        }
        return Optional.empty();
    }

    // ── Strategy 2: bounding box from GeoJSON polygon ─────────────────────────

    /**
     * Parses the polygonGeoJson of each zone as a GeoJSON Feature/Polygon,
     * derives an axis-aligned bounding box, and checks if (lat, lon) is inside.
     *
     * GeoJSON coordinate order is [longitude, latitude].
     */
    private Optional<ServiceZone> matchByBoundingBox(List<ServiceZone> zones, double lat, double lon) {
        for (ServiceZone zone : zones) {
            if (zone.getPolygonGeoJson() == null) continue;
            try {
                double[] bbox = extractBoundingBox(zone.getPolygonGeoJson());
                if (bbox == null) continue;
                // bbox = [minLon, minLat, maxLon, maxLat]
                if (lon >= bbox[0] && lon <= bbox[2] && lat >= bbox[1] && lat <= bbox[3]) {
                    return Optional.of(zone);
                }
            } catch (Exception e) {
                log.warn("Could not parse polygonGeoJson for zone {}: {}", zone.getZoneId(), e.getMessage());
            }
        }
        return Optional.empty();
    }

    /**
     * Returns [minLon, minLat, maxLon, maxLat] from a GeoJSON Polygon/Feature.
     * Supports both Feature and raw Polygon geometry types.
     */
    private double[] extractBoundingBox(String geoJson) {
        try {
            JsonNode root = objectMapper.readTree(geoJson);
            JsonNode coords = null;

            // Navigate to coordinates array
            if ("Feature".equals(root.path("type").asText())) {
                coords = root.path("geometry").path("coordinates");
            } else if ("Polygon".equals(root.path("type").asText())) {
                coords = root.path("coordinates");
            }
            if (coords == null || coords.isMissingNode() || !coords.isArray()) return null;

            // First ring of the polygon
            JsonNode ring = coords.get(0);
            if (ring == null || !ring.isArray()) return null;

            double minLon = Double.MAX_VALUE, minLat = Double.MAX_VALUE;
            double maxLon = -Double.MAX_VALUE, maxLat = -Double.MAX_VALUE;

            for (JsonNode pt : ring) {
                double pLon = pt.get(0).asDouble();
                double pLat = pt.get(1).asDouble();
                if (pLon < minLon) minLon = pLon;
                if (pLon > maxLon) maxLon = pLon;
                if (pLat < minLat) minLat = pLat;
                if (pLat > maxLat) maxLat = pLat;
            }
            return new double[]{minLon, minLat, maxLon, maxLat};
        } catch (Exception e) {
            return null;
        }
    }

    // ── SLA config parsers ────────────────────────────────────────────────────

    @SuppressWarnings("unchecked")
    private List<String> parseSlaLevels(String slaConfigJson) {
        if (slaConfigJson == null) return Collections.emptyList();
        try {
            Map<String, Object> cfg = objectMapper.readValue(slaConfigJson, new TypeReference<>() {});
            Object raw = cfg.get("serviceLevels");
            if (raw instanceof List<?> list) {
                List<String> result = new ArrayList<>();
                list.forEach(item -> result.add(item.toString().toUpperCase()));
                return result;
            }
        } catch (Exception e) {
            log.warn("Could not parse slaConfigJson serviceLevels: {}", e.getMessage());
        }
        return Collections.emptyList();
    }

    private Double parseSlaMaxWeight(String slaConfigJson) {
        if (slaConfigJson == null) return null;
        try {
            Map<String, Object> cfg = objectMapper.readValue(slaConfigJson, new TypeReference<>() {});
            Object raw = cfg.get("maxWeightKg");
            if (raw instanceof Number n) return n.doubleValue();
        } catch (Exception e) {
            log.warn("Could not parse slaConfigJson maxWeightKg: {}", e.getMessage());
        }
        return null;
    }
}
