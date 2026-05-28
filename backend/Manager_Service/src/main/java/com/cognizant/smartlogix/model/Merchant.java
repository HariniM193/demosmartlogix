package com.cognizant.smartlogix.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "merchant")
public class Merchant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long merchantId;

    /**
     * The login username of the merchant's auth account (must match the JWT 'sub').
     * Set by admin when registering the merchant. Used to filter the stock-review queue.
     */
    @Column(unique = true)
    private String username;

    private String name;

    @Column(columnDefinition = "json")
    private String contactInfoJson;

    @Column(columnDefinition = "json")
    private String billingTermsJson;

    private String status;

}
