package com.cognizant.smartlogix.repository;

import com.cognizant.smartlogix.model.CarrierBooking;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface CarrierBookingRepository
        extends JpaRepository<CarrierBooking, Long> {

    List<CarrierBooking> findByCarrierId(String carrierId);

    /** Returns all bookings for a carrier whose bookedAt falls within [start, end]. */
    List<CarrierBooking> findByCarrierIdAndBookedAtBetween(
            String carrierId,
            LocalDateTime periodStart,
            LocalDateTime periodEnd);

    /** Returns all bookings for a specific fulfillment — used to prevent double-routing. */
    List<CarrierBooking> findByFulfillmentId(String fulfillmentId);
}