package com.cognizant.smartlogix.controller;

import com.cognizant.smartlogix.dto.Driver.response.PodResponse;
import com.cognizant.smartlogix.dto.Driver.request.PodSubmissionRequest;
import com.cognizant.smartlogix.dto.ResponseMapper;
import com.cognizant.smartlogix.model.Pod;
import com.cognizant.smartlogix.security.RoleRequired;
import com.cognizant.smartlogix.service.PodService;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.ratelimiter.annotation.RateLimiter;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping({"/api/v1/driver/pod", "/driver-service/api/v1/driver/pod"})
@RequiredArgsConstructor
@CircuitBreaker(name = "podService", fallbackMethod = "podFallback")
@RateLimiter(name = "podService")
public class PodController {

    private static final Logger logger = LoggerFactory.getLogger(PodController.class);
    private final PodService podService;
    private final ResponseMapper mapper;

    /**
     * UNIVERSAL FALLBACK
     */
    public ResponseEntity<Object> podFallback(Throwable t) {
        logger.error("Driver Service operation failed. Reason: {}", t.getMessage());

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

    @PostMapping
    @RoleRequired({"DRIVER"})
    public ResponseEntity<PodResponse> submitPod(@Valid @RequestBody PodSubmissionRequest request) {
        boolean exists = podService.getPodByFulfillment(request.fulfillmentId()).isPresent();
        Pod pod = podService.submitPod(request);

        if (exists) {
            return ResponseEntity.ok(mapper.toPodResponse(pod));
        } else {
            return new ResponseEntity<>(mapper.toPodResponse(pod), HttpStatus.CREATED);
        }
    }

    @GetMapping("/fulfillment/{fulfillmentId}")
    @RoleRequired({"DRIVER", "DISPATCHER", "LOGISTICS_MANAGER", "ADMIN", "MERCHANT"})
    public ResponseEntity<PodResponse> getPod(@PathVariable String fulfillmentId) {
        return podService.getPodByFulfillment(fulfillmentId)
                .map(pod -> ResponseEntity.ok(mapper.toPodResponse(pod)))
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{podId}/verify")
    @RoleRequired({"LOGISTICS_MANAGER", "FINANCE_OFFICER", "ADMIN"})
    public ResponseEntity<String> verifyPod(@PathVariable Long podId) {
        boolean isValid = podService.verifyPodIntegrity(podId);
        return ResponseEntity.ok("POD Integrity Verified: " + isValid);
    }
}