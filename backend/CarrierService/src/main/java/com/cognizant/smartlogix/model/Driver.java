package com.cognizant.smartlogix.model;

import com.cognizant.smartlogix.model.data.DriverStatus;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "drivers")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Driver {

    // DriverId PK — VARCHAR(255) from FK sheet
    @Id
    private String driverId;

    private Long userId;

    private String name;

    @Column(nullable = false, unique = true)
    private String licenseNumber;

    private String phone;

    // stored as JSON string
    // example: [{"day":"MON","start":"08:00","end":"17:00"}]
    @Column(columnDefinition = "TEXT")
    private String shiftScheduleJson;

    private Integer maxDailyHours;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, columnDefinition = "VARCHAR(255)")
    private DriverStatus status = DriverStatus.AVAILABLE;
}



