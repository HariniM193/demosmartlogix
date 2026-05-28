package com.cognizant.smartlogix.service.impl;

import com.cognizant.smartlogix.dto.Manager.FulfillmentRequest;
import com.cognizant.smartlogix.dto.Manager.FulfillmentResponse;
import com.cognizant.smartlogix.dto.Manager.IngestRequest;
import com.cognizant.smartlogix.dto.Manager.ZoneCheckResponse;
import com.cognizant.smartlogix.exception.manager.DuplicateOrderException;
import com.cognizant.smartlogix.exception.manager.InvalidOrderException;
import com.cognizant.smartlogix.exception.manager.OutOfServiceZoneException;
import com.cognizant.smartlogix.model.Fulfillment;
import com.cognizant.smartlogix.model.Merchant;
import com.cognizant.smartlogix.model.ServiceZone;
import com.cognizant.smartlogix.model.data.FulfillmentStatus;
import com.cognizant.smartlogix.repository.FulfillmentRepository;
import com.cognizant.smartlogix.repository.MerchantRepository;
import com.cognizant.smartlogix.repository.ServiceZoneRepository;
import com.cognizant.smartlogix.service.FulfillmentService;
import com.cognizant.smartlogix.service.ZoneValidationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Implementation of FulfillmentService.
 * Fulfillment IDs use a sequential short format (f-001, f-002, …) so
 * dispatchers can reference them easily when booking manifests.
 */
@Service
@Slf4j
@RequiredArgsConstructor
public class FulfillmentServiceImpl implements FulfillmentService {

    private final FulfillmentRepository  fulfillmentRepository;
    private final MerchantRepository     merchantRepository;
    private final ServiceZoneRepository  serviceZoneRepository;
    private final ZoneValidationService  zoneValidationService;

    /**
     * Creates a new fulfillment order after validating merchant and zone existence.
     * Uses SERIALIZABLE isolation so the sequential ID counter is race-condition safe.
     */
    @Override
    @Transactional(isolation = Isolation.SERIALIZABLE)
    public FulfillmentResponse createFulfillment(FulfillmentRequest request) {
        log.info("Processing fulfillment for Order ID: {}", request.orderId());

        // 1. Internal Business Validations
        validateRequest(request);

        // 2. Database Validation: Check Merchant and Service Zone existence
        validateEntities(request.merchantId(), request.serviceZoneId());

        // 3. Entity Mapping (sequential ID generated here inside the serializable tx)
        Fulfillment fulfillment = mapToEntity(request);

        // 4. Persistence
        Fulfillment saved = fulfillmentRepository.save(fulfillment);
        log.info("Fulfillment created successfully with ID: {}", saved.getFulfillmentId());

        return toResponse(saved);
    }

    // =========================================================================
    // v1 Ingestion Pipeline
    // =========================================================================

    /**
     * Full 5-step ingestion pipeline:
     *   1. Idempotency — reject duplicate orderIds
     *   2. Merchant check — must exist and be ACTIVE
     *   3. Zone matching — postal code → bounding box fallback
     *   4. SLA + weight validation against zone config
     *   5. Slot capacity check
     *   6. Persist with resolved serviceZoneId
     *
     * forceReview=true routes unresolvable zone to PENDING_REVIEW (Option B).
     */
    @Override
    @Transactional(isolation = Isolation.SERIALIZABLE)
    public FulfillmentResponse ingestOrder(IngestRequest request) {
        log.info("[Ingest] Received order '{}' via channel '{}'", request.orderId(), request.channel());

        // ── Step 1: Idempotency ───────────────────────────────────────────────
        if (request.orderId() != null && fulfillmentRepository.existsByOrderId(request.orderId())) {
            throw new DuplicateOrderException(
                "Order ID '" + request.orderId() + "' has already been ingested. " +
                "Duplicate submissions are rejected to ensure idempotency.");
        }

        // ── Step 2: Merchant validation (must be ACTIVE) ──────────────────────
        if (request.merchantId() == null || !merchantRepository.existsById(request.merchantId())) {
            throw new InvalidOrderException("Merchant ID " + request.merchantId() + " not found.");
        }
        Merchant merchant = merchantRepository.findById(request.merchantId()).orElseThrow();
        if (!"ACTIVE".equalsIgnoreCase(merchant.getStatus())) {
            throw new InvalidOrderException(
                "Merchant '" + merchant.getName() + "' (ID: " + request.merchantId() + ") is not ACTIVE. " +
                "Inactive merchants cannot submit orders.");
        }

        // ── Step 3 & 4: Zone matching + SLA + weight validation ───────────────
        FulfillmentStatus status = FulfillmentStatus.PENDING;
        String resolvedZoneId;

        try {
            ServiceZone zone = zoneValidationService.resolveZone(
                    request.deliveryPostalCode(), request.deliveryLat(), request.deliveryLon());
            zoneValidationService.validateSla(zone, request.serviceLevel(), request.packageWeightKg());

            // ── Step 5: Capacity check ────────────────────────────────────────
            zoneValidationService.validateCapacity(
                    zone.getZoneId(), zone.getCapacityPerSlot(), request.deliveryWindowStart());

            resolvedZoneId = zone.getZoneId();
            log.info("[Ingest] Order '{}' mapped to zone '{}' ({})", request.orderId(), zone.getName(), resolvedZoneId);

        } catch (OutOfServiceZoneException zoneEx) {
            if (request.forceReview()) {
                // Option B — graceful fallback: persist as PENDING_REVIEW
                log.warn("[Ingest] Order '{}' out-of-zone — flagged PENDING_REVIEW (forceReview=true)", request.orderId());
                resolvedZoneId = "SYSTEM_FALLBACK";
                status = FulfillmentStatus.PENDING_REVIEW;
            } else {
                throw zoneEx; // Option A — hard 422
            }
        }

        // ── Step 6: Persist ───────────────────────────────────────────────────
        Fulfillment f = new Fulfillment();
        f.setFulfillmentId(generateFulfillmentId());
        f.setOrderId(request.orderId());
        f.setMerchantId(request.merchantId());
        f.setServiceZoneId(resolvedZoneId);
        f.setServiceLevel(request.serviceLevel());
        f.setPackageWeightKg(request.packageWeightKg() != null ? BigDecimal.valueOf(request.packageWeightKg()) : null);
        f.setPackageVolumeM3(request.packageVolumeM3() != null ? BigDecimal.valueOf(request.packageVolumeM3()) : null);
        f.setDimensionsJson(request.dimensionsJson());
        f.setDeliveryAddress(request.deliveryAddress());
        f.setDeliveryPostalCode(request.deliveryPostalCode());
        f.setDeliveryLat(request.deliveryLat());
        f.setDeliveryLon(request.deliveryLon());
        f.setChannel(request.channel() != null ? request.channel() : "REST");
        f.setDeliveryWindowStart(request.deliveryWindowStart());
        f.setDeliveryWindowEnd(request.deliveryWindowEnd());
        f.setProductName(request.productName());
        f.setStatus(status);
        f.setCreatedAt(LocalDateTime.now());
        f.setUpdatedAt(LocalDateTime.now());

        Fulfillment saved = fulfillmentRepository.save(f);
        log.info("[Ingest] Fulfillment {} created (status={})", saved.getFulfillmentId(), saved.getStatus());
        return toResponse(saved);
    }

    /** Stateless zone-check preview — never creates a Fulfillment. */
    @Override
    public ZoneCheckResponse zoneCheck(String postalCode, Double lat, Double lon,
                                        LocalDateTime deliveryWindowStart) {
        return zoneValidationService.checkZone(postalCode, lat, lon, deliveryWindowStart);
    }

    /** Returns ACTIVE merchants only for the order-creation dropdown. */
    @Override
    public List<?> getActiveMerchants() {
        return merchantRepository.findByStatus("ACTIVE");
    }

    // =========================================================================

    private void validateRequest(FulfillmentRequest request) {
        if (request.packageWeightKg() == null || request.packageWeightKg() <= 0) {
            throw new InvalidOrderException("Package weight must be greater than zero");
        }
        if (request.serviceLevel() == null || request.serviceLevel().isBlank()) {
            throw new InvalidOrderException("Service level is mandatory");
        }
    }

    /** Direct repository checks to ensure data integrity. */
    private void validateEntities(Long merchantId, String serviceZoneId) {
        if (!merchantRepository.existsById(merchantId)) {
            throw new InvalidOrderException("Validation Failed: Merchant ID " + merchantId + " does not exist.");
        }
        if (!serviceZoneRepository.existsById(serviceZoneId)) {
            throw new InvalidOrderException("Validation Failed: Service Zone ID " + serviceZoneId + " does not exist.");
        }
    }

    private Fulfillment mapToEntity(FulfillmentRequest request) {
        Fulfillment fulfillment = new Fulfillment();
        fulfillment.setFulfillmentId(generateFulfillmentId());
        fulfillment.setOrderId(request.orderId());
        fulfillment.setMerchantId(request.merchantId());
        fulfillment.setServiceZoneId(request.serviceZoneId());
        fulfillment.setPackageWeightKg(BigDecimal.valueOf(request.packageWeightKg()));
        fulfillment.setPackageVolumeM3(
                request.packageVolumeM3() == null ? null : BigDecimal.valueOf(request.packageVolumeM3()));
        fulfillment.setDimensionsJson(request.dimensionsJson());
        fulfillment.setDeliveryAddress(request.deliveryAddress());
        fulfillment.setDeliveryLat(request.deliveryLat());
        fulfillment.setDeliveryLon(request.deliveryLon());
        fulfillment.setDeliveryWindowStart(request.deliveryWindowStart());
        fulfillment.setDeliveryWindowEnd(request.deliveryWindowEnd());
        fulfillment.setStatus(FulfillmentStatus.PENDING);
        fulfillment.setCreatedAt(LocalDateTime.now());
        fulfillment.setUpdatedAt(LocalDateTime.now());
        return fulfillment;
    }

    /**
     * Generates a short sequential ID in the format f-001, f-002, f-003 …
     * Must be called inside a SERIALIZABLE transaction to prevent duplicates.
     */
    private String generateFulfillmentId() {
        long next = fulfillmentRepository.count() + 1;
        return String.format("f-%03d", next);
    }

    @Override
    public FulfillmentResponse getFulfillmentById(String fulfillmentId) {
        Fulfillment fulfillment = fulfillmentRepository.findById(fulfillmentId)
                .orElseThrow(() -> new InvalidOrderException("Fulfillment not found with ID: " + fulfillmentId));
        return toResponse(fulfillment);
    }

    @Override
    public boolean exists(String id) {
        return fulfillmentRepository.existsById(id);
    }

    /**
     * Returns all fulfillments, optionally filtered by status string (e.g. "PENDING").
     * Used by the Dispatcher's "Browse Pending Orders" panel.
     */
    @Override
    public List<FulfillmentResponse> getAllFulfillments(String status) {
        List<Fulfillment> all = (status != null && !status.isBlank())
                ? fulfillmentRepository.findByStatus(FulfillmentStatus.valueOf(status.toUpperCase()))
                : fulfillmentRepository.findAll();
        return all.stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public FulfillmentResponse updateStatus(String id, String status) {
        Fulfillment f = fulfillmentRepository.findById(id)
                .orElseThrow(() -> new InvalidOrderException("Fulfillment not found: " + id));
        f.setStatus(FulfillmentStatus.valueOf(status.trim().toUpperCase()));
        f.setUpdatedAt(LocalDateTime.now());
        Fulfillment saved = fulfillmentRepository.save(f);
        log.info("Fulfillment {} status updated → {}", id, status);
        return toResponse(saved);
    }

    // =========================================================================
    // B2B2C workflow methods
    // =========================================================================

    /**
     * Customer places a new order — always routes to AWAITING_MERCHANT.
     * Zone matching runs in graceful mode (no 422 for out-of-zone).
     * customerId is the JWT username extracted in the controller.
     */
    @Override
    @Transactional(isolation = Isolation.SERIALIZABLE)
    public FulfillmentResponse placeCustomerOrder(IngestRequest request, String customerId) {
        log.info("[CustomerOrder] Received order '{}' from customer '{}'", request.orderId(), customerId);

        // 1. Idempotency
        if (request.orderId() != null && fulfillmentRepository.existsByOrderId(request.orderId())) {
            throw new DuplicateOrderException(
                "Order ID '" + request.orderId() + "' has already been submitted.");
        }

        // 2. Merchant must exist and be ACTIVE
        if (request.merchantId() == null || !merchantRepository.existsById(request.merchantId())) {
            throw new InvalidOrderException("Merchant ID " + request.merchantId() + " not found.");
        }
        Merchant merchant = merchantRepository.findById(request.merchantId()).orElseThrow();
        if (!"ACTIVE".equalsIgnoreCase(merchant.getStatus())) {
            throw new InvalidOrderException(
                "Merchant '" + merchant.getName() + "' is not currently active.");
        }

        // 3. Zone matching — graceful (never throw 422; merchant/manager resolves later)
        String resolvedZoneId = "UNRESOLVED";
        try {
            ServiceZone zone = zoneValidationService.resolveZone(
                    request.deliveryPostalCode(), request.deliveryLat(), request.deliveryLon());
            resolvedZoneId = zone.getZoneId();
        } catch (OutOfServiceZoneException e) {
            log.warn("[CustomerOrder] Zone not resolved for order '{}' — stored as UNRESOLVED", request.orderId());
        }

        // 4. Persist with AWAITING_MERCHANT status
        Fulfillment f = new Fulfillment();
        f.setFulfillmentId(generateFulfillmentId());
        f.setOrderId(request.orderId());
        f.setCustomerId(customerId);
        f.setMerchantId(request.merchantId());
        f.setServiceZoneId(resolvedZoneId);
        f.setServiceLevel(request.serviceLevel());
        f.setPackageWeightKg(request.packageWeightKg() != null ? BigDecimal.valueOf(request.packageWeightKg()) : null);
        f.setPackageVolumeM3(request.packageVolumeM3() != null ? BigDecimal.valueOf(request.packageVolumeM3()) : null);
        f.setDimensionsJson(request.dimensionsJson());
        f.setDeliveryAddress(request.deliveryAddress());
        f.setDeliveryPostalCode(request.deliveryPostalCode());
        f.setDeliveryLat(request.deliveryLat());
        f.setDeliveryLon(request.deliveryLon());
        f.setChannel(request.channel() != null ? request.channel() : "REST");
        f.setDeliveryWindowStart(request.deliveryWindowStart());
        f.setDeliveryWindowEnd(request.deliveryWindowEnd());
        f.setProductName(request.productName());
        f.setStatus(FulfillmentStatus.AWAITING_MERCHANT);
        f.setCreatedAt(LocalDateTime.now());
        f.setUpdatedAt(LocalDateTime.now());

        Fulfillment saved = fulfillmentRepository.save(f);
        log.info("[CustomerOrder] Created fulfillment {} → AWAITING_MERCHANT for customer '{}'",
                saved.getFulfillmentId(), customerId);
        return toResponse(saved);
    }

    /**
     * Merchant approves or rejects an order awaiting their stock confirmation.
     * AWAITING_MERCHANT → MERCHANT_APPROVED (APPROVE)
     * AWAITING_MERCHANT → REJECTED          (REJECT)
     */
    @Override
    @Transactional
    public FulfillmentResponse merchantDecision(String id, String decision, String remarks) {
        Fulfillment f = fulfillmentRepository.findById(id)
                .orElseThrow(() -> new InvalidOrderException("Fulfillment not found: " + id));

        if (f.getStatus() != FulfillmentStatus.AWAITING_MERCHANT) {
            throw new IllegalStateException(
                "Order " + id + " cannot be acted on — current status is " + f.getStatus() +
                " (must be AWAITING_MERCHANT).");
        }

        if ("APPROVE".equalsIgnoreCase(decision)) {
            f.setStatus(FulfillmentStatus.MERCHANT_APPROVED);
            log.info("[MerchantDecision] Order {} APPROVED by merchant. Remarks: {}", id, remarks);
        } else if ("REJECT".equalsIgnoreCase(decision)) {
            f.setStatus(FulfillmentStatus.REJECTED);
            log.info("[MerchantDecision] Order {} REJECTED by merchant. Remarks: {}", id, remarks);
        } else {
            throw new IllegalArgumentException(
                "Decision must be APPROVE or REJECT, received: '" + decision + "'");
        }

        f.setUpdatedAt(LocalDateTime.now());
        return toResponse(fulfillmentRepository.save(f));
    }

    /**
     * Logistics manager releases a merchant-approved order into the dispatch queue.
     * MERCHANT_APPROVED → PENDING
     *
     * Setting status back to PENDING makes the order visible in the dispatcher's
     * "Browse Pending" panel so a manifest can be created and the carrier can
     * actually deliver it. COMPLETED is only set after carrier delivery.
     */
    @Override
    @Transactional
    public FulfillmentResponse fulfillOrder(String id) {
        Fulfillment f = fulfillmentRepository.findById(id)
                .orElseThrow(() -> new InvalidOrderException("Fulfillment not found: " + id));

        if (f.getStatus() != FulfillmentStatus.MERCHANT_APPROVED) {
            throw new IllegalStateException(
                "Order " + id + " cannot be released — current status is " + f.getStatus() +
                " (must be MERCHANT_APPROVED).");
        }

        f.setStatus(FulfillmentStatus.PENDING);
        f.setUpdatedAt(LocalDateTime.now());
        log.info("[ReleaseToDispatch] Order {} released to PENDING for dispatch by logistics manager", id);
        return toResponse(fulfillmentRepository.save(f));
    }

    /**
     * Returns AWAITING_MERCHANT orders for the specific merchant linked to username.
     * Resolves username → merchantId via the Merchant table.
     * Returns an empty list (not an error) if no merchant is linked yet.
     */
    @Override
    public List<FulfillmentResponse> getMerchantQueue(String username) {
        return merchantRepository.findByUsername(username)
                .map(merchant -> fulfillmentRepository.findByMerchantId(merchant.getMerchantId())
                        .stream()
                        .filter(f -> f.getStatus() == FulfillmentStatus.AWAITING_MERCHANT)
                        .map(this::toResponse)
                        .collect(Collectors.toList()))
                .orElseGet(() -> {
                    log.warn("[MerchantQueue] No merchant record linked to username '{}'. " +
                             "Ask an admin to set the username on the merchant profile.", username);
                    return java.util.Collections.emptyList();
                });
    }

    /**
     * Returns all orders placed by the given customer.
     */
    @Override
    public List<FulfillmentResponse> getMyOrders(String customerId) {
        return fulfillmentRepository.findByCustomerId(customerId)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    /**
     * Returns all fulfillments for the merchant whose username matches the caller's JWT.
     * Optionally filtered by status. Used by GET /api/fulfillments when the caller is
     * a MERCHANT — ensures merchants only see their own orders.
     */
    @Override
    public List<FulfillmentResponse> getMerchantFulfillments(String username, String status) {
        return merchantRepository.findByUsername(username)
                .map(merchant -> {
                    List<Fulfillment> all = fulfillmentRepository.findByMerchantId(merchant.getMerchantId());
                    return all.stream()
                            .filter(f -> status == null || status.isBlank()
                                    || f.getStatus().name().equalsIgnoreCase(status))
                            .map(this::toResponse)
                            .collect(Collectors.toList());
                })
                .orElseGet(() -> {
                    log.warn("[MerchantFulfillments] No merchant record linked to username '{}'. " +
                             "Ask an admin to set the username on the merchant profile.", username);
                    return java.util.Collections.emptyList();
                });
    }

    // =========================================================================

    private FulfillmentResponse toResponse(Fulfillment f) {
        return new FulfillmentResponse(
                f.getFulfillmentId(),
                f.getOrderId(),
                f.getCustomerId(),
                f.getMerchantId(),
                f.getServiceZoneId(),
                f.getServiceLevel(),
                f.getPackageWeightKg() != null ? f.getPackageWeightKg().doubleValue() : null,
                f.getStatus() != null ? f.getStatus().name() : null,
                f.getCreatedAt(),
                f.getDeliveryAddress(),
                f.getDeliveryPostalCode(),
                f.getDeliveryLat(),
                f.getDeliveryLon(),
                f.getDeliveryWindowStart(),
                f.getDeliveryWindowEnd(),
                f.getProductName()
        );
    }
}
