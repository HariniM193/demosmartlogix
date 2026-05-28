package com.cognizant.smartlogix.exception.manager;

/**
 * Thrown when an order with the same Order ID has already been ingested.
 * Implements the idempotency contract — duplicate ingestion is rejected.
 * Mapped to HTTP 409 Conflict.
 */
public class DuplicateOrderException extends RuntimeException {
    public DuplicateOrderException(String message) {
        super(message);
    }
}
