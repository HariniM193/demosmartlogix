package com.cognizant.smartlogix.controller;

import com.cognizant.smartlogix.dto.Driver.request.LocationDetails;
import com.cognizant.smartlogix.dto.Driver.request.TrackingEventRequest;
import com.cognizant.smartlogix.dto.Driver.request.TrackingMetadata;
import com.cognizant.smartlogix.dto.Driver.response.TrackingEventResponse;
import com.cognizant.smartlogix.dto.ResponseMapper;
import com.cognizant.smartlogix.model.TrackingEvent;
import com.cognizant.smartlogix.model.data.EventType;
import com.cognizant.smartlogix.security.RoleRequired;
import com.cognizant.smartlogix.service.TrackingEventService;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.ratelimiter.annotation.RateLimiter;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping({"/api/v1/driver/events", "/driver-service/api/v1/driver/events"})
@RequiredArgsConstructor
@Slf4j
@Validated
@CircuitBreaker(name = "trackingService", fallbackMethod = "trackingFallback")
@RateLimiter(name = "trackingService")
public class TrackingEventController {

    private final TrackingEventService trackingEventService;
    private final ResponseMapper mapper;

    /**
     * UNIVERSAL FALLBACK
     */
    public ResponseEntity<Object> trackingFallback(Throwable t) {
        log.error("Driver Service failed. Reason: {}", t.getMessage());

        Map<String, Object> errorBody = new LinkedHashMap<>();
        errorBody.put("timestamp", LocalDateTime.now());
        errorBody.put("message", "Driver Service Error: " + t.getMessage());

        if (t.getMessage().contains("401")) {
            errorBody.put("status", 401);
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(errorBody);
        }

        if (t.getMessage().contains("503") || t.getMessage().contains("Load balancer")) {
            errorBody.put("status", 503);
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(errorBody);
        }

        errorBody.put("status", 500);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(errorBody);
    }

    @PostMapping("/{fulfillmentId}")
    @RoleRequired({"DRIVER"})
    public ResponseEntity<TrackingEventResponse> recordEvent(
            @PathVariable String fulfillmentId,
            @RequestParam EventType type,
            @RequestBody(required = false) LocationDetails location,
            @RequestHeader(value = "X-Device-ID", required = false) String deviceId,
            @RequestHeader(value = "X-App-Version", required = false) String appVersion) {

        TrackingMetadata metadata = new TrackingMetadata(
                deviceId != null ? deviceId : "UNKNOWN-DEVICE",
                "100%",
                false,
                String.valueOf(System.currentTimeMillis()),
                appVersion != null ? appVersion : "1.0.0"
        );

        TrackingEvent event = trackingEventService.recordEvent(
                fulfillmentId,
                type,
                location,
                metadata
        );

        return ResponseEntity.ok(mapper.toTrackingResponse(event));
    }

    @GetMapping("/{fulfillmentId}/history")
    @RoleRequired({"DRIVER", "DISPATCHER", "LOGISTICS_MANAGER", "CUSTOMER", "MERCHANT", "ADMIN"})
    public ResponseEntity<List<TrackingEventResponse>> getHistory(@PathVariable String fulfillmentId) {
        List<TrackingEvent> history = trackingEventService.getHistoryByFulfillment(fulfillmentId);
        return ResponseEntity.ok(mapper.toTrackingResponseList(history));
    }

    @PostMapping("/sync")
    @RoleRequired({"DRIVER"})
    public ResponseEntity<List<TrackingEventResponse>> syncOfflineEvents(
            @RequestHeader("X-Sync-ID") String syncId,
            @Valid @RequestBody List<TrackingEventRequest> events) {

        log.info("Processing offline sync batch: {} with {} events", syncId, events.size());
        List<TrackingEvent> syncedEvents = trackingEventService.syncBatch(events);
        return ResponseEntity.ok(mapper.toTrackingResponseList(syncedEvents));
    }
}