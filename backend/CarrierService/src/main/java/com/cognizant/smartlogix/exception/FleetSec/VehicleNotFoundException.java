package com.cognizant.smartlogix.exception.FleetSec;

public class VehicleNotFoundException extends RuntimeException {

    public VehicleNotFoundException(String vehicleId) {
        super("Vehicle not found with ID: " + vehicleId);
    }
}