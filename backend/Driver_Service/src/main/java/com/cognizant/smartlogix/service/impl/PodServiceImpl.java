package com.cognizant.smartlogix.service.impl;

import com.cognizant.smartlogix.client.FulfillmentClient;
import com.cognizant.smartlogix.dto.Driver.request.PodSubmissionRequest;
import com.cognizant.smartlogix.exception.driver.IntegrityCheckException;
import com.cognizant.smartlogix.exception.driver.InvalidStateTransitionException;
import com.cognizant.smartlogix.exception.driver.ResourceNotFoundException;
import com.cognizant.smartlogix.model.Pod;
import com.cognizant.smartlogix.model.TrackingEvent;
import com.cognizant.smartlogix.model.data.EventType;
import com.cognizant.smartlogix.model.data.PodStatus;
import com.cognizant.smartlogix.repository.PodRepository;
import com.cognizant.smartlogix.service.PodService;
import com.cognizant.smartlogix.service.TrackingEventService;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.ratelimiter.annotation.RateLimiter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class PodServiceImpl implements PodService {

    private final PodRepository podRepository;
    private final TrackingEventService trackingEventService;
    private final FulfillmentClient fulfillmentClient; // Interface check for Service 1         // Interface check for Service 2

    @Override
    @Transactional
    public Pod submitPod(PodSubmissionRequest request) {

        // 1. Cross-Service Validation
        // Note: In production, consider calling these directly or via a Validation Component
        // to ensure CircuitBreaker AOP proxying works correctly.
        // validateDriver(request.driverId());
        validateFulfillment(request.fulfillmentId());

        // 2. Local State Validation
        if (podRepository.existsByFulfillmentId(request.fulfillmentId())) {
            throw new InvalidStateTransitionException("POD already exists for Fulfillment: " + request.fulfillmentId());
        }

        TrackingEvent latest = trackingEventService.getLatestStatus(request.fulfillmentId());
        if (latest != null && latest.getEventType() == EventType.DELIVERED) {
            throw new InvalidStateTransitionException("Fulfillment is already marked as DELIVERED.");
        }

        // 3. Build POD with Integrity Hash
        Pod pod = Pod.builder()
                .status(PodStatus.SUBMITTED)
                .fulfillmentId(request.fulfillmentId())
                .deliveredAt(LocalDateTime.now())
                .deliveredBy(request.driverId())
                .photoUrisJson(request.photoUris())
                .signatureUri(request.signatureUri())
                .quantityDelivered(request.quantityDelivered() != null ? request.quantityDelivered() : 1)
                .notes(request.notes())
                .checksumSha256(calculateSHA256(request.signatureUri()))
                .build();

        // 4. Update local Tracking history
        trackingEventService.recordEvent(
                request.fulfillmentId(),
                EventType.DELIVERED,
                request.location(),
                request.metadata()
        );

        log.info("POD successfully recorded for fulfillment: {}", request.fulfillmentId());
        return podRepository.save(pod);
    }

    // --- Resilience Methods ---


    @CircuitBreaker(name = "fulfillment-service", fallbackMethod = "validateFulfillmentFallback")
    @RateLimiter(name = "default")
    public void validateFulfillment(String fulfillmentId) {
        if (!fulfillmentClient.existsById(fulfillmentId)) {
            throw new ResourceNotFoundException("Fulfillment ID " + fulfillmentId + " not found in Manager Service.");
        }
    }

    // Fallbacks

    public void validateFulfillmentFallback(String fulfillmentId, Exception e) {
        log.warn("Manager Service unreachable. Bypassing fulfillment validation for: {}", fulfillmentId);
    }

    // --- Integrity Logic ---

    @Override
    public boolean verifyPodIntegrity(Long podId) {
        Pod pod = podRepository.findById(podId)
                .orElseThrow(() -> new ResourceNotFoundException("Pod ID " + podId + " not found"));

        String currentHash = calculateSHA256(pod.getSignatureUri());
        if (!currentHash.equals(pod.getChecksumSha256())) {
            throw new IntegrityCheckException("Data tampering detected for Pod ID: " + podId);
        }
        return true;
    }

    private String calculateSHA256(String data) {
        if (data == null) return "N/A";
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder hexString = new StringBuilder();
            for (byte b : hash) {
                String hex = Integer.toHexString(0xff & b);
                if (hex.length() == 1) hexString.append('0');
                hexString.append(hex);
            }
            return hexString.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new RuntimeException("SHA-256 algorithm not found", e);
        }
    }

    @Override
    public Optional<Pod> getPodByFulfillment(String fulfillmentId) {
        return podRepository.findByFulfillmentId(fulfillmentId);
    }
}