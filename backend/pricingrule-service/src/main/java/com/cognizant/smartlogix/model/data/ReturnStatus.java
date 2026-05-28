package com.cognizant.smartlogix.model.data;

public enum ReturnStatus {
    REQUESTED,
    PICKUP_SCHEDULED,
    PICKED_UP,
    RECEIVED,
    /** Inspection completed — awaiting disposition decision. */
    INSPECTED,
    /** Item cleared and returned to inventory. */
    RESTOCKED,
    /** Refund issued to customer. */
    REFUNDED,
    /** Item disposed / written off. */
    SCRAPPED,
    COMPLETED,
    CANCELLED
}