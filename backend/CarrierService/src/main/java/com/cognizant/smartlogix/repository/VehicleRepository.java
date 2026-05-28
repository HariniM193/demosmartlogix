package com.cognizant.smartlogix.repository;

import com.cognizant.smartlogix.model.Vehicle;
import com.cognizant.smartlogix.model.data.VehicleStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface VehicleRepository extends JpaRepository<Vehicle, String> {

    // get all vehicles by status
    // Member 3 calls this to find AVAILABLE vehicles
    List<Vehicle> findByStatus(VehicleStatus status);

    // get available vehicles that can carry minimum weight
    // Member 3 calls this with minCapacityKg filter
    List<Vehicle> findByStatusAndCapacityKgGreaterThanEqual(
            VehicleStatus status, Double minCapacityKg);

    // get all vehicles of a specific type
    List<Vehicle> findByType(
            com.cognizant.smartlogix.model.data.VehicleType type);

}