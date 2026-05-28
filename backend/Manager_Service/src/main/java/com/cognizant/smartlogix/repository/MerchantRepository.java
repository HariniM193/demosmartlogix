package com.cognizant.smartlogix.repository;

import com.cognizant.smartlogix.model.Merchant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Repository interface for managing Merchant entities.
 */
@Repository
public interface MerchantRepository extends JpaRepository<Merchant, Long> {

    /**
     * Find a merchant by its name.
     */
    Optional<Merchant> findByName(String name);

    /**
     * Find a merchant by the login username of its associated auth account.
     * Used to resolve which merchant the currently authenticated user belongs to.
     */
    Optional<Merchant> findByUsername(String username);

    /**
     * Find merchants by their status.
     */
    java.util.List<Merchant> findByStatus(String status);
}
