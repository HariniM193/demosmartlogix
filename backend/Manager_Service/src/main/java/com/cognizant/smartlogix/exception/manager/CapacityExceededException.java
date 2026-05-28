package com.cognizant.smartlogix.exception.manager;

/**
 * Thrown when a ServiceZone has reached its maximum slot capacity
 * for the requested delivery window.
 * Mapped to HTTP 422 Unprocessable Entity.
 */
public class CapacityExceededException extends RuntimeException {
    public CapacityExceededException(String message) {
        super(message);
    }
}
