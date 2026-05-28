package com.cognizant.smartlogix.service;

import com.cognizant.smartlogix.dto.pricing.ReturnCreateRequest;
import com.cognizant.smartlogix.dto.pricing.response.ReturnResponse;

import java.util.List;

public interface ReturnService {

    ReturnResponse createReturn(ReturnCreateRequest request);

    ReturnResponse getReturnById(Long returnId);

    List<ReturnResponse> getReturnsByFulfillmentId(String fulfillmentId);

    List<ReturnResponse> getAllReturns();

    /**
     * Warehouse inspection endpoint.
     * Records inspection result JSON and updates the return disposition status.
     * Valid newStatus values: INSPECTED, RESTOCKED, REFUNDED, SCRAPPED.
     */
    ReturnResponse inspectReturn(Long returnId, String resultJson, String newStatus);
}