package com.cognizant.smartlogix.controller;

import com.cognizant.smartlogix.dto.manifest.ManifestDetailsUpdateDTO;
import com.cognizant.smartlogix.dto.manifest.ManifestRequestDTO;
import com.cognizant.smartlogix.dto.manifest.ManifestResponseDTO;
import com.cognizant.smartlogix.dto.manifest.StopDTO;
import com.cognizant.smartlogix.security.RoleRequired;
import com.cognizant.smartlogix.service.ManifestService;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.ratelimiter.annotation.RateLimiter;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping({ "/api/v1/manifests", "/manifest-service/api/v1/manifests" })
@RequiredArgsConstructor
public class ManifestController {

    private final ManifestService manifestService;

    // --- GENERATION & DISPATCH ---

    @PostMapping("/generate")
    @RoleRequired({ "DISPATCHER", "LOGISTICS_MANAGER", "ADMIN" })
    @CircuitBreaker(name = "manifestService", fallbackMethod = "manifestFallback")
    @RateLimiter(name = "manifestService")
    public ResponseEntity<ManifestResponseDTO> generate(@RequestBody ManifestRequestDTO request) {
        return new ResponseEntity<>(manifestService.generateDeterministicManifest(request), HttpStatus.CREATED);
    }

    @PostMapping("/{id}/dispatch")
    @RoleRequired({ "DISPATCHER", "LOGISTICS_MANAGER", "ADMIN" })
    @CircuitBreaker(name = "manifestService", fallbackMethod = "manifestFallback")
    @RateLimiter(name = "manifestService")
    public ResponseEntity<ManifestResponseDTO> dispatch(@PathVariable Long id) {
        return ResponseEntity.ok(manifestService.dispatchManifest(id));
    }

    // --- QUERY OPERATIONS ---

    @GetMapping("/{id}")
    @RoleRequired({ "DISPATCHER", "LOGISTICS_MANAGER", "ADMIN", "MERCHANT", "DRIVER" })
    @CircuitBreaker(name = "manifestService", fallbackMethod = "manifestFallback")
    @RateLimiter(name = "manifestService")
    public ResponseEntity<ManifestResponseDTO> getById(@PathVariable Long id) {
        return ResponseEntity.ok(manifestService.getManifestById(id));
    }

    @GetMapping("/search")
    @RoleRequired({ "DISPATCHER", "LOGISTICS_MANAGER", "ADMIN", "DRIVER" })
    @CircuitBreaker(name = "manifestService", fallbackMethod = "manifestFallback")
    @RateLimiter(name = "manifestService")
    public ResponseEntity<List<ManifestResponseDTO>> search(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String driverId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(manifestService.searchManifests(status, driverId, date));
    }

    @GetMapping("/status/{status}")
    @RoleRequired({ "DISPATCHER", "LOGISTICS_MANAGER", "ADMIN" })
    public ResponseEntity<List<ManifestResponseDTO>> getByStatus(@PathVariable String status) {
        return ResponseEntity.ok(manifestService.getManifestsByStatus(status));
    }

    // --- DRIVER OPERATIONS ---

    @PostMapping("/{id}/start-trip")
    @RoleRequired({ "DRIVER", "ADMIN" })
    public ResponseEntity<ManifestResponseDTO> startTrip(@PathVariable Long id) {
        return ResponseEntity.ok(manifestService.startTrip(id));
    }

    @PatchMapping("/{id}/complete-stop")
    @RoleRequired({ "DRIVER", "ADMIN" })
    public ResponseEntity<ManifestResponseDTO> completeStop(
            @PathVariable Long id,
            @RequestParam String fulfillmentId) {
        return ResponseEntity.ok(manifestService.markStopAsCompleted(id, fulfillmentId));
    }

    // --- EXPORT & MODIFICATION ---

    @GetMapping(value = "/{id}/export-pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    @RoleRequired({ "DISPATCHER", "LOGISTICS_MANAGER", "ADMIN", "DRIVER" })
    public ResponseEntity<byte[]> exportPdf(@PathVariable Long id) {
        byte[] pdf = manifestService.exportManifestToPdf(id);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentDispositionFormData("attachment", "manifest-" + id + ".pdf");
        return new ResponseEntity<>(pdf, headers, HttpStatus.OK);
    }

    @PutMapping("/{id}/override")
    @RoleRequired({ "DISPATCHER", "LOGISTICS_MANAGER", "ADMIN" })
    public ResponseEntity<ManifestResponseDTO> override(
            @PathVariable Long id,
            @RequestBody List<StopDTO> stops) {
        return ResponseEntity.ok(manifestService.updateManifestManualOverride(id, stops));
    }

    @PatchMapping("/{id}/details")
    @RoleRequired({ "DISPATCHER", "LOGISTICS_MANAGER", "ADMIN" })
    public ResponseEntity<ManifestResponseDTO> updateDetails(
            @PathVariable Long id,
            @RequestBody ManifestDetailsUpdateDTO dto) {
        return ResponseEntity.ok(manifestService.updateManifestDetails(id, dto));
    }

    @DeleteMapping("/{id}")
    @RoleRequired({ "ADMIN" })
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        manifestService.deleteManifest(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/cancel")
    @RoleRequired({ "DISPATCHER", "LOGISTICS_MANAGER", "ADMIN" })
    public ResponseEntity<Void> cancel(@PathVariable Long id) {
        manifestService.cancelManifest(id);
        return ResponseEntity.noContent().build();
    }

    // --- FALLBACKS ---


    // The fallback method MUST accept the exact same arguments as the original,
// plus the Throwable/Exception parameter at the very end!
    public ResponseEntity<List<ManifestResponseDTO>> manifestFallback(
            String status,
            String driverId,
            LocalDate date,
            Throwable exception) {

        System.err.println("Circuit Breaker triggered for Manifest Search. Reason: " + exception.getMessage());

        // Return an empty collection or a cached subset instead of throwing a 500 error
        return ResponseEntity
                .status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(java.util.Collections.emptyList());
    }
}