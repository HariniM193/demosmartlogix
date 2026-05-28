package com.cognizant.smartlogix.service.impl;

import com.cognizant.smartlogix.client.FulfillmentClient;
import com.cognizant.smartlogix.dto.pricing.ReturnCreateRequest;
import com.cognizant.smartlogix.dto.pricing.response.ReturnResponse;
import com.cognizant.smartlogix.model.Return;
import com.cognizant.smartlogix.model.data.ReturnStatus;
import com.cognizant.smartlogix.repository.ReturnRepository;
import com.cognizant.smartlogix.service.ReturnService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ReturnServiceImpl implements ReturnService {

    private final ReturnRepository returnRepository;
    private final FulfillmentClient fulfillmentClient; // Simple existence check

    /**
     * Statuses that allow a return to be created.
     * Includes FAILED / RETURNED so that hub-returns triggered by dispatcher
     * escalation (3+ failed delivery attempts) are accepted alongside normal
     * customer-initiated returns on DELIVERED fulfillments.
     */
    private static final Set<String> DELIVERABLE_STATUSES =
            Set.of("DELIVERED", "COMPLETED", "OUT_FOR_DELIVERY", "FAILED", "RETURNED");

    /** Disposition statuses allowed on the inspect endpoint. */
    private static final Set<ReturnStatus> INSPECTION_OUTCOMES =
            Set.of(ReturnStatus.INSPECTED, ReturnStatus.RESTOCKED,
                   ReturnStatus.REFUNDED, ReturnStatus.SCRAPPED);

    @Override
    @Transactional
    public ReturnResponse createReturn(ReturnCreateRequest request) {

        // 1. Existence check
        if (!fulfillmentClient.existsById(request.fulfillmentId())) {
            throw new RuntimeException("Cannot initiate return: Original Fulfillment "
                                       + request.fulfillmentId() + " not found.");
        }

        // 2. Status validation — only DELIVERED fulfillments may be returned.
        //    When the manager-service is unreachable the fallback returns null;
        //    in that case we allow the request but log a warning.
        String fulfillmentStatus = fulfillmentClient.getFulfillmentStatus(request.fulfillmentId());
        if (fulfillmentStatus != null && !DELIVERABLE_STATUSES.contains(fulfillmentStatus.toUpperCase())) {
            throw new IllegalStateException(
                "Return denied: Fulfillment " + request.fulfillmentId()
                + " is in status '" + fulfillmentStatus
                + "'. Only DELIVERED fulfillments may be returned.");
        }
        if (fulfillmentStatus == null) {
            log.warn("Could not verify status for fulfillment {} (manager-service unavailable). Allowing return with warning.",
                     request.fulfillmentId());
        }

        // 3. Duplicate active-return guard
        List<Return> existing = returnRepository.findByFulfillmentId(request.fulfillmentId());
        boolean hasActive = existing.stream().anyMatch(r -> !Set.of(
                ReturnStatus.COMPLETED, ReturnStatus.CANCELLED, ReturnStatus.SCRAPPED
        ).contains(r.getStatus()));
        if (hasActive) {
            throw new IllegalStateException(
                "An active return already exists for fulfillment " + request.fulfillmentId());
        }

        Return entity = new Return();
        entity.setFulfillmentId(request.fulfillmentId());
        entity.setPickupWindowStart(request.pickupWindowStart());
        entity.setPickupWindowEnd(request.pickupWindowEnd());
        entity.setStatus(ReturnStatus.REQUESTED);
        entity.setInspectionResultJson("{}");
        entity.setCreatedAt(LocalDateTime.now());
        entity.setReturnLabelUri("https://cdn.smartlogix.com/labels/RET-" + System.currentTimeMillis());
        entity.setCustomerNote(request.customerNote());

        return map(returnRepository.save(entity));
    }

    @Override
    @Transactional
    public ReturnResponse inspectReturn(Long returnId, String resultJson, String newStatus) {
        Return entity = returnRepository.findById(returnId)
                .orElseThrow(() -> new RuntimeException("Return #" + returnId + " not found"));

        ReturnStatus disposition;
        try {
            disposition = ReturnStatus.valueOf(newStatus.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException(
                "Invalid disposition status '" + newStatus
                + "'. Allowed: INSPECTED, RESTOCKED, REFUNDED, SCRAPPED");
        }

        if (!INSPECTION_OUTCOMES.contains(disposition)) {
            throw new IllegalStateException(
                "Status '" + newStatus + "' is not a valid inspection outcome. "
                + "Allowed: INSPECTED, RESTOCKED, REFUNDED, SCRAPPED");
        }

        entity.setInspectionResultJson(resultJson != null ? resultJson : "{}");
        entity.setStatus(disposition);
        entity.setReceivedAt(LocalDateTime.now());

        log.info("Return #{} inspected — disposition: {}", returnId, disposition);
        return map(returnRepository.save(entity));
    }

    @Override
    public ReturnResponse getReturnById(Long returnId) {
        return returnRepository.findById(returnId)
                .map(this::map)
                .orElseThrow(() -> new RuntimeException("Return not found"));
    }

    @Override
    public List<ReturnResponse> getReturnsByFulfillmentId(String fulfillmentId) {
        return returnRepository.findByFulfillmentId(fulfillmentId)
                .stream()
                .map(this::map)
                .collect(Collectors.toList());
    }

    @Override
    public List<ReturnResponse> getAllReturns() {
        return returnRepository.findAll()
                .stream()
                .map(this::map)
                .collect(Collectors.toList());
    }

    private ReturnResponse map(Return entity) {
        return new ReturnResponse(
                entity.getReturnId(),
                entity.getFulfillmentId(),
                entity.getReturnLabelUri(),
                entity.getPickupWindowStart(),
                entity.getPickupWindowEnd(),
                entity.getStatus(),
                entity.getReceivedAt(),
                entity.getInspectionResultJson(),
                entity.getCustomerNote()
        );
    }
}