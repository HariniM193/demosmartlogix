package com.cognizant.smartlogix.model.data;

public enum CarrierStatus {
    ONBOARDING,   // contract submitted — not yet approved
    ACTIVE,       // approved — can receive orders
    SUSPENDED,    // temporarily paused
    TERMINATED    // contract ended
}
