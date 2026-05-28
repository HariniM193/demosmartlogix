package com.cognizant.smartlogix.repository;

import com.cognizant.smartlogix.model.CarrierSettlement;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface CarrierSettlementRepository
        extends JpaRepository<CarrierSettlement, Long> {

    List<CarrierSettlement> findByCarrierId(String carrierId);
}