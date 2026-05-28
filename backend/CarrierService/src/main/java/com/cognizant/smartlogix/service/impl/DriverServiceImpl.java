package com.cognizant.smartlogix.service.impl;

import com.cognizant.smartlogix.client.UserClient; // Import the new client
import com.cognizant.smartlogix.dto.FleetSec.request.DriverRequest;
import com.cognizant.smartlogix.dto.FleetSec.response.DriverResponse;
import com.cognizant.smartlogix.exception.FleetSec.DriverNotFoundException;
import com.cognizant.smartlogix.model.Driver;
import com.cognizant.smartlogix.model.data.DriverStatus;
import com.cognizant.smartlogix.repository.DriverRepository;
import com.cognizant.smartlogix.service.DriverService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class DriverServiceImpl implements DriverService {

    private final DriverRepository driverRepository;
    private final UserClient userClient; // Inject Feign Client

    // ✅ Helper: Validate User Existence via Auth-Service
    private void validateUser(Long userId) {
        if (userId == null) {
            throw new IllegalArgumentException("User ID must not be null");
        }
        // Feign call to auth-service
        boolean exists = userClient.existsById(String.valueOf(userId));
        if (!exists) {
            throw new RuntimeException("Validation Failed: User ID " + userId + " does not exist in Auth Service.");
        }
    }

    @Override
    public DriverResponse createDriver(DriverRequest request) {
        // 1. Check duplicate driverId
        if (driverRepository.existsById(request.driverId())) {
            throw new IllegalArgumentException("Driver already exists with ID: " + request.driverId());
        }

        // 2. Check duplicate license number
        if (driverRepository.existsByLicenseNumber(request.licenseNumber())) {
            throw new IllegalArgumentException("License number already exists: " + request.licenseNumber());
        }

        // 3. EXTERNAL VALIDATION: Check if user exists in auth-service
        validateUser(request.userId());

        Driver driver = toEntity(request);
        return toResponse(driverRepository.save(driver));
    }

    @Override
    public DriverResponse updateDriver(String driverId, DriverRequest request) {
        Driver existing = driverRepository.findById(driverId)
                .orElseThrow(() -> new DriverNotFoundException(driverId));

        // EXTERNAL VALIDATION: Ensure the updated userId is valid
        if (!existing.getUserId().equals(request.userId())) {
            validateUser(request.userId());
        }

        existing.setUserId(request.userId());
        existing.setName(request.name());
        existing.setLicenseNumber(request.licenseNumber());
        existing.setPhone(request.phone());
        existing.setShiftScheduleJson(request.shiftScheduleJson());
        existing.setMaxDailyHours(request.maxDailyHours());

        return toResponse(driverRepository.save(existing));
    }

    // ── existing helpers & methods ──────────────────────────────

    private DriverResponse toResponse(Driver driver) {
        return new DriverResponse(
                driver.getDriverId(),
                driver.getUserId(),
                driver.getName(),
                driver.getLicenseNumber(),
                driver.getPhone(),
                driver.getShiftScheduleJson(),
                driver.getMaxDailyHours(),
                driver.getStatus()
        );
    }

    private Driver toEntity(DriverRequest request) {
        Driver driver = new Driver();
        driver.setDriverId(request.driverId());
        driver.setUserId(request.userId());
        driver.setName(request.name());
        driver.setLicenseNumber(request.licenseNumber());
        driver.setPhone(request.phone());
        driver.setShiftScheduleJson(request.shiftScheduleJson());
        driver.setMaxDailyHours(request.maxDailyHours());
        driver.setStatus(DriverStatus.AVAILABLE);
        return driver;
    }

    @Override public List<DriverResponse> getAllDrivers() { return driverRepository.findAll().stream().map(this::toResponse).toList(); }
    @Override public DriverResponse getDriverById(String driverId) { return toResponse(driverRepository.findById(driverId).orElseThrow(() -> new DriverNotFoundException(driverId))); }
    @Override public DriverResponse getDriverByUserId(Long userId) { return toResponse(driverRepository.findByUserId(userId).orElseThrow(() -> new RuntimeException("Driver not found for userId: " + userId))); }
    @Override public void deleteDriver(String driverId) { if (!driverRepository.existsById(driverId)) throw new DriverNotFoundException(driverId); driverRepository.deleteById(driverId); }
    @Override public List<DriverResponse> getAvailableDrivers() { return driverRepository.findByStatus(DriverStatus.AVAILABLE).stream().map(this::toResponse).toList(); }
    @Override public DriverResponse updateDriverStatus(String driverId, DriverStatus status) { Driver driver = driverRepository.findById(driverId).orElseThrow(() -> new DriverNotFoundException(driverId)); driver.setStatus(status); return toResponse(driverRepository.save(driver)); }
    @Override public DriverResponse updateShiftSchedule(String driverId, String shiftScheduleJson) { Driver driver = driverRepository.findById(driverId).orElseThrow(() -> new DriverNotFoundException(driverId)); driver.setShiftScheduleJson(shiftScheduleJson); return toResponse(driverRepository.save(driver)); }
}