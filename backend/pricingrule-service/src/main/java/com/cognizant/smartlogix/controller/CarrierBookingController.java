package com.cognizant.smartlogix.controller;

import com.cognizant.smartlogix.dto.pricing.CarrierBookingCreateRequest;
import com.cognizant.smartlogix.dto.pricing.response.CarrierBookingResponse;
import com.cognizant.smartlogix.security.RoleRequired;
import com.cognizant.smartlogix.service.CarrierBookingService;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.ratelimiter.annotation.RateLimiter;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping({"/api/carriers", "/pricingrule-service/api/carriers"})
@CircuitBreaker(name = "bookingService", fallbackMethod = "bookingFallback")
@RateLimiter(name = "bookingService")
public class CarrierBookingController {

    private static final Logger logger = LoggerFactory.getLogger(CarrierBookingController.class);
    private final CarrierBookingService service;

    public CarrierBookingController(CarrierBookingService service) {
        this.service = service;
    }

    /**
     * UNIVERSAL FALLBACK
     * Protects the Booking process from cascading failures and reveals 401/503 errors.
     */
    public ResponseEntity<Object> bookingFallback(Throwable t) {
        logger.error("Pricing-rule service failed. Reason: {}", t.getMessage());

        Map<String, Object> errorBody = new LinkedHashMap<>();
        errorBody.put("timestamp", LocalDateTime.now());
        errorBody.put("message", "Pricing-rule service Error: " + t.getMessage());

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

    /**
     * Create a new carrier booking.
     */
    @PostMapping("/bookings")
    @RoleRequired({"DISPATCHER", "LOGISTICS_MANAGER", "ADMIN"})
    public ResponseEntity<CarrierBookingResponse> createBooking(
            @RequestBody CarrierBookingCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createBooking(request));
    }

    /**
     * Get bookings for a specific carrier.
     */
    @GetMapping("/{carrierId}/bookings")
    @RoleRequired({"CARRIER_MANAGER", "FINANCE_OFFICER", "LOGISTICS_MANAGER", "ADMIN"})
    public ResponseEntity<List<CarrierBookingResponse>> getBookings(
            @PathVariable String carrierId) {
        return ResponseEntity.ok(service.getCarrierBookings(carrierId));
    }

    /**
     * Get all carrier bookings for a specific fulfillment.
     * Used by the Dispatcher to prevent adding carrier-outsourced fulfillments to a manifest.
     */
    /**
     * Update the delivery status of a carrier booking (IN_TRANSIT, DELIVERED, COMPLETED, CANCELLED…).
     * Called by carrier managers or dispatchers after the carrier reports a status change.
     */
    @PatchMapping("/bookings/{bookingId}/status")
    @RoleRequired({"DISPATCHER", "CARRIER_MANAGER", "LOGISTICS_MANAGER", "ADMIN"})
    public ResponseEntity<CarrierBookingResponse> updateBookingStatus(
            @PathVariable Long bookingId,
            @RequestParam String status) {
        try {
            return ResponseEntity.ok(service.updateBookingStatus(bookingId, status));
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/bookings/fulfillment/{fulfillmentId}")
    @RoleRequired({"DISPATCHER", "LOGISTICS_MANAGER", "ADMIN", "MERCHANT", "CUSTOMER"})
    public ResponseEntity<List<CarrierBookingResponse>> getBookingsByFulfillment(
            @PathVariable String fulfillmentId) {
        return ResponseEntity.ok(service.getBookingsByFulfillmentId(fulfillmentId));
    }

    /**
     * Returns all carrier bookings across all carriers.
     * Used by the Merchant track-shipment list to show correct delivery status for every FID.
     */
    @GetMapping("/bookings")
    @RoleRequired({"DISPATCHER", "LOGISTICS_MANAGER", "ADMIN", "MERCHANT", "FINANCE_OFFICER"})
    public ResponseEntity<List<CarrierBookingResponse>> getAllBookings() {
        return ResponseEntity.ok(service.getAllBookings());
    }
}