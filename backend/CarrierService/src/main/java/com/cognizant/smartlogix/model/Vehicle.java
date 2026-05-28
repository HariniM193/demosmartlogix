package com.cognizant.smartlogix.model;

import com.cognizant.smartlogix.model.data.VehicleStatus;
import com.cognizant.smartlogix.model.data.VehicleType;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "vehicles")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Vehicle {

    @Id
    private String vehicleId;           // CHAR(36) — UUID


    @Enumerated(EnumType.STRING)
    @Column(nullable = false, columnDefinition = "VARCHAR(255)")
    private VehicleType type;

    @Column(name = "capacity_kg")
    private Double capacityKg;

    @Column(name = "capacity_volume_m3")
    private Double capacityVolumeM3;

    @Column(unique = true, nullable = false)
    private String registrationNumber;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, columnDefinition = "VARCHAR(255)")
    private VehicleStatus status = VehicleStatus.AVAILABLE;
}


