package com.cognizant.smartlogix.repository;

import com.cognizant.smartlogix.model.Depot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Repository interface for managing Depot entities.
 * Provides CRUD operations for depot management.
 */
@Repository
public interface DepotRepository extends JpaRepository<Depot, Long> {

    /**
     * Find a depot by its name.
     */
    Optional<Depot> findByName(String name);

    /**
     * Find depots by their status.
     */
    java.util.List<Depot> findByStatus(String status);
}
