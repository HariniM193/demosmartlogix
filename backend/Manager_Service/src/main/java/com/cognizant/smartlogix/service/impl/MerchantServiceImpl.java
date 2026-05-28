package com.cognizant.smartlogix.service.impl;

import com.cognizant.smartlogix.dto.Manager.MerchantRequest;
import com.cognizant.smartlogix.dto.Manager.MerchantResponse;
import com.cognizant.smartlogix.model.Merchant;
import com.cognizant.smartlogix.repository.MerchantRepository;
import com.cognizant.smartlogix.service.MerchantService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * Implementation of MerchantService.
 * Standardized with Slf4j logging and RequiredArgsConstructor.
 */
@Service
@Slf4j
@RequiredArgsConstructor
public class MerchantServiceImpl implements MerchantService {

    private final MerchantRepository merchantRepository;

    @Override
    public MerchantResponse createMerchant(MerchantRequest request) {
        log.info("Creating new merchant: {}", request.name());
        
        Merchant merchant = new Merchant();
        merchant.setUsername(request.username());
        merchant.setName(request.name());
        merchant.setContactInfoJson(request.contactInfoJson());
        merchant.setBillingTermsJson(request.billingTermsJson());
        merchant.setStatus(request.status() != null ? request.status() : "ACTIVE");

        Merchant saved = merchantRepository.save(merchant);
        log.info("Merchant created successfully with ID: {}", saved.getMerchantId());
        
        return toResponse(saved);
    }

    @Override
    public MerchantResponse getMerchantById(Long merchantId) {
        log.debug("Fetching merchant with ID: {}", merchantId);
        
        Merchant merchant = merchantRepository.findById(merchantId)
                .orElseThrow(() -> {
                    log.warn("Merchant not found with ID: {}", merchantId);
                    return new RuntimeException("Merchant not found with ID: " + merchantId);
                });
        
        return toResponse(merchant);
    }

    @Override
    public List<MerchantResponse> getAllMerchants() {
        log.debug("Fetching all merchants");
        return merchantRepository.findAll().stream()
                .map(this::toResponse)
                .toList(); // Simplified Java 16+ stream
    }

    @Override
    public MerchantResponse updateMerchant(Long merchantId, MerchantRequest request) {
        log.info("Updating merchant with ID: {}", merchantId);
        
        Merchant merchant = merchantRepository.findById(merchantId)
                .orElseThrow(() -> new RuntimeException("Merchant not found with ID: " + merchantId));

        if (request.username() != null)          merchant.setUsername(request.username());
        if (request.name() != null)              merchant.setName(request.name());
        if (request.contactInfoJson() != null)   merchant.setContactInfoJson(request.contactInfoJson());
        if (request.billingTermsJson() != null)  merchant.setBillingTermsJson(request.billingTermsJson());
        if (request.status() != null)            merchant.setStatus(request.status());

        return toResponse(merchantRepository.save(merchant));
    }

    @Override
    public void deleteMerchant(Long merchantId) {
        log.info("Deleting merchant with ID: {}", merchantId);
        if (!merchantRepository.existsById(merchantId)) {
            throw new RuntimeException("Merchant not found with ID: " + merchantId);
        }
        merchantRepository.deleteById(merchantId);
    }

    @Override
    public boolean existsById(Long merchantId) {
        log.debug("Feign check: Does merchant {} exist?", merchantId);
        return merchantRepository.existsById(merchantId);
    }

    private MerchantResponse toResponse(Merchant merchant) {
        return new MerchantResponse(
                merchant.getMerchantId(),
                merchant.getUsername(),
                merchant.getName(),
                merchant.getContactInfoJson(),
                merchant.getBillingTermsJson(),
                merchant.getStatus()
        );
    }
}