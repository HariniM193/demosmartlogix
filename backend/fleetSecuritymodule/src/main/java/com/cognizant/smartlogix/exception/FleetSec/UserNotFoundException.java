package com.cognizant.smartlogix.exception.FleetSec;

public class UserNotFoundException extends RuntimeException {

    public UserNotFoundException(String message) {
        super(message);
    }
}