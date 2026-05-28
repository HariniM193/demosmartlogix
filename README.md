# SmartLogix — Logistics Management Platform

SmartLogix is a full-stack logistics and fulfilment management system built as a microservices architecture. It covers the full delivery lifecycle: merchant order intake → fulfilment assignment → driver dispatch → carrier outsourcing → proof-of-delivery — with role-based dashboards for every actor in the chain.

---

## Table of Contents

- [What It Does](#what-it-does)
- [Tech Stack](#tech-stack)
- [Architecture Overview](#architecture-overview)
- [Services](#services)
- [User Roles](#user-roles)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [How to Run](#how-to-run)
- [Default Ports](#default-ports)
- [Database Setup](#database-setup)
- [Environment Notes](#environment-notes)

---

## What It Does

| Capability | Description |
|---|---|
| **Order Management** | Merchants submit orders; customers place orders directly. Fulfilments are tracked end-to-end. |
| **Driver Dispatch** | Dispatchers assign fulfilments to drivers; drivers log tracking events and submit proof-of-delivery (POD). |
| **Carrier Outsourcing** | Fulfilments can be outsourced to third-party carriers (3PL). Booking status syncs back to the customer portal. |
| **Manifests** | Dispatchers group fulfilments into route manifests for optimised multi-stop delivery runs. |
| **Pricing & Settlements** | Pricing rules and carrier settlement records are managed per booking. |
| **Reporting & KPIs** | Admins can view audit logs, system KPIs, and generate reports. |
| **Notifications** | Real-time in-app notifications fire on booking creation, status changes, and delivery events. |
| **Role-based Dashboards** | Separate portal views for Admin, Merchant, Customer, Dispatcher, Logistics Manager, and Carrier Manager. |

---

## Tech Stack

### Frontend
| Technology | Version | Purpose |
|---|---|---|
| React | 19 | UI framework |
| TypeScript | 6 | Type safety |
| Vite | 8 | Build tool & dev server |
| Tailwind CSS | 3 | Utility-first styling |
| React Router | 7 | Client-side routing |
| Axios | 1.x | HTTP client |

### Backend
| Technology | Version | Purpose |
|---|---|---|
| Spring Boot | 3.2.4 | Microservice framework |
| Spring Cloud | 2023.x | Service discovery, config, gateway |
| Spring Security + JWT | — | Authentication & authorisation |
| Spring Data JPA | — | ORM / database access |
| Flyway | — | Database migrations |
| Resilience4j | — | Circuit breakers & rate limiting |
| OpenFeign | — | Typed HTTP clients between services |
| Eureka | — | Service registry |
| MySQL | 8 | Relational database |
| Lombok | — | Boilerplate reduction |

---

## Architecture Overview

```
Browser (React + Vite)
        │
        ▼
  API Gateway :8765          ← single entry point; JWT auth filter; CORS
        │
        ├── Auth Service          :8081
        ├── Manager Service       :8084
        ├── Driver Service        :8083
        ├── Carrier Service       :8082
        ├── Carrier Adapter       :8088
        ├── Pricing Rule Service  :8086
        ├── Manifest Service      :8085
        └── Reporting Service     :8087

Supporting Infrastructure
  ├── Eureka Service Registry  :8761  ← all services register here
  └── Config Server            :8888  ← central config from /config folder
```

**Request flow:**
1. The React app sends all requests to the API Gateway (`localhost:8765`).
2. The Gateway validates the JWT token, then routes the request to the correct microservice using Eureka for load-balanced discovery (`lb://service-name`).
3. Services that need to call each other use Feign clients. A `RequestInterceptor` propagates the `Authorization` header so downstream services can validate the same JWT.
4. Each service owns its own MySQL database — there are no shared tables across services.

---

## Services

### `service-registry` — Port 8761
Eureka Server. Every other service registers here on startup. The Eureka dashboard at `http://localhost:8761` shows which instances are UP.

### `config-server` — Port 8888
Spring Cloud Config Server in native (file) mode. Reads shared configuration from the `/config` folder in this repo. Must be started before any other service.

### `api-gateway` — Port 8765
Spring Cloud Gateway. Routes all incoming requests to the correct service. Applies a JWT authentication filter to all routes except `/auth/**`. CORS is open to all origins for local development.

### `fleetSecuritymodule` (Auth Service) — Port 8081
Handles user registration, login, and JWT issuance. Stores users, roles, and permissions in `smartlogix_auth2`. All other services validate tokens against the same JWT secret.

### `Manager_Service` — Port 8084
Core order and fulfilment engine. Handles:
- Merchant onboarding & merchant-submitted orders
- Customer order placement
- Fulfilment lifecycle (AWAITING_MERCHANT → ASSIGNED → DELIVERED)
- Depots and service zones
- In-app notifications

### `Driver_Service` — Port 8083
Manages driver-side delivery operations:
- Tracking event logging (PICKUP, IN_TRANSIT, DELIVERED, etc.)
- Proof-of-delivery (POD) submission with signature/photo references
- Delivery exception reporting

### `CarrierService` — Port 8082
Master data for carriers, drivers attached to carriers, and vehicles. Acts as the source of truth for carrier identity that other services reference by ID.

### `pricingrule-service` — Port 8086
Manages carrier bookings and pricing:
- Creates carrier bookings when a fulfilment is outsourced to a 3PL
- Updates booking status (CONFIRMED → IN_TRANSIT → DELIVERED → COMPLETED)
- Carrier settlement records and pricing rules
- Syncs fulfilment status back to Manager Service when a carrier marks delivery complete

### `carrieradapter-service` — Port 8088
Notification hub and audit log writer:
- Stores all in-app notifications (`app_notification` table)
- Writes an `audit_log` entry for every notification event (CARRIER_BOOKED, CARRIER_STATUS_UPDATE, DELIVERED, etc.)
- Exposes endpoints for reading/marking notifications and querying audit history

### `manifest-service` — Port 8085
Groups fulfilments into delivery manifests:
- Manifests contain multiple route legs
- Dispatchers use manifests to plan optimised multi-stop runs

### `reporting-service` — Port 8087
Admin-facing analytics:
- KPI snapshots (delivery rates, volumes, etc.)
- Report generation
- Audit log aggregation for compliance

---

## User Roles

| Role | What They Can Do |
|---|---|
| `ADMIN` | Full system access — users, audit logs, notifications, all data |
| `MERCHANT` | Submit orders, track their fulfilments and carrier status |
| `CUSTOMER` | Place orders, track their own deliveries end-to-end |
| `DISPATCHER` | Assign fulfilments to drivers, create manifests, book carriers |
| `LOGISTICS_MANAGER` | View all fulfilments, carrier bookings, manifests, and reports |
| `CARRIER_MANAGER` | Manage carrier bookings and update delivery status |
| `DRIVER` | Log tracking events and submit proof-of-delivery |
| `FINANCE_OFFICER` | View pricing rules, settlements, and financial reports |

---

## Project Structure

```
SmartLogix/
├── frontend/                   React + TypeScript application
│   └── src/
│       ├── api/services/       Axios service clients (one per backend service)
│       ├── components/         Shared UI components (StatusPill, ErrorBanner, etc.)
│       ├── pages/
│       │   ├── LoginPage.tsx
│       │   └── dashboard/
│       │       ├── admin/      Admin portal tabs
│       │       ├── customer/   Customer portal tabs
│       │       ├── merchant/   Merchant portal tabs
│       │       └── ...         Other role portals
│       └── utils/
│
├── backend/
│   ├── api-gateway/
│   ├── service-registry/
│   ├── config-server/
│   ├── fleetSecuritymodule/    Auth service
│   ├── Manager_Service/
│   ├── Driver_Service/
│   ├── CarrierService/
│   ├── pricingrule-service/
│   ├── carrieradapter-service/
│   ├── manifest-service/
│   └── reporting-service/
│
├── config/                     Central config files read by config-server
├── logs/                       Application log files
└── system-tests/               Integration / end-to-end tests
```

---

## Prerequisites

- **Java 17+**
- **Maven 3.9+**
- **Node.js 20+** and **npm**
- **MySQL 8** running on `localhost:3306` with user `your_username` / password `your_password`

---

## How to Run

### 1. Start MySQL
Make sure MySQL is running. The databases are created automatically on first boot via Hibernate (`ddl-auto: update`) and Flyway migrations.

### 2. Start Infrastructure Services First (in order)

```bash
# 1. Config Server — must be first
cd backend/config-server
mvn spring-boot:run

# 2. Service Registry (Eureka)
cd backend/service-registry
mvn spring-boot:run

# 3. API Gateway
cd backend/api-gateway
mvn spring-boot:run
```

### 3. Start Application Services (any order)

```bash
cd backend/fleetSecuritymodule  && mvn spring-boot:run
cd backend/Manager_Service      && mvn spring-boot:run
cd backend/Driver_Service       && mvn spring-boot:run
cd backend/CarrierService       && mvn spring-boot:run
cd backend/pricingrule-service  && mvn spring-boot:run
cd backend/carrieradapter-service && mvn spring-boot:run
cd backend/manifest-service     && mvn spring-boot:run
cd backend/reporting-service    && mvn spring-boot:run
```

> **Tip:** Open a separate terminal window per service, or use your IDE's run configurations to launch them all at once.

### 4. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

The app will be available at **`http://localhost:5173`**.

---

## Default Ports

| Service | Port | URL |
|---|---|---|
| Frontend (Vite) | 5173 | http://localhost:5173 |
| API Gateway | 8765 | http://localhost:8765 |
| Auth Service | 8081 | http://localhost:8081 |
| CarrierService | 8082 | http://localhost:8082 |
| Driver Service | 8083 | http://localhost:8083 |
| Manager Service | 8084 | http://localhost:8084 |
| Manifest Service | 8085 | http://localhost:8085 |
| Pricing Rule Service | 8086 | http://localhost:8086 |
| Reporting Service | 8087 | http://localhost:8087 |
| Carrier Adapter | 8088 | http://localhost:8088 |
| Eureka Dashboard | 8761 | http://localhost:8761 |
| Config Server | 8888 | http://localhost:8888 |

---

## Database Setup

Each service uses its own MySQL database. They are created automatically on first run. The databases are:

| Service | Database |
|---|---|
| Auth | `smartlogix_auth` |
| Manager | `smartlogix_manager` |
| Driver | `smartlogix_driver` |
| Carrier | `smartlogix_carrier` |
| Pricing Rule | `smartlogix_pricing` |
| Carrier Adapter | `smartlogix_adapter` |
| Manifest | `smartlogix_manifest` |
| Reporting | `smartlogix_reporting` |

Default connection: `jdbc:mysql://localhost:3306/<db_name>` · user: `your_username` · password: `your_password`

---

## Environment Notes

- **JWT secret** is shared across all services via the config server. Do not change it in one service without updating all others.
- **CORS** is currently open (`*`) — restrict this before deploying to any non-local environment.
- **Feign JWT propagation** — all inter-service Feign calls forward the `Authorization` header from the originating request. This is handled by a `FeignClientConfig` `RequestInterceptor` in each service that makes downstream calls.
- **Circuit breakers** are configured via Resilience4j in each service. A service call is tripped open after 50% failure rate over a sliding window of 10 calls.
- **Audit log** is populated by the `carrieradapter-service` whenever a notification is created. Every carrier booking event (CARRIER_BOOKED, CARRIER_STATUS_UPDATE, DELIVERED, etc.) writes a row to the `audit_log` table.
