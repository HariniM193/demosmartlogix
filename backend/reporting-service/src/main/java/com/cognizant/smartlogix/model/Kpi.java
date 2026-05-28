package com.cognizant.smartlogix.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "kpi")
@Getter
@Setter
public class Kpi {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "kpi_id")
    private Long kpiId;

    private String name;

    private String definition;

    private Long target;

    @Column(name = "current_value")
    private Long currentValue;

    @Column(name = "reporting_period")
    private String reportingPeriod;
}