ALTER TABLE RouteLeg
    ADD CONSTRAINT fk_leg_manifest
        FOREIGN KEY (ManifestID) REFERENCES manifest(ManifestID)
            ON DELETE CASCADE;