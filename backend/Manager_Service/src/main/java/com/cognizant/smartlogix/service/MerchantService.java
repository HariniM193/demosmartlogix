package com.cognizant.smartlogix.service;

import com.cognizant.smartlogix.dto.Manager.MerchantRequest;
import com.cognizant.smartlogix.dto.Manager.MerchantResponse;

import java.util.List;

/**
 * Service interface for managing merchants.
 */
public interface MerchantService {

    /**
     * Create a new merchant.
     */
    MerchantResponse createMerchant(MerchantRequest request);

    /**
     * Get merchant by ID.
     */
    MerchantResponse getMerchantById(Long merchantId);

    /**
     * Get all merchants.
     */
    List<MerchantResponse> getAllMerchants();

    /**
     * Update merchant by ID.
     */
    MerchantResponse updateMerchant(Long merchantId, MerchantRequest request);

    /**
     * Delete merchant by ID.
     */
    void deleteMerchant(Long merchantId);

    /**
     * Check if merchant exists by ID.
     */
    boolean existsById(Long merchantId);
}
