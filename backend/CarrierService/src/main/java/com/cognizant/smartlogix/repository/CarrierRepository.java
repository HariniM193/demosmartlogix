package com.cognizant.smartlogix.repository;

import com.cognizant.smartlogix.model.Carrier;
import com.cognizant.smartlogix.model.data.CarrierStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CarrierRepository extends JpaRepository<Carrier, String> {

    // get all carriers by status
    // Member 3 calls this to find ACTIVE carriers
    List<Carrier> findByStatus(CarrierStatus status);

    // get active carriers that can handle minimum weight
    // Member 3 calls this with weight filter
    List<Carrier> findByStatusAndMaxWeightKgGreaterThanEqual(
            CarrierStatus status, Double minWeightKg);

    // check if carrier name already exists
    boolean existsByName(String name);

    // find carriers by allowed zone
    // useful for routing decisions
    List<Carrier> findByAllowedZonesJsonContaining(String zone);
}
