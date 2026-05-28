package com.cognizant.smartlogix.service;

import com.cognizant.smartlogix.dto.pricing.CarrierBookingCreateRequest;
import com.cognizant.smartlogix.dto.pricing.response.CarrierBookingResponse;

import java.util.List;

public interface CarrierBookingService {

    CarrierBookingResponse createBooking(CarrierBookingCreateRequest request);

    List<CarrierBookingResponse> getCarrierBookings(String carrierId);

    /** Returns all bookings for a fulfillment — empty list means no carrier booking exists. */
    List<CarrierBookingResponse> getBookingsByFulfillmentId(String fulfillmentId);

    /** Returns every carrier booking across all carriers — used by track-shipment list to merge statuses. */
    List<CarrierBookingResponse> getAllBookings();

    /**
     * Update the delivery status of a carrier booking.
     * Valid values: CONFIRMED, IN_TRANSIT, DELIVERED, COMPLETED, CANCELLED.
     */
    CarrierBookingResponse updateBookingStatus(Long bookingId, String status);
}