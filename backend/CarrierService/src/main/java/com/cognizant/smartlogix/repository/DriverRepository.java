package com.cognizant.smartlogix.repository;

import com.cognizant.smartlogix.model.Driver;
import com.cognizant.smartlogix.model.data.DriverStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DriverRepository extends JpaRepository<Driver, String> {

    // get all drivers by status
    // Member 3 calls this to find AVAILABLE drivers
    List<Driver> findByStatus(DriverStatus status);

    // find driver by their user account ID
    // Member 4 uses this to get driver profile from userId
    Optional<Driver> findByUserId(Long userId);

    // find driver by license number
    Optional<Driver> findByLicenseNumber(String licenseNumber);

    // check if license number already exists
    boolean existsByLicenseNumber(String licenseNumber);
}
