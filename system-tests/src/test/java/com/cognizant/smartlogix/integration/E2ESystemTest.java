package com.cognizant.smartlogix.integration;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.*;
import org.springframework.http.*;
import org.springframework.web.client.RestTemplate;

import java.util.Map;

/**
 * SmartLogix Microservices: "Golden Path" End-to-End System Test
 * * Hits the API Gateway at port 8765 to validate the full flow.
 */
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
public class E2ESystemTest {

    private static final String GATEWAY_URL = "http://localhost:8765";
    private static final RestTemplate restTemplate = new RestTemplate();

    private static String fulfillmentId;
    private static Long manifestId;
    private static final long uniqueTransactionId = System.currentTimeMillis() % 100000;

    // Tokens
    private static String adminToken;
    private static String merchantToken;
    private static String dispatcherToken;
    private static String driverToken;
    private static String customerToken;

    private String loginAs(String email, String password) {
        String url = GATEWAY_URL + "/api/auth/login";
        Map<String, String> request = Map.of("username", email, "password", password);
        ResponseEntity<String> response = restTemplate.postForEntity(url, request, String.class);
        return JsonPath.read(response.getBody(), "$.token");
    }

    private HttpHeaders headers(String token) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(token);
        return headers;
    }

    @BeforeAll
    static void init() {
        System.out.println("Starting System E2E Test against Gateway: " + GATEWAY_URL);
    }

    @Test @Order(1)
    @DisplayName("Step 1: Auth & Reference Data Setup")
    void step1_auth() {
        // 1. Authenticate all roles
        adminToken = loginAs("admin@smartlogix.io", "Password@123");
        merchantToken = loginAs("merchant@smartlogix.io", "Password@123");
        dispatcherToken = loginAs("dispatcher@smartlogix.io", "Password@123");
        driverToken = loginAs("driver@smartlogix.io", "Password@123");
        customerToken = loginAs("customer@smartlogix.io", "Password@123");

        Assertions.assertNotNull(adminToken, "Admin token should not be null");
        System.out.println("Auth successful for all roles.");

        // 2. SETUP: Create Service Zone
        String zoneUrl = GATEWAY_URL + "/manager-service/api/service-zones";
        String zonePayload = """
                {
                  "zoneId": "Z-WEST",
                  "name": "West Coast Region",
                  "status": "ACTIVE",
                  "timeZone": "UTC",
                  "capacityPerSlot": 100
                }
                """;

        HttpEntity<String> zoneEntity = new HttpEntity<>(zonePayload, headers(adminToken));
        restTemplate.postForEntity(zoneUrl, zoneEntity, String.class);
        System.out.println("Reference Data: Service Zone 'Z-WEST' created successfully.");
    }

    @Test @Order(2)
    @DisplayName("Step 2: Order Ingestion (Merchant)")
    void step2_ingestion() {
        String url = GATEWAY_URL + "/manager-service/api/fulfillments";
        String payload = """
                {
                  "orderId": "ORD-%d",
                  "merchantId": 1,
                  "serviceZoneId": "Z-WEST",
                  "serviceLevel": "STANDARD",
                  "packageWeightKg": 2.5,
                  "packageVolumeM3": 0.01,
                  "dimensionsJson": "{}",
                  "deliveryWindowStart": "2026-12-31T10:00:00",
                  "deliveryWindowEnd": "2026-12-31T18:00:00"
                }
                """.formatted(uniqueTransactionId);

        HttpEntity<String> entity = new HttpEntity<>(payload, headers(merchantToken));
        ResponseEntity<String> response = restTemplate.postForEntity(url, entity, String.class);

        Assertions.assertEquals(HttpStatus.CREATED, response.getStatusCode());
        fulfillmentId = JsonPath.read(response.getBody(), "$.fulfillmentId");
        System.out.println("Generated Fulfillment ID: " + fulfillmentId);
    }

    @Test @Order(3)
    @DisplayName("Step 3: Carrier Booking (Dispatcher)")
    void step3_booking() {
        String url = GATEWAY_URL + "/pricingrule-service/api/carriers/bookings";
        String payload = """
                {
                  "carrierId": "C-001",
                  "fulfillmentId": "%s",
                  "currency": "USD"
                }
                """.formatted(fulfillmentId);

        HttpEntity<String> entity = new HttpEntity<>(payload, headers(dispatcherToken));
        ResponseEntity<String> response = restTemplate.postForEntity(url, entity, String.class);
        Assertions.assertTrue(response.getStatusCode().is2xxSuccessful());
    }

    @Test @Order(4)
    @DisplayName("Step 4: Manifest Lifecycle (Dispatcher & Driver)")
    void step4_manifestLifecycle() {
        // A. Generate
        String genUrl = GATEWAY_URL + "/manifest-service/api/v1/manifests/generate";
        String genPayload = """
                {
                  "depotId": 1,
                  "vehicleId": "V-001",
                  "driverId": "D-001",
                  "scheduledDate": "2026-12-31",
                  "maxCapacityKg": 1000.0,
                  "orders": [
                     { "orderId": "%s", "lat": 13.0827, "lng": 80.2707, "weight": 2.5 }
                  ]
                }
                """.formatted(fulfillmentId);

        HttpEntity<String> genEntity = new HttpEntity<>(genPayload, headers(dispatcherToken));
        ResponseEntity<String> genResponse = restTemplate.postForEntity(genUrl, genEntity, String.class);
        Assertions.assertTrue(genResponse.getStatusCode().is2xxSuccessful());
        
        manifestId = ((Number) JsonPath.read(genResponse.getBody(), "$.manifestId")).longValue();
        System.out.println("Generated Manifest ID: " + manifestId);

        // B. Dispatch
        String dispatchUrl = GATEWAY_URL + "/manifest-service/api/v1/manifests/" + manifestId + "/dispatch";
        restTemplate.postForEntity(dispatchUrl, new HttpEntity<>(headers(dispatcherToken)), String.class);
        System.out.println("Manifest dispatched successfully.");

        // C. Start Trip
        String startUrl = GATEWAY_URL + "/manifest-service/api/v1/manifests/" + manifestId + "/start-trip";
        restTemplate.postForEntity(startUrl, new HttpEntity<>(headers(driverToken)), String.class);
        System.out.println("Driver started trip for manifest: " + manifestId);
    }

    @Test @Order(5)
    @DisplayName("Step 5: Driver Tracking & POD")
    void step5_driverFlow() {
        // Event Update
        String eventUrl = GATEWAY_URL + "/driver-service/api/v1/driver/events/" + fulfillmentId + "?type=OUT_FOR_DELIVERY";
        String eventPayload = "{\"lat\": 34.0, \"lng\": -118.0, \"timestamp\": \"2026-12-31T11:00:00Z\"}";
        restTemplate.postForEntity(eventUrl, new HttpEntity<>(eventPayload, headers(driverToken)), String.class);

        // Proof of Delivery (POD)
        String podUrl = GATEWAY_URL + "/driver-service/api/v1/driver/pod";
        String podPayload = """
                {
                  "fulfillmentId": "%s",
                  "driverId": "D-001",
                  "photoUris": ["s3://img.jpg"],
                  "signatureUri": "s3://sig.png",
                  "quantityDelivered": 1,
                  "notes": "E2E Test",
                  "location": { 
                    "latitude": 34.0, 
                    "longitude": -118.0, 
                    "accuracyMeters": 5.0, 
                    "timestamp": "2026-04-19T21:00:00Z" 
                  },
                  "metadata": { "deviceId": "TEST-01", "appVersion": "1.0.0" }
                }
                """.formatted(fulfillmentId);
        ResponseEntity<String> response = restTemplate.postForEntity(podUrl, new HttpEntity<>(podPayload, headers(driverToken)), String.class);
        Assertions.assertTrue(response.getStatusCode().is2xxSuccessful());
    }

    @Test @Order(6)
    @DisplayName("Step 6: PDF Reporting (Admin)")
    void step6_reporting() {
        String kpiPdfUrl = GATEWAY_URL + "/reporting-service/api/reports/export/kpi-summary";
        HttpEntity<Void> entity = new HttpEntity<>(headers(adminToken));
        ResponseEntity<byte[]> response = restTemplate.exchange(kpiPdfUrl, HttpMethod.GET, entity, byte[].class);

        Assertions.assertEquals(HttpStatus.OK, response.getStatusCode());
        Assertions.assertNotNull(response.getBody());
        Assertions.assertTrue(response.getBody().length > 0);
        System.out.println("System KPI PDF Exported: " + response.getBody().length + " bytes");
    }

    @Test @Order(7)
    @DisplayName("Step 7: Carrier Adapter Sync (Admin)")
    void step7_carrierSync() {
        // 1. Create the adapter first
        String createUrl = GATEWAY_URL + "/carrieradapter-service/api/carrier-adapters";
        String payload = """
                {
                  "carrierId": "C-001",
                  "protocol": "REST",
                  "credentialsJson": "{\\"apiKey\\":\\"test\\"}",
                  "status": "SANDBOX"
                }
                """;
        HttpEntity<String> createEntity = new HttpEntity<>(payload, headers(adminToken));
        ResponseEntity<String> createResponse = restTemplate.postForEntity(createUrl, createEntity, String.class);
        Assertions.assertTrue(createResponse.getStatusCode().is2xxSuccessful());
        Integer adapterIdInt = JsonPath.read(createResponse.getBody(), "$.adapterId");
        Long adapterId = adapterIdInt.longValue();

        // 2. Trigger the sync
        String syncUrl = GATEWAY_URL + "/carrieradapter-service/api/carrier-adapters/" + adapterId + "/sync";
        HttpEntity<Void> syncEntity = new HttpEntity<>(headers(adminToken));
        ResponseEntity<String> syncResponse = restTemplate.postForEntity(syncUrl, syncEntity, String.class);

        Assertions.assertTrue(syncResponse.getStatusCode().is2xxSuccessful());
        System.out.println("Carrier Sync triggered successfully for adapter: " + adapterId);
    }

    @Test @Order(8)
    @DisplayName("Step 8: Notification Trigger")
    void step8_notifications() {
        String url = GATEWAY_URL + "/carrieradapter-service/api/notifications/send";
        String payload = """
                {
                  "recipient": "admin@smartlogix.io",
                  "subject": "E2E Alert",
                  "message": "System E2E Test Notification",
                  "type": "EMAIL"
                }
                """;
        HttpEntity<String> entity = new HttpEntity<>(payload, headers(adminToken));
        ResponseEntity<String> response = restTemplate.postForEntity(url, entity, String.class);

        Assertions.assertTrue(response.getStatusCode().is2xxSuccessful());
        System.out.println("Direct Notification triggered successfully.");
    }

    @Test @Order(9)
    @DisplayName("Step 9: RBAC Security Check")
    void step9_securityCheck() {
        String kpiUrl = GATEWAY_URL + "/reporting-service/api/kpis";
        HttpEntity<Void> entity = new HttpEntity<>(headers(customerToken));

        try {
            restTemplate.exchange(kpiUrl, HttpMethod.GET, entity, String.class);
            Assertions.fail("Customer should NOT be able to access KPI reports");
        } catch (org.springframework.web.client.HttpClientErrorException e) {
            Assertions.assertTrue(e.getStatusCode().equals(HttpStatus.UNAUTHORIZED) || e.getStatusCode().equals(HttpStatus.FORBIDDEN));
            System.out.println("Security Validation: Customer access denied as expected.");
        }
    }
}