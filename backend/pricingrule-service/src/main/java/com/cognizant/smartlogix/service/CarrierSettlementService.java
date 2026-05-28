package com.cognizant.smartlogix.service;

import com.cognizant.smartlogix.dto.pricing.CarrierSettlementCreateRequest;
import com.cognizant.smartlogix.dto.pricing.response.CarrierSettlementResponse;

import java.time.LocalDateTime;
import java.util.List;

public interface CarrierSettlementService {

    CarrierSettlementResponse createSettlement(CarrierSettlementCreateRequest request);

    List<CarrierSettlementResponse> getCarrierSettlements(String carrierId);

    List<CarrierSettlementResponse> getAllSettlements();

    /**
     * Auto-aggregates carrier bookings for the given period and produces a
     * settlement record.  NetPayable = GrossBilled - CarrierFees - Commissions.
     * The result is persisted with status GENERATED and returned to the caller.
     */
    CarrierSettlementResponse generateSettlement(String carrierId,
                                                  LocalDateTime periodStart,
                                                  LocalDateTime periodEnd);

    /** Advance or change the status of an existing settlement (e.g. GENERATED → PENDING → VALIDATED → APPROVED → PAID). */
    CarrierSettlementResponse updateSettlementStatus(Long settlementId, String status);
}