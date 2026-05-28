package com.cognizant.smartlogix.service.impl;

import com.cognizant.smartlogix.client.CarrierClient;
import com.cognizant.smartlogix.dto.pricing.CarrierSettlementCreateRequest;
import com.cognizant.smartlogix.dto.pricing.response.CarrierSettlementResponse;
import com.cognizant.smartlogix.model.CarrierBooking;
import com.cognizant.smartlogix.model.CarrierSettlement;
import com.cognizant.smartlogix.model.data.CarrierSettlementStatus;
import com.cognizant.smartlogix.repository.CarrierBookingRepository;
import com.cognizant.smartlogix.repository.CarrierSettlementRepository;
import com.cognizant.smartlogix.service.CarrierSettlementService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class CarrierSettlementServiceImpl implements CarrierSettlementService {

    /** Platform commission rate applied to gross billed amount. */
    private static final BigDecimal COMMISSION_RATE = new BigDecimal("0.05"); // 5 %

    /** Carrier service fee rate (e.g. fuel surcharge) applied to gross billed amount. */
    private static final BigDecimal CARRIER_FEE_RATE = new BigDecimal("0.10"); // 10 %

    private final CarrierSettlementRepository repository;
    private final CarrierBookingRepository bookingRepository;
    private final CarrierClient carrierClient; // For existence check

    @Override
    @Transactional
    public CarrierSettlementResponse createSettlement(CarrierSettlementCreateRequest request) {
        
        // 1. Existence Check with Fallback Support
        // If the carrier service is down, our fallback returns true.
        if (!carrierClient.existsById(request.carrierId())) {
            log.error("Settlement failed: Carrier ID {} not found.", request.carrierId());
            throw new RuntimeException("Invalid Carrier ID for settlement.");
        }

        // 2. Simple Deterministic Verification
        // NetPayable should be GrossBilled - Commissions. 
        // We verify this locally to prevent data entry errors in the request.
        BigDecimal expectedNet = request.grossBilled().subtract(request.commissions());
        if (request.netPayable().compareTo(expectedNet) != 0) {
            log.warn("Financial Discrepancy detected for Carrier {}. Expected: {}, Received: {}", 
                     request.carrierId(), expectedNet, request.netPayable());
        }

        // 3. Entity Mapping
        CarrierSettlement settlement = new CarrierSettlement();
        settlement.setCarrierId(request.carrierId());
        settlement.setPeriodStart(request.periodStart());
        settlement.setPeriodEnd(request.periodEnd());
        settlement.setGrossBilled(request.grossBilled());
        settlement.setCarrierFees(request.carrierFees());
        settlement.setCommissions(request.commissions());
        settlement.setNetPayable(request.netPayable());
        settlement.setDiscrepanciesJson(request.discrepanciesJson());
        settlement.setGeneratedAt(request.generatedAt());
        settlement.setStatus(request.status());

        log.info("Generating settlement for Carrier {} for period {} to {}", 
                 request.carrierId(), request.periodStart(), request.periodEnd());

        return map(repository.save(settlement));
    }

    @Override
    public List<CarrierSettlementResponse> getCarrierSettlements(String carrierId) {
        return repository.findByCarrierId(carrierId)
                .stream()
                .map(this::map)
                .collect(Collectors.toList());
    }

    @Override
    public List<CarrierSettlementResponse> getAllSettlements() {
        return repository.findAll()
                .stream()
                .map(this::map)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public CarrierSettlementResponse generateSettlement(String carrierId,
                                                         LocalDateTime periodStart,
                                                         LocalDateTime periodEnd) {
        if (!carrierClient.existsById(carrierId)) {
            throw new RuntimeException("Cannot generate settlement: Carrier ID " + carrierId + " not found.");
        }

        // 1. Aggregate bookings for the period
        List<CarrierBooking> bookings = bookingRepository
                .findByCarrierIdAndBookedAtBetween(carrierId, periodStart, periodEnd);

        log.info("Generating settlement for carrier {} — {} bookings in period {} → {}",
                 carrierId, bookings.size(), periodStart, periodEnd);

        // 2. Sum gross billed from booking fee amounts
        BigDecimal grossBilled = bookings.stream()
                .map(b -> b.getFeeAmount() != null ? b.getFeeAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        // 3. Deterministic deductions
        BigDecimal carrierFees  = grossBilled.multiply(CARRIER_FEE_RATE).setScale(2, RoundingMode.HALF_UP);
        BigDecimal commissions  = grossBilled.multiply(COMMISSION_RATE).setScale(2, RoundingMode.HALF_UP);
        BigDecimal netPayable   = grossBilled.subtract(carrierFees).subtract(commissions)
                                             .setScale(2, RoundingMode.HALF_UP);

        // 4. Discrepancy check — if net rounds to negative flag it
        CarrierSettlementStatus status = netPayable.compareTo(BigDecimal.ZERO) < 0
                ? CarrierSettlementStatus.DISCREPANCY
                : CarrierSettlementStatus.GENERATED;

        CarrierSettlement settlement = new CarrierSettlement();
        settlement.setCarrierId(carrierId);
        settlement.setPeriodStart(periodStart);
        settlement.setPeriodEnd(periodEnd);
        settlement.setGrossBilled(grossBilled);
        settlement.setCarrierFees(carrierFees);
        settlement.setCommissions(commissions);
        settlement.setNetPayable(netPayable);
        settlement.setDiscrepanciesJson(bookings.isEmpty()
                ? "{\"warning\":\"No bookings found for this period\"}" : "{}");
        settlement.setGeneratedAt(LocalDateTime.now());
        settlement.setStatus(status);

        log.info("Settlement generated for carrier {} — gross={} fees={} commissions={} net={} status={}",
                 carrierId, grossBilled, carrierFees, commissions, netPayable, status);

        return map(repository.save(settlement));
    }

    @Override
    @Transactional
    public CarrierSettlementResponse updateSettlementStatus(Long settlementId, String status) {
        CarrierSettlement settlement = repository.findById(settlementId)
                .orElseThrow(() -> new RuntimeException("Settlement not found: " + settlementId));
        try {
            settlement.setStatus(CarrierSettlementStatus.valueOf(status.toUpperCase()));
        } catch (IllegalArgumentException e) {
            throw new RuntimeException("Invalid settlement status: " + status);
        }
        log.info("Settlement {} status updated to {}", settlementId, status);
        return map(repository.save(settlement));
    }

    private CarrierSettlementResponse map(CarrierSettlement s) {
        return new CarrierSettlementResponse(
                s.getSettleId(),
                s.getCarrierId(),
                s.getPeriodStart(),
                s.getPeriodEnd(),
                s.getGrossBilled(),
                s.getCarrierFees(),
                s.getCommissions(),
                s.getNetPayable(),
                s.getDiscrepanciesJson(),
                s.getGeneratedAt(),
                s.getStatus()
        );
    }
}