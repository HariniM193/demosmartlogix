
CREATE TABLE audit_log (

                           audit_id        BIGINT AUTO_INCREMENT PRIMARY KEY,   -- Long ✅

                           user_id         BIGINT,                              -- Long ✅ (FK concept only)

                           action          VARCHAR(255),                        -- String ✅

                           resource_type   VARCHAR(255),                        -- String ✅

                           resource_id     VARCHAR(255),                        -- String ✅

                           details_json    VARCHAR(255),                        -- String ✅

                           timestamp       DATETIME                             -- DateTime ✅

);

