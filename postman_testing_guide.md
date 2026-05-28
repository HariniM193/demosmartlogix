# Postman Testing Guide: SmartLogix API

This guide explains how to interact with the SmartLogix microservices stack using Postman, focusing on authentication and the end-to-end logistics flow.

## 1. Environment Setup
All requests should be directed to the **API Gateway** to ensure correct routing and security validation.

*   **Base URL**: `http://localhost:8765`
*   **Headers**: `Content-Type: application/json`

---

## 2. Authentication Flow (Login)

Before calling any business services, you must obtain a JWT token.

### Request: Login
*   **Method**: `POST`
*   **URL**: `http://localhost:8765/api/auth/login`
*   **Body (JSON)**:
    ```json
    {
      "username": "admin@smartlogix.io",
      "password": "Password@123"
    }
    ```

### Response:
You will receive a JSON response containing the token:
```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9..."
}
```

### Postman Tip: Automatic Token Management
In the **Tests** tab of your Login request, add this script to save the token automatically:
```javascript
var jsonData = pm.response.json();
pm.environment.set("jwt_token", jsonData.token);
```

---

## 3. Security & Authorization

Once you have the token, every subsequent request must include it in the headers.

*   **Type**: Bearer Token
*   **Token**: `{{jwt_token}}` (using the variable we saved above)

In the **Authorization** tab of your Postman folder/request, select **Bearer Token** and enter `{{jwt_token}}`.

---

## 4. End-to-End Testing Sequence

Follow this order to test the "Golden Path" flow:

### Step 1: Ingest Order (Merchant)
*   **Method**: `POST`
*   **URL**: `http://localhost:8765/manager-service/api/fulfillments`
*   **Body**:
    ```json
    {
      "orderId": "ORD-POSTMAN-001",
      "merchantId": 1,
      "serviceZoneId": "Z-WEST",
      "serviceLevel": "STANDARD",
      "packageWeightKg": 5.0,
      "packageVolumeM3": 0.02,
      "dimensionsJson": "{\"length\": 30, \"width\": 20, \"height\": 10}",
      "deliveryWindowStart": "2026-12-31T10:00:00",
      "deliveryWindowEnd": "2026-12-31T18:00:00"
    }
    ```
*   **Note**: Save the `fulfillmentId` from the response.

### Step 2: Book Carrier (Dispatcher)
*   **Method**: `POST`
*   **URL**: `http://localhost:8765/pricingrule-service/api/carriers/bookings`
*   **Body**:
    ```json
    {
      "carrierId": "C-001",
      "fulfillmentId": "YOUR_FULFILLMENT_ID_HERE",
      "currency": "USD"
    }
    ```

### Step 3: Generate Manifest (Dispatcher)
*   **Method**: `POST`
*   **URL**: `http://localhost:8765/manifest-service/api/v1/manifests/generate`
*   **Body**:
    ```json
    {
      "depotId": 1,
      "vehicleId": "V-001",
      "driverId": "D-001",
      "scheduledDate": "2026-12-31",
      "maxCapacityKg": 1000.0,
      "orders": [
         { "orderId": "YOUR_FULFILLMENT_ID_HERE", "lat": 34.0, "lng": -118.0, "weight": 5.0 }
      ]
    }
    ```

---

## 5. Testing Resilience Patterns

### Rate Limiting (429)
To test the Rate Limiter, try sending the "Ingest Order" request rapidly (more than 5 times per second).
*   **Expected Response**: `429 Too Many Requests`
*   **Body**:
    ```json
    {
      "status": 429,
      "error": "RATE_LIMIT_EXCEEDED",
      "message": "Too many requests. Please try again later."
    }
    ```

### Circuit Breaker (503)
If you stop the `manager-service` manually and then try to call `/api/manifests/generate`, the circuit breaker will eventually open.
*   **Expected Response**: `503 Service Unavailable` (or a fallback response if configured).

---

## 6. Pre-configured Credentials

| Role | Username | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@smartlogix.io` | `Password@123` |
| **Merchant** | `merchant@smartlogix.io` | `Password@123` |
| **Driver** | `driver@smartlogix.io` | `Password@123` |
| **Dispatcher**| `dispatcher@smartlogix.io`| `Password@123` |
