package com.cognizant.smartlogix.service;

import com.cognizant.smartlogix.dto.FleetSec.request.DriverRequest;
import com.cognizant.smartlogix.dto.FleetSec.response.DriverResponse;
import com.cognizant.smartlogix.model.data.DriverStatus;

import java.util.List;

public interface DriverService {

    // get all drivers
    List<DriverResponse> getAllDrivers();

    // get driver by ID
    DriverResponse getDriverById(String driverId);

    // get driver by user ID — Member 4 calls this
    DriverResponse getDriverByUserId(Long userId);

    // create a new driver
    DriverResponse createDriver(DriverRequest request);

    // update driver details
    DriverResponse updateDriver(String driverId, DriverRequest request);

    // delete a driver
    void deleteDriver(String driverId);

    // get all available drivers — Member 3 calls this
    List<DriverResponse> getAvailableDrivers();

    // update driver status — Member 3 + Member 4 call this
    DriverResponse updateDriverStatus(String driverId, DriverStatus status);

    // update shift schedule
    DriverResponse updateShiftSchedule(String driverId, String shiftScheduleJson);
}