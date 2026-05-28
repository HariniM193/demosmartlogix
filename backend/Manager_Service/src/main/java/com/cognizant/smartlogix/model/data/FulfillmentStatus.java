package com.cognizant.smartlogix.model.data;

/**
 * Represents the lifecycle status of a fulfillment order.
 * This enum is used to track the progress of an order from
 * creation to completion or failure.
 *
 */
public enum FulfillmentStatus {

    PENDING,
    /** Order ingested but awaiting manual zone/address review (Option B fallback). */
    PENDING_REVIEW,
    ASSIGNED,
    EN_ROUTE,
    DELIVERED,
    COMPLETED,
    FAILED,
    RETURNED,

    /** Customer placed an order; waiting for merchant to confirm stock availability. */
    AWAITING_MERCHANT,

    /** Merchant confirmed stock is available; logistics manager can now fulfil. */
    MERCHANT_APPROVED,

    /** Merchant or system rejected the order (out-of-stock / unserviceable). */
    REJECTED
}