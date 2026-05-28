package com.cognizant.smartlogix.repository;

import com.cognizant.smartlogix.model.Fulfillment;
import com.cognizant.smartlogix.model.data.FulfillmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Repository interface for managing Fulfillment entities.
 * Provides CRUD operations and commonly used query methods
 * required during order ingestion, validation, and processing.
 */
@Repository
public interface FulfillmentRepository extends JpaRepository<Fulfillment, String> {

    /** Fetch all fulfillments by their current status. */
    List<Fulfillment> findByStatus(FulfillmentStatus status);

    /** Fetch all fulfillments for a given service zone. */
    List<Fulfillment> findByServiceZoneId(String serviceZoneId);

    /**
     * Idempotency check — returns true if an order with this orderId was already ingested.
     * Prevents duplicate submissions across all channels.
     */
    boolean existsByOrderId(String orderId);

    // ── B2B2C query methods ───────────────────────────────────────────────────

    /** All fulfillments placed by a specific customer (B2B2C "my orders" view). */
    List<Fulfillment> findByCustomerId(String customerId);

    /** All fulfillments for a given merchant — used to build merchant queue. */
    List<Fulfillment> findByMerchantId(Long merchantId);

    // ── Capacity check ────────────────────────────────────────────────────────

    /**
     * Capacity check — count active (non-terminal) fulfillments in a zone
     * within a given delivery-day slot (dayStart inclusive, dayEnd exclusive).
     * Terminal statuses (DELIVERED, FAILED, RETURNED) are excluded from capacity.
     */
    @Query("SELECT COUNT(f) FROM Fulfillment f " +
           "WHERE f.serviceZoneId = :zoneId " +
           "AND f.deliveryWindowStart >= :dayStart " +
           "AND f.deliveryWindowStart < :dayEnd " +
           "AND f.status NOT IN ('DELIVERED', 'FAILED', 'RETURNED')")
    long countActiveInZoneForSlot(
            @Param("zoneId")    String zoneId,
            @Param("dayStart")  LocalDateTime dayStart,
            @Param("dayEnd")    LocalDateTime dayEnd);
}