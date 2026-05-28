package com.cognizant.smartlogix.model;

import com.cognizant.smartlogix.model.data.FulfillmentStatus;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Entity representing a fulfillment order in the SmartLogix system.
 * A fulfillment is created when an order is ingested and validated.
 * It stores package details, service level, delivery windows,
 * and current execution status.
 *
 * Module: 4.1 – Order Ingestion & Validation
 */
@Entity
@Table(name = "fulfillment", indexes = {@Index(columnList = "service_zone_id, delivery_window_start")})
public class Fulfillment {

    @Id
    @Column(name = "fulfillment_id")
    private String fulfillmentId;

    @Column(name = "order_id")
    private String orderId;

    @Column(name = "merchant_id")
    private Long merchantId;

    @Column(name = "service_zone_id")
    private String serviceZoneId;

    @Column(name = "service_level", length = 30)
    private String serviceLevel;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "service_zone_id", referencedColumnName = "zone_id", insertable = false, updatable = false)
    private ServiceZone serviceZone;


    /**
     * Package weight in kilograms.
     * Stored as DECIMAL in DB → mapped to BigDecimal.
     */
    @Column(name = "package_weight_kg")
    private BigDecimal packageWeightKg;

    /**
     * Package volume in cubic meters.
     * Stored as DECIMAL in DB → mapped to BigDecimal.
     */
    @Column(name = "package_volume_m3")
    private BigDecimal packageVolumeM3;

    /**
     * Package dimensions stored as JSON (LxWxH).
     */
    @Column(name = "dimensions_json", columnDefinition = "TEXT")
    private String dimensionsJson;

    // ── Delivery location ──────────────────────────────────────────────────────
    /** Human-readable delivery address (street, city, etc.). */
    @Column(name = "delivery_address", columnDefinition = "TEXT")
    private String deliveryAddress;

    /** Postal/PIN code used for zone matching. */
    @Column(name = "delivery_postal_code", length = 20)
    private String deliveryPostalCode;

    /** Ingestion channel: REST | CSV | MARKETPLACE. */
    @Column(name = "channel", length = 30)
    private String channel;

    /** Delivery latitude — used by the dispatcher to auto-populate stop coordinates. */
    @Column(name = "delivery_lat")
    private Double deliveryLat;

    /** Delivery longitude — used by the dispatcher to auto-populate stop coordinates. */
    @Column(name = "delivery_lon")
    private Double deliveryLon;

    @Column(name = "delivery_window_start")
    private LocalDateTime deliveryWindowStart;

    @Column(name = "delivery_window_end")
    private LocalDateTime deliveryWindowEnd;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", columnDefinition = "VARCHAR(255)")
    private FulfillmentStatus status;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    /**
     * Username of the customer who placed this order (B2B2C flow).
     * Extracted from the JWT at order-placement time.
     * Null for orders created via the merchant/manager portal (B2B flow).
     */
    @Column(name = "customer_id", length = 255)
    private String customerId;

    /** Human-readable name of the product / item being shipped. */
    @Column(name = "product_name", length = 255)
    private String productName;

    // =========================================================
    // Getters and Setters
    // =========================================================

    public String getFulfillmentId() {
        return fulfillmentId;
    }

    public void setFulfillmentId(String fulfillmentId) {
        this.fulfillmentId = fulfillmentId;
    }

    public String getOrderId() {
        return orderId;
    }

    public void setOrderId(String orderId) {
        this.orderId = orderId;
    }

    public Long getMerchantId() {
        return merchantId;
    }

    public void setMerchantId(Long merchantId) {
        this.merchantId = merchantId;
    }

    public String getServiceZoneId() {
        return serviceZoneId;
    }

    public void setServiceZoneId(String serviceZoneId) {
        this.serviceZoneId = serviceZoneId;
    }

    public String getServiceLevel() {
        return serviceLevel;
    }

    public void setServiceLevel(String serviceLevel) {
        this.serviceLevel = serviceLevel;
    }

    public BigDecimal getPackageWeightKg() {
        return packageWeightKg;
    }

    public void setPackageWeightKg(BigDecimal packageWeightKg) {
        this.packageWeightKg = packageWeightKg;
    }

    public BigDecimal getPackageVolumeM3() {
        return packageVolumeM3;
    }

    public void setPackageVolumeM3(BigDecimal packageVolumeM3) {
        this.packageVolumeM3 = packageVolumeM3;
    }

    public String getDimensionsJson() {
        return dimensionsJson;
    }

    public void setDimensionsJson(String dimensionsJson) {
        this.dimensionsJson = dimensionsJson;
    }

    public String getDeliveryAddress() {
        return deliveryAddress;
    }

    public void setDeliveryAddress(String deliveryAddress) {
        this.deliveryAddress = deliveryAddress;
    }

    public String getDeliveryPostalCode() {
        return deliveryPostalCode;
    }

    public void setDeliveryPostalCode(String deliveryPostalCode) {
        this.deliveryPostalCode = deliveryPostalCode;
    }

    public String getChannel() {
        return channel;
    }

    public void setChannel(String channel) {
        this.channel = channel;
    }

    public Double getDeliveryLat() {
        return deliveryLat;
    }

    public void setDeliveryLat(Double deliveryLat) {
        this.deliveryLat = deliveryLat;
    }

    public Double getDeliveryLon() {
        return deliveryLon;
    }

    public void setDeliveryLon(Double deliveryLon) {
        this.deliveryLon = deliveryLon;
    }

    public LocalDateTime getDeliveryWindowStart() {
        return deliveryWindowStart;
    }

    public void setDeliveryWindowStart(LocalDateTime deliveryWindowStart) {
        this.deliveryWindowStart = deliveryWindowStart;
    }

    public LocalDateTime getDeliveryWindowEnd() {
        return deliveryWindowEnd;
    }

    public void setDeliveryWindowEnd(LocalDateTime deliveryWindowEnd) {
        this.deliveryWindowEnd = deliveryWindowEnd;
    }

    public FulfillmentStatus getStatus() {
        return status;
    }

    public void setStatus(FulfillmentStatus status) {
        this.status = status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    public String getCustomerId() {
        return customerId;
    }

    public void setCustomerId(String customerId) {
        this.customerId = customerId;
    }

    public String getProductName() {
        return productName;
    }

    public void setProductName(String productName) {
        this.productName = productName;
    }
}


