-- =====================================================
-- APP NOTIFICATION TABLE
-- DB-backed notification hub (no Kafka).
-- Receives events from pricingrule-service and
-- manifest-service; polled by the React frontend.
-- =====================================================
CREATE TABLE IF NOT EXISTS app_notification (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    role        VARCHAR(64)   NOT NULL,
    type        VARCHAR(64)   NOT NULL,
    message     VARCHAR(512),
    related_id  VARCHAR(128),
    `read`      TINYINT(1)    NOT NULL DEFAULT 0,
    created_at  DATETIME      NOT NULL
);

