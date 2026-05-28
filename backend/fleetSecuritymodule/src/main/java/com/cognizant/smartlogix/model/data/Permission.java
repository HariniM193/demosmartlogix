package com.cognizant.smartlogix.model.data;

/**
 * Fine-grained permissions for RBAC.
 * Used in conjunction with roles for detailed access control.
 */
public enum Permission {
    // Manifest Management
    MANIFEST_CREATE("Create manifests"),
    MANIFEST_READ("View manifests"),
    MANIFEST_UPDATE("Update manifests"),
    MANIFEST_DELETE("Delete manifests"),
    MANIFEST_DISPATCH("Dispatch manifests"),
    MANIFEST_EXPORT("Export manifest PDFs"),
    
    // Fulfillment Management
    FULFILLMENT_CREATE("Create fulfillments"),
    FULFILLMENT_READ("View fulfillments"),
    FULFILLMENT_UPDATE("Update fulfillments"),
    FULFILLMENT_CANCEL("Cancel fulfillments"),
    
    // Service Zone Management
    ZONE_CREATE("Create service zones"),
    ZONE_READ("View service zones"),
    ZONE_UPDATE("Update service zones"),
    ZONE_DELETE("Delete service zones"),
    
    // Depot Management
    DEPOT_CREATE("Create depots"),
    DEPOT_READ("View depots"),
    DEPOT_UPDATE("Update depots"),
    DEPOT_DELETE("Delete depots"),
    
    // Driver Management
    DRIVER_CREATE("Create drivers"),
    DRIVER_READ("View drivers"),
    DRIVER_UPDATE("Update drivers"),
    DRIVER_DELETE("Delete drivers"),
    DRIVER_ASSIGN("Assign drivers to manifests"),
    
    // Vehicle Management
    VEHICLE_CREATE("Create vehicles"),
    VEHICLE_READ("View vehicles"),
    VEHICLE_UPDATE("Update vehicles"),
    VEHICLE_DELETE("Delete vehicles"),
    
    // POD & Delivery
    POD_SUBMIT("Submit proof of delivery"),
    POD_READ("View POD"),
    DELIVERY_TRACK("Track delivery status"),
    
    // Exception Handling
    EXCEPTION_CREATE("Create delivery exceptions"),
    EXCEPTION_READ("View exceptions"),
    EXCEPTION_UPDATE("Update exceptions"),
    
    // Carrier Management
    CARRIER_CREATE("Create carriers"),
    CARRIER_READ("View carriers"),
    CARRIER_UPDATE("Update carriers"),
    CARRIER_BOOKING("Create carrier bookings"),
    
    // Settlement & Finance
    SETTLEMENT_CREATE("Create settlements"),
    SETTLEMENT_READ("View settlements"),
    SETTLEMENT_APPROVE("Approve settlements"),
    SETTLEMENT_RECONCILE("Reconcile invoices"),
    
    // Reporting
    REPORT_CREATE("Create reports"),
    REPORT_READ("View reports"),
    REPORT_EXPORT("Export reports"),
    
    // User Management
    USER_CREATE("Create users"),
    USER_READ("View users"),
    USER_UPDATE("Update users"),
    USER_DELETE("Delete users"),
    USER_ASSIGN_ROLE("Assign user roles"),
    
    // Configuration
    CONFIG_READ("View system configuration"),
    CONFIG_UPDATE("Update system configuration");

    private final String description;

    Permission(String description) {
        this.description = description;
    }

    public String getDescription() {
        return description;
    }
}
