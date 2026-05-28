package com.cognizant.smartlogix.service.impl;

import com.cognizant.smartlogix.dto.FleetSec.request.CarrierRequest;
import com.cognizant.smartlogix.dto.FleetSec.response.CarrierResponse;
import com.cognizant.smartlogix.exception.FleetSec.CarrierNotFoundException;
import com.cognizant.smartlogix.model.Carrier;
import com.cognizant.smartlogix.model.data.CarrierStatus;
import com.cognizant.smartlogix.repository.CarrierRepository;
import com.cognizant.smartlogix.service.CarrierService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CarrierServiceImpl implements CarrierService {

    private final CarrierRepository carrierRepository;

    // ── helper: Entity → Response DTO ──────────────────────────────
    private CarrierResponse toResponse(Carrier carrier) {
        return new CarrierResponse(
                carrier.getCarrierId(),
                carrier.getName(),
                carrier.getContractTermsJson(),
                carrier.getAllowedZonesJson(),
                carrier.getMaxWeightKg(),
                carrier.getStatus(),
                carrier.getUserId()
        );
    }

    // ── helper: Request DTO → Entity ───────────────────────────────
    private Carrier toEntity(CarrierRequest request) {
        Carrier carrier = new Carrier();
        carrier.setCarrierId(request.carrierId());
        carrier.setName(request.name());
        carrier.setContractTermsJson(request.contractTermsJson());
        carrier.setAllowedZonesJson(request.allowedZonesJson());
        carrier.setMaxWeightKg(request.maxWeightKg());
        carrier.setStatus(CarrierStatus.ONBOARDING);
        carrier.setUserId(request.userId());
        return carrier;
    }

    @Override
    public List<CarrierResponse> getAllCarriers() {
        return carrierRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public CarrierResponse getCarrierById(String carrierId) {
        Carrier carrier = carrierRepository.findById(carrierId)
                .orElseThrow(() -> new CarrierNotFoundException(carrierId));
        return toResponse(carrier);
    }

    @Override
    public CarrierResponse createCarrier(CarrierRequest request) {

        // check duplicate carrierId
        if (carrierRepository.existsById(request.carrierId())) {
            throw new IllegalArgumentException(
                    "Carrier already exists with ID: " + request.carrierId());
        }

        // check duplicate name
        if (carrierRepository.existsByName(request.name())) {
            throw new IllegalArgumentException(
                    "Carrier already exists with name: " + request.name());
        }

        Carrier carrier = toEntity(request);
        return toResponse(carrierRepository.save(carrier));
    }

    @Override
    public CarrierResponse updateCarrier(String carrierId, CarrierRequest request) {
        Carrier existing = carrierRepository.findById(carrierId)
                .orElseThrow(() -> new CarrierNotFoundException(carrierId));

        existing.setName(request.name());
        existing.setContractTermsJson(request.contractTermsJson());
        existing.setAllowedZonesJson(request.allowedZonesJson());
        existing.setMaxWeightKg(request.maxWeightKg());
        if (request.userId() != null) existing.setUserId(request.userId());

        return toResponse(carrierRepository.save(existing));
    }

    @Override
    public void deleteCarrier(String carrierId) {
        if (!carrierRepository.existsById(carrierId)) {
            throw new CarrierNotFoundException(carrierId);
        }
        carrierRepository.deleteById(carrierId);
    }

    @Override
    public List<CarrierResponse> getActiveCarriers() {
        return carrierRepository.findByStatus(CarrierStatus.ACTIVE)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public List<CarrierResponse> getActiveCarriersByWeight(Double minWeightKg) {
        return carrierRepository
                .findByStatusAndMaxWeightKgGreaterThanEqual(
                        CarrierStatus.ACTIVE, minWeightKg)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public List<CarrierResponse> getCarriersByZone(String zone) {
        return carrierRepository.findByAllowedZonesJsonContaining(zone)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public CarrierResponse updateCarrierStatus(
            String carrierId, CarrierStatus status) {
        Carrier carrier = carrierRepository.findById(carrierId)
                .orElseThrow(() -> new CarrierNotFoundException(carrierId));
        carrier.setStatus(status);
        return toResponse(carrierRepository.save(carrier));
    }

    @Override
    public CarrierResponse updateContractTerms(
            String carrierId, String contractTermsJson) {
        Carrier carrier = carrierRepository.findById(carrierId)
                .orElseThrow(() -> new CarrierNotFoundException(carrierId));
        carrier.setContractTermsJson(contractTermsJson);
        return toResponse(carrierRepository.save(carrier));
    }
}