package com.cognizant.smartlogix.service;

import com.cognizant.smartlogix.dto.FleetSec.request.CarrierRequest;
import com.cognizant.smartlogix.dto.FleetSec.response.CarrierResponse;
import com.cognizant.smartlogix.model.data.CarrierStatus;

import java.util.List;

public interface CarrierService {

    // get all carriers
    List<CarrierResponse> getAllCarriers();

    // get carrier by ID
    CarrierResponse getCarrierById(String carrierId);

    // create a new carrier — starts as ONBOARDING
    CarrierResponse createCarrier(CarrierRequest request);

    // update carrier details
    CarrierResponse updateCarrier(String carrierId, CarrierRequest request);

    // delete a carrier
    void deleteCarrier(String carrierId);

    // get all ACTIVE carriers — Member 3 calls this
    List<CarrierResponse> getActiveCarriers();

    // get ACTIVE carriers by minimum weight — Member 3 calls this
    List<CarrierResponse> getActiveCarriersByWeight(Double minWeightKg);

    // get carriers by zone — Member 3 calls this
    List<CarrierResponse> getCarriersByZone(String zone);

    // update carrier status — admin approves/suspends/terminates
    CarrierResponse updateCarrierStatus(String carrierId, CarrierStatus status);

    // update contract terms
    CarrierResponse updateContractTerms(String carrierId, String contractTermsJson);
}