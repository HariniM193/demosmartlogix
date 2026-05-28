package com.cognizant.smartlogix.model.data;

/**
 * System-wide roles for RBAC.
 * Maps to primary actors in the logistics system.
 */
public enum UserRole {
    // System Administration
    ADMIN("Administrator", "Full system access"),
    
    // Operations Management
    LOGISTICS_MANAGER("Logistics Manager", "Configure zones, SLAs, carrier contracts"),
    DISPATCHER("Dispatcher/Planner", "Create manifests, assign drivers, manage exceptions"),
    
    // Field Operations
    DRIVER("Driver/Courier", "Receive assignments, capture POD, record exceptions"),
    
    // External Partners
    CARRIER_MANAGER("Carrier Manager", "Receive manifests, update delivery events"),
    MERCHANT("Merchant/Seller", "Submit orders, view fulfillment status"),
    CUSTOMER("Customer", "Place orders, track delivery, initiate returns"),
    
    // Finance
    FINANCE_OFFICER("Finance Officer", "Reconcile invoices, calculate payouts");

    private final String displayName;
    private final String description;

    UserRole(String displayName, String description) {
        this.displayName = displayName;
        this.description = description;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getDescription() {
        return description;
    }
}
