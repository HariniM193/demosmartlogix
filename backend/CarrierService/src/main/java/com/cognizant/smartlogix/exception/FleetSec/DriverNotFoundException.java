package com.cognizant.smartlogix.exception.FleetSec;

public class DriverNotFoundException extends RuntimeException {

    public DriverNotFoundException(String driverId) {
        super("Driver not found with ID: " + driverId);
    }
}