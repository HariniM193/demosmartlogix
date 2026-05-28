package com.cognizant.smartlogix.service;
import com.cognizant.smartlogix.dto.FleetSec.request.VehicleRequest;
import com.cognizant.smartlogix.dto.FleetSec.response.VehicleResponse;
import com.cognizant.smartlogix.model.data.VehicleStatus;
import com.cognizant.smartlogix.model.data.VehicleType;
import java.util.List;

public interface VehicleService {

    // get all vehicles
    List<VehicleResponse> getAllVehicles();

    // get vehicle by ID
    VehicleResponse getVehicleById(String vehicleId);

    // create a new vehicle
    VehicleResponse createVehicle(VehicleRequest request);

    // update an existing vehicle
    VehicleResponse updateVehicle(String vehicleId, VehicleRequest request);

    // delete a vehicle
    void deleteVehicle(String vehicleId);

    // get all available vehicles — Member 3 calls this
    List<VehicleResponse> getAvailableVehicles();

    // get available vehicles with minimum capacity — Member 3 calls this
    List<VehicleResponse> getAvailableVehiclesByCapacity(Double minCapacityKg);

    // update vehicle status — Member 3 calls this after assigning
    VehicleResponse updateVehicleStatus(String vehicleId, VehicleStatus status);

    // get vehicles by type
    List<VehicleResponse> getVehiclesByType(VehicleType type);

    // get vehicles by fleet
    List<VehicleResponse> getVehiclesByFleet(Long fleetId);
}
