package com.cognizant.smartlogix.service.impl;

import com.cognizant.smartlogix.client.FulfillmentClient;
import com.cognizant.smartlogix.dto.Driver.request.LocationDetails;
import com.cognizant.smartlogix.dto.Driver.request.TrackingEventRequest;
import com.cognizant.smartlogix.dto.Driver.request.TrackingMetadata;
import com.cognizant.smartlogix.exception.driver.InvalidStateTransitionException;
import com.cognizant.smartlogix.exception.driver.ResourceNotFoundException;
import io.micrometer.observation.annotation.Observed;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import com.cognizant.smartlogix.model.TrackingEvent;
import com.cognizant.smartlogix.model.data.EventType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.cognizant.smartlogix.repository.TrackingEventRepository;
import com.cognizant.smartlogix.service.TrackingEventService;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class TrackingEventServiceImpl implements TrackingEventService {

    private final TrackingEventRepository trackingEventRepository;
    private final FulfillmentClient fulfillmentClient; // Simple Feign Client

    @Override
    @Transactional
    public TrackingEvent recordEvent(String fulfillmentId, EventType newType,
                                     LocationDetails location, TrackingMetadata metadata) {

        // Simple Check: Verify existence in Manager Service (Service 1)
        if (!fulfillmentClient.existsById(fulfillmentId)) {
            throw new ResourceNotFoundException("Fulfillment ID " + fulfillmentId + " not found in Manager Service.");
        }

        // State Check: Prevent updates to delivered orders
        trackingEventRepository.findFirstByFulfillmentIdOrderByEventTimestampDesc(fulfillmentId)
                .ifPresent(lastEvent -> {
                    if (lastEvent.getEventType() == EventType.DELIVERED) {
                        throw new InvalidStateTransitionException("Cannot update: Fulfillment is already DELIVERED.");
                    }
                });

        TrackingEvent event = TrackingEvent.builder()
                .fulfillmentId(fulfillmentId)
                .eventType(newType)
                .locationJson(location)
                .detailsJson(metadata)
                .eventTimestamp(LocalDateTime.now())
                .build();

        TrackingEvent saved = trackingEventRepository.save(event);

        // Propagate terminal event status back to Manager Service so that
        // fulfillment records stay in sync (prevents DELIVERED orders from
        // appearing as PENDING in manifest/dispatcher views).
        if (newType == EventType.DELIVERED || newType == EventType.RETURNED || newType == EventType.FAILED) {
            try {
                fulfillmentClient.updateFulfillmentStatus(fulfillmentId, newType.name());
                log.info("Propagated status '{}' to Manager Service for fulfillment {}.", newType, fulfillmentId);
            } catch (Exception e) {
                log.warn("Could not propagate status '{}' to Manager Service for fulfillment {}: {}",
                        newType, fulfillmentId, e.getMessage());
            }
        }

        return saved;
    }

    @Override
    public List<TrackingEvent> getHistoryByFulfillment(String fulfillmentId) {
        // Just return the list (even if it's empty).
        // Let the caller decide if an empty list is a problem.
        return trackingEventRepository.findByFulfillmentIdOrderByEventTimestampDesc(fulfillmentId);
    }

    @Override
    public TrackingEvent getLatestStatus(String fulfillmentId) {
        return trackingEventRepository.findFirstByFulfillmentIdOrderByEventTimestampDesc(fulfillmentId)
                .orElse(null); // Return null instead of throwing an exception
    }

    @Override
    @Transactional
    @Observed(name = "event.sync")
    public List<TrackingEvent> syncBatch(List<TrackingEventRequest> requests) {
        return requests.stream()
                .map(req -> trackingEventRepository.findByFulfillmentIdAndEventTimestamp(
                                req.fulfillmentId(), req.timestamp())
                        .orElseGet(() -> recordEvent(
                                req.fulfillmentId(),
                                req.type(),
                                req.location(),
                                req.metadata())))
                .collect(Collectors.toList());
    }
}