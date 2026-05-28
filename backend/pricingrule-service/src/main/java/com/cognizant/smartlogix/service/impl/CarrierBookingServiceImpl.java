package com.cognizant.smartlogix.service.impl;

import com.cognizant.smartlogix.client.CarrierClient;
import com.cognizant.smartlogix.client.FulfillmentClient;
import com.cognizant.smartlogix.client.NotificationClient;
import com.cognizant.smartlogix.dto.pricing.CarrierBookingCreateRequest;
import com.cognizant.smartlogix.dto.pricing.response.CarrierBookingResponse;
import com.cognizant.smartlogix.model.CarrierBooking;
import com.cognizant.smartlogix.repository.CarrierBookingRepository;
import com.cognizant.smartlogix.service.CarrierBookingService;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class CarrierBookingServiceImpl implements CarrierBookingService {

    private final CarrierBookingRepository repository;
    private final CarrierClient carrierClient;
    private final FulfillmentClient fulfillmentClient;
    private final NotificationClient notificationClient;

    @Override
    @Transactional
    @CircuitBreaker(name = "pricingServiceBreaker", fallbackMethod = "validationFallback")
    public CarrierBookingResponse createBooking(CarrierBookingCreateRequest request) {

        log.info("Starting booking process for fulfillment: {}", request.fulfillmentId());

        // 1. PERFORM VALIDATION
        // We call the Feign clients. If they return 'false', it means the ID is invalid.
        if (!carrierClient.existsById(request.carrierId())) {
            throw new IllegalArgumentException("Carrier validation failed: ID " + request.carrierId() + " not found.");
        }

        if (!fulfillmentClient.existsById(request.fulfillmentId())) {
            throw new IllegalArgumentException("Fulfillment validation failed: ID " + request.fulfillmentId() + " not found.");
        }

        // 2. CREATE CONFIRMED BOOKING
        // This block is only reached if both services are UP and both IDs are VALID.
        CarrierBooking booking = new CarrierBooking();
        booking.setCarrierId(request.carrierId());
        booking.setFulfillmentId(request.fulfillmentId());
        booking.setExternalRef(request.externalRef());
        booking.setBookedAt(request.bookedAt());
        booking.setFeeAmount(request.feeAmount());
        booking.setCurrency(request.currency());
        booking.setStatus("CONFIRMED");

        CarrierBooking saved = repository.save(booking);
        try {
            notificationClient.createNotification(Map.of(
                "role", "DISPATCHER",
                "type", "CARRIER_BOOKED",
                "message", "Carrier booking created for fulfillment " + saved.getFulfillmentId() + " (Carrier: " + saved.getCarrierId() + ")",
                "relatedId", String.valueOf(saved.getCarrierBookingId())
            ));
        } catch (Exception ex) {
            log.warn("Could not post booking notification: {}", ex.getMessage());
        }
        return map(saved);
    }

    /**
     * ADVANCED FALLBACK LOGIC
     * This method distinguishes between a "Real ID missing" and a "Service is down".
     */
    public CarrierBookingResponse validationFallback(CarrierBookingCreateRequest request, Throwable t) {

        // CASE A: The ID is definitely wrong (400 Bad Request)
        // If we threw an IllegalArgumentException above, we RE-THROW it here.
        // This prevents the fallback from returning "OK" to Postman.
        if (t instanceof IllegalArgumentException) {
            log.error("Validation failed (ID not found). Notifying client: {}", t.getMessage());
            throw (IllegalArgumentException) t;
        }

        // CASE B: The Service is down (503 Service Unavailable / FeignException)
        // Only in this case do we allow the "PENDING" save.
        log.warn("Downstream service is unavailable. Saving PENDING booking for: {}", request.fulfillmentId());

        CarrierBooking booking = new CarrierBooking();
        booking.setCarrierId(request.carrierId());
        booking.setFulfillmentId(request.fulfillmentId());
        booking.setExternalRef(request.externalRef());
        booking.setBookedAt(request.bookedAt());
        booking.setFeeAmount(request.feeAmount());
        booking.setCurrency(request.currency());
        booking.setStatus("PENDING_RECONCILIATION"); // Mark for later check

        CarrierBooking saved = repository.save(booking);
        return map(saved);
    }

    @Override
    public List<CarrierBookingResponse> getCarrierBookings(String carrierId) {
        return repository.findByCarrierId(carrierId)
                .stream()
                .map(this::map)
                .collect(Collectors.toList());
    }

    @Override
    public List<CarrierBookingResponse> getBookingsByFulfillmentId(String fulfillmentId) {
        return repository.findByFulfillmentId(fulfillmentId)
                .stream()
                .map(this::map)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public CarrierBookingResponse updateBookingStatus(Long bookingId, String status) {
        CarrierBooking booking = repository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Carrier booking #" + bookingId + " not found"));
        String normalised = status.trim().toUpperCase();
        booking.setStatus(normalised);
        CarrierBooking saved = repository.save(booking);
        log.info("Carrier booking #{} status updated → {}", bookingId, normalised);

        // Sync fulfillment status when carrier marks delivery as done
        if ("DELIVERED".equals(normalised) || "COMPLETED".equals(normalised)) {
            try {
                fulfillmentClient.updateFulfillmentStatus(saved.getFulfillmentId(), "DELIVERED");
                log.info("Fulfillment {} status synced → DELIVERED (carrier booking #{})", saved.getFulfillmentId(), bookingId);
            } catch (Exception ex) {
                log.warn("Could not sync fulfillment status for {}: {}", saved.getFulfillmentId(), ex.getMessage());
            }
        }

        // Fire a notification on every status change so the audit_log is populated
        // and the merchant / logistics manager dashboard stays live.
        try {
            String msgType = "CARRIER_STATUS_UPDATE";
            String msgText = "Carrier booking #" + bookingId + " for fulfillment "
                    + saved.getFulfillmentId() + " → " + normalised;
            notificationClient.createNotification(Map.of(
                "role",      "LOGISTICS_MANAGER",
                "type",      msgType,
                "message",   msgText,
                "relatedId", String.valueOf(bookingId)
            ));
            // Duplicate to MERCHANT so their portal also reflects the live status
            notificationClient.createNotification(Map.of(
                "role",      "MERCHANT",
                "type",      msgType,
                "message",   msgText,
                "relatedId", String.valueOf(bookingId)
            ));
        } catch (Exception ex) {
            log.warn("Could not post status-update notification for booking #{}: {}", bookingId, ex.getMessage());
        }

        return map(saved);
    }

    @Override
    public List<CarrierBookingResponse> getAllBookings() {
        return repository.findAll()
                .stream()
                .map(this::map)
                .collect(Collectors.toList());
    }

    private CarrierBookingResponse map(CarrierBooking booking) {
        return new CarrierBookingResponse(
                booking.getCarrierBookingId(),
                booking.getCarrierId(),
                booking.getFulfillmentId(),
                booking.getExternalRef(),
                booking.getBookedAt(),
                booking.getStatus(),
                booking.getFeeAmount(),
                booking.getCurrency()
        );
    }
}