package com.cognizant.smartlogix.auth.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "roles")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Role {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String roleName;

    @Column(nullable = false)
    private String description;

    @Column(columnDefinition = "TEXT")
    private String permissions;

    @Column(nullable = false)
    private Boolean active = true;
}
