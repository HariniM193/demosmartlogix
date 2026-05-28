package com.cognizant.smartlogix.service.impl;

import com.cognizant.smartlogix.dto.FleetSec.request.VehicleRequest;
import com.cognizant.smartlogix.dto.FleetSec.response.VehicleResponse;
import com.cognizant.smartlogix.exception.FleetSec.VehicleNotFoundException;
import com.cognizant.smartlogix.model.Vehicle;
import com.cognizant.smartlogix.model.data.VehicleStatus;
import com.cognizant.smartlogix.model.data.VehicleType;
import com.cognizant.smartlogix.repository.VehicleRepository;
import com.cognizant.smartlogix.service.VehicleService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@Slf4j
@RequiredArgsConstructor
public class VehicleServiceImpl implements VehicleService {

    private final VehicleRepository vehicleRepository;

    @Override
    public VehicleResponse createVehicle(VehicleRequest request) {
        log.info("Creating new vehicle with ID: {}", request.vehicleId());
        
        if (vehicleRepository.existsById(request.vehicleId())) {
            throw new IllegalArgumentException("Vehicle already exists with ID: " + request.vehicleId());
        }

        // Fleet validation removed as requested. We assume fleetId provided is valid.
        Vehicle vehicle = toEntity(request);
        return toResponse(vehicleRepository.save(vehicle));
    }

    @Override
    public VehicleResponse updateVehicle(String vehicleId, VehicleRequest request) {
        log.info("Updating vehicle: {}", vehicleId);
        
        Vehicle existing = vehicleRepository.findById(vehicleId)
                .orElseThrow(() -> new VehicleNotFoundException(vehicleId));

        existing.setType(request.type());
        existing.setCapacityKg(request.capacityKg());
        existing.setCapacityVolumeM3(request.capacityVolumeM3());
        existing.setRegistrationNumber(request.registrationNumber());

        return toResponse(vehicleRepository.save(existing));
    }

    // ── Helper Methods ──────────────────────

    private VehicleResponse toResponse(Vehicle vehicle) {
        return new VehicleResponse(
                vehicle.getVehicleId(),
                null,
                vehicle.getType(),
                vehicle.getCapacityKg(),
                vehicle.getCapacityVolumeM3(),
                vehicle.getRegistrationNumber(),
                vehicle.getStatus()
        );
    }

    private Vehicle toEntity(VehicleRequest request) {
        Vehicle vehicle = new Vehicle();
        vehicle.setVehicleId(request.vehicleId());
        vehicle.setType(request.type());
        vehicle.setCapacityKg(request.capacityKg());
        vehicle.setCapacityVolumeM3(request.capacityVolumeM3());
        vehicle.setRegistrationNumber(request.registrationNumber());
        vehicle.setStatus(VehicleStatus.AVAILABLE);
        return vehicle;
    }

    @Override
    public List<VehicleResponse> getAllVehicles() {
        return vehicleRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Override
    public VehicleResponse getVehicleById(String vehicleId) {
        return toResponse(vehicleRepository.findById(vehicleId)
                .orElseThrow(() -> new VehicleNotFoundException(vehicleId)));
    }

    @Override
    public void deleteVehicle(String vehicleId) {
        if (!vehicleRepository.existsById(vehicleId)) throw new VehicleNotFoundException(vehicleId);
        vehicleRepository.deleteById(vehicleId);
    }

    @Override
    public List<VehicleResponse> getAvailableVehicles() {
        return vehicleRepository.findByStatus(VehicleStatus.AVAILABLE).stream()
                .map(this::toResponse).toList();
    }

    @Override
    public List<VehicleResponse> getAvailableVehiclesByCapacity(Double minCapacityKg) {
        return vehicleRepository.findByStatusAndCapacityKgGreaterThanEqual(VehicleStatus.AVAILABLE, minCapacityKg)
                .stream().map(this::toResponse).toList();
    }

    @Override
    public VehicleResponse updateVehicleStatus(String vehicleId, VehicleStatus status) {
        Vehicle vehicle = vehicleRepository.findById(vehicleId)
                .orElseThrow(() -> new VehicleNotFoundException(vehicleId));
        vehicle.setStatus(status);
        return toResponse(vehicleRepository.save(vehicle));
    }

    @Override
    public List<VehicleResponse> getVehiclesByType(VehicleType type) {
        return vehicleRepository.findByType(type).stream().map(this::toResponse).toList();
    }

    @Override
    public List<VehicleResponse> getVehiclesByFleet(Long fleetId) {
        return List.of(); // Not supported
    }
}