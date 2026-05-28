package com.cognizant.smartlogix.service.impl;

import com.cognizant.smartlogix.client.FulfillmentClient;
import com.cognizant.smartlogix.exception.driver.ResourceNotFoundException;
import com.cognizant.smartlogix.model.DeliveryException;
import com.cognizant.smartlogix.model.data.DeliveryStatus;
import com.cognizant.smartlogix.model.data.EventType;
import com.cognizant.smartlogix.repository.DeliveryExceptionRepository;
import com.cognizant.smartlogix.repository.PodRepository;
import com.cognizant.smartlogix.service.ExceptionService;
import com.cognizant.smartlogix.service.TrackingEventService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ExceptionServiceImpl implements ExceptionService {

    private final DeliveryExceptionRepository exceptionRepository;
    private final TrackingEventService trackingEventService;
    private final PodRepository podRepository;
    private final FulfillmentClient fulfillmentClient; // Feign Client

    @Override
    @Transactional
    public DeliveryException reportException(String fulfillmentId, String driverId,
                                             String reasonCode, String details) {

        // Use the client to verify fulfillment exists in Manager Service
        if (!fulfillmentClient.existsById(fulfillmentId)) {
            throw new ResourceNotFoundException("Fulfillment ID " + fulfillmentId + " does not exist in Manager Service.");
        }

        int previousAttempts = exceptionRepository.findByFulfillmentIdOrderByRaisedAtDesc(fulfillmentId).size();
        int newRetryCount = previousAttempts + 1;

        // Auto-escalate to ESCALATED status when retry threshold (≥3) is reached
        DeliveryStatus newStatus = (newRetryCount >= 3) ? DeliveryStatus.ESCALATED : DeliveryStatus.OPEN;
        String action = (newRetryCount >= 3) ? "RETURN_TO_HUB" : "REATTEMPT_NEXT_WINDOW";

        DeliveryException ex = DeliveryException.builder()
                .fulfillmentId(fulfillmentId)
                .raisedBy(driverId)
                .reasonCode(reasonCode)
                .details(details)
                .raisedAt(LocalDateTime.now())
                .status(newStatus)
                .retryCount(newRetryCount)
                .suggestedAction(action)
                .build();

        trackingEventService.recordEvent(fulfillmentId, EventType.FAILED, null, null);
        
        return exceptionRepository.save(ex);
    }

    @Override
    public List<DeliveryException> getOpenExceptions() {
        return exceptionRepository.findByStatusOrderByRaisedAtDesc(DeliveryStatus.OPEN);
    }

    @Override
    @Transactional
    public void escalateException(Long exceptionId) {
        DeliveryException ex = exceptionRepository.findById(exceptionId)
                .orElseThrow(() -> new ResourceNotFoundException("Exception ID " + exceptionId + " not found."));

        ex.setStatus(DeliveryStatus.ESCALATED);
        exceptionRepository.save(ex);
    }

    @Override
    @Transactional
    public DeliveryException resolveException(Long exceptionId, String notes) {
        DeliveryException ex = exceptionRepository.findById(exceptionId)
                .orElseThrow(() -> new ResourceNotFoundException("Exception ID " + exceptionId + " not found."));

        ex.setStatus(DeliveryStatus.RESOLVED);
        ex.setDetails(ex.getDetails() + " | Resolution: " + notes);
        return exceptionRepository.save(ex);
    }

    @Override
    public List<String> getAvailableReasonCodes() {
        return List.of(
                "CUSTOMER_UNAVAILABLE",
                "ACCESS_CODE_REQUIRED",
                "RECIPIENT_REFUSED",
                "WEATHER_DELAY",
                "DAMAGED_IN_TRANSIT"
        );
    }

    @Override
    public List<DeliveryException> getExceptionsByStatus(String status) {
        try {
            DeliveryStatus deliveryStatus = DeliveryStatus.valueOf(status.toUpperCase());
            return exceptionRepository.findByStatusOrderByRaisedAtDesc(deliveryStatus);
        } catch (IllegalArgumentException e) {
            throw new ResourceNotFoundException("Invalid status: " + status);
        }
    }

    @Override
    public List<DeliveryException> getExceptionsByDriver(String driverId) {
        return exceptionRepository.findByRaisedByOrderByRaisedAtDesc(driverId);
    }

    @Override
    public List<DeliveryException> getExceptionsByFulfillmentId(String fulfillmentId) {
        return exceptionRepository.findByFulfillmentIdOrderByRaisedAtDesc(fulfillmentId);
    }
}