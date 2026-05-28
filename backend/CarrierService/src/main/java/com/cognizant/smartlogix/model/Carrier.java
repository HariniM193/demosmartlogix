package com.cognizant.smartlogix.model;

import com.cognizant.smartlogix.model.data.CarrierStatus;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "carriers")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Carrier {

    // CarrierID PK — UUID stored as CHAR(36) from FK sheet
    @Id
    private String carrierId;

    @Column(nullable = false)
    private String name;

    // example: {"ratePerKm":12.5,"paymentTerms":"NET30"}
    @Column(columnDefinition = "TEXT")
    private String contractTermsJson;

    // example: ["ZONE_NORTH","ZONE_SOUTH"]
    @Column(columnDefinition = "TEXT")
    private String allowedZonesJson;

    private Double maxWeightKg;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, columnDefinition = "VARCHAR(255)")
    private CarrierStatus status = CarrierStatus.ONBOARDING;

    /** Auth-service user ID of the CARRIER_MANAGER account that owns this carrier. */
    @Column(name = "user_id")
    private Long userId;
}


