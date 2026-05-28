package com.cognizant.smartlogix.repository;

import com.cognizant.smartlogix.model.Manifest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface ManifestRepository extends JpaRepository<Manifest, Long> {

    List<Manifest> findByStatus(String status);

    List<Manifest> findByDate(LocalDate date);

    List<Manifest> findByVehicleId(String vehicleId);

    List<Manifest> findByDriverId(String driverId);

    /**
     * Returns the number of COMPLETED manifests whose stopsJson contains the given fulfillmentId.
     * Used to block re-assigning a fulfillment that has already been delivered.
     */
    @Query("SELECT COUNT(m) FROM Manifest m WHERE m.stopsJson LIKE CONCAT('%', :fulfillmentId, '%') AND m.status = 'COMPLETED'")
    long countFulfillmentInCompletedManifests(@Param("fulfillmentId") String fulfillmentId);

    /**
     * Returns the number of active (non-terminal) manifests whose stopsJson contains the given fulfillmentId.
     * Used to block double-booking a fulfillment that is already queued in another manifest.
     */
    @Query("SELECT COUNT(m) FROM Manifest m WHERE m.stopsJson LIKE CONCAT('%', :fulfillmentId, '%') AND m.status NOT IN ('COMPLETED', 'CANCELLED')")
    long countFulfillmentInActiveManifests(@Param("fulfillmentId") String fulfillmentId);
}