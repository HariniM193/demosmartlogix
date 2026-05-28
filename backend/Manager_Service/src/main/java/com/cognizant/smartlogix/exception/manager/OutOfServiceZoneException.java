package com.cognizant.smartlogix.exception.manager;

/**
 * Thrown during order ingestion when the delivery address/coordinates
 * do not fall within any active ServiceZone.
 * Mapped to HTTP 422 Unprocessable Entity.
 */
public class OutOfServiceZoneException extends RuntimeException {
    public OutOfServiceZoneException(String message) {
        super(message);
    }
}
