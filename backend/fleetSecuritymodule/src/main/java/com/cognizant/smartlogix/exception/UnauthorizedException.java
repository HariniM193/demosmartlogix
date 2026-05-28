package com.cognizant.smartlogix.exception;

/**
 * Exception for unauthorized access attempts.
 * Thrown when a user lacks required roles or permissions.
 */
public class UnauthorizedException extends RuntimeException {
    
    public UnauthorizedException(String message) {
        super(message);
    }

    public UnauthorizedException(String message, Throwable cause) {
        super(message, cause);
    }
}
