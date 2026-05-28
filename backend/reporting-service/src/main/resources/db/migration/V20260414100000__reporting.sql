-- =====================================================
-- OPS TRACE TABLES
-- Modules 4.9 (Reporting, KPIs, Audit Packages)
-- Module 4.10 (Integrations and Channel Adapters)
-- NO FOREIGN KEYS
-- EXACTLY AS PER PDF ENTITIES
-- =====================================================

-- =====================================================
-- AUDIT PACKAGE
-- Entity:
-- AuditPackage(PackageID, PeriodStart, PeriodEnd,
--              ContentsJSON, GeneratedAt, PackageURI)
-- =====================================================
CREATE TABLE audit_package (

                               package_id     BIGINT AUTO_INCREMENT PRIMARY KEY,   -- Long ✅

                               period_start   DATETIME,                            -- DateTime ✅
                               period_end     DATETIME,                            -- DateTime ✅

                               contents_json  VARCHAR(255),                        -- String ✅

                               generated_at   DATETIME,                            -- DateTime ✅

                               package_uri    VARCHAR(255)                         -- String ✅

);

-- =====================================================
-- KPI
-- Entity:
-- KPI(KPIID, Name, Definition, Target,
--     CurrentValue, ReportingPeriod)
-- =====================================================
CREATE TABLE kpi (

                     kpi_id            BIGINT AUTO_INCREMENT PRIMARY KEY,   -- Long ✅

                     name              VARCHAR(255),                        -- String ✅

                     definition        VARCHAR(255),                        -- String ✅

                     target            BIGINT,                              -- Long ✅

                     current_value     BIGINT,                              -- Long ✅

                     reporting_period  VARCHAR(255)                         -- String ✅

);




-- =====================================================
-- REPORT
-- Entity:
-- Report(ReportID, Scope, ParametersJSON,
--        MetricsJSON, GeneratedAt, ReportURI)
-- =====================================================
CREATE TABLE report (

                        report_id        BIGINT AUTO_INCREMENT PRIMARY KEY,   -- Long ✅

                        scope            VARCHAR(255),                        -- String ✅

                        parameters_json  VARCHAR(255),                        -- String ✅
                        metrics_json     VARCHAR(255),                        -- String ✅

                        generated_by     BIGINT,                              -- Long ✅ (FK concept only)

                        generated_at     DATETIME,                            -- DateTime ✅

                        report_uri       VARCHAR(255)                         -- String ✅

);

-- =====================================================
-- CARRIER ADAPTER
-- Entity:
-- CarrierAdapter(AdapterID, CarrierID, Protocol,
--                CredentialsJSON, LastSyncAt, Status)
-- NO FK CONSTRAINT ON carrier_id
-- =====================================================

CREATE TABLE carrier_adapter (

                                 adapter_id        BIGINT AUTO_INCREMENT PRIMARY KEY,   -- Long ✅

                                 carrier_id        VARCHAR(36),                         -- UUID ✅

                                 protocol          VARCHAR(255),                        -- String ✅

                                 credentials_json  VARCHAR(255),                        -- String ✅

                                 last_sync_at      DATETIME,                            -- DateTime ✅

                                 status            VARCHAR(255)                         -- String ✅

);

CREATE TABLE audit_log (

                           audit_id        BIGINT AUTO_INCREMENT PRIMARY KEY,   -- Long ✅

                           user_id         BIGINT,                              -- Long ✅ (FK concept only)

                           action          VARCHAR(255),                        -- String ✅

                           resource_type   VARCHAR(255),                        -- String ✅

                           resource_id     VARCHAR(255),                        -- String ✅

                           details_json    VARCHAR(255),                        -- String ✅

                           timestamp       DATETIME                             -- DateTime ✅

);

