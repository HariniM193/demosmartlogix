package com.cognizant.smartlogix.service;


public interface RouteLegService {

    void generateLegsForManifest(Long manifestId, Long depotId, String stopsJson);

    void deleteByManifestId(Long manifestId);
}