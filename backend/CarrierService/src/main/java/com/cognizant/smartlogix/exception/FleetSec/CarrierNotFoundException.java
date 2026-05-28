package com.cognizant.smartlogix.exception.FleetSec;

public class CarrierNotFoundException extends RuntimeException {

    public CarrierNotFoundException(String carrierId) {
        super("Carrier not found with ID: " + carrierId);
    }
}
