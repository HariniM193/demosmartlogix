package com.cognizant.smartlogix.dto.Manager;

import java.time.LocalDateTime;

/**
 * Extended request DTO for the v1 order ingestion pipeline.
 *
 * Supports multi-channel payloads (REST JSON, CSV upload, Marketplace webhook).
 * The pipeline uses deliveryPostalCode (primary) or lat/lon (fallback) to
 * resolve a ServiceZone before persisting the Fulfillment.
 *
 * forceReview=true bypasses a zone-miss with PENDING_REVIEW status (Option B).
 */
public record IngestRequest(
        // ── Core order fields ─────────────────────────────────────────────────
        String orderId,
        Long   merchantId,
        String serviceLevel,
        Double packageWeightKg,
        Double packageVolumeM3,
        String dimensionsJson,

        // ── Delivery window ───────────────────────────────────────────────────
        LocalDateTime deliveryWindowStart,
        LocalDateTime deliveryWindowEnd,

        // ── Delivery location (used for zone matching) ────────────────────────
        String deliveryAddress,
        String deliveryPostalCode,   // primary zone-matching key
        Double deliveryLat,
        Double deliveryLon,

        // ── Ingestion metadata ────────────────────────────────────────────────
        /** Source channel: REST | CSV | MARKETPLACE */
        String  channel,
        /**
         * When true, orders that miss zone matching are saved as PENDING_REVIEW
         * instead of returning a 422 (Option B graceful fallback).
         */
        boolean forceReview,

        /** Human-readable name of the product being shipped (optional). */
        String productName
) {}
