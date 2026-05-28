package com.cognizant.smartlogix.model;

import com.cognizant.smartlogix.model.data.CarrierSettlementStatus;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "carrier_settlement")
public class CarrierSettlement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "settle_id")
    private Long settleId;

    // ✅ UUID → CHAR(36)
    @Column(name = "carrier_id")
    @JdbcTypeCode(SqlTypes.CHAR)
    private String carrierId;

    @Column(name = "period_start")
    private LocalDateTime periodStart;

    @Column(name = "period_end")
    private LocalDateTime periodEnd;

    @Column(name = "gross_billed", precision = 14, scale = 2)
    private BigDecimal grossBilled;

    @Column(name = "carrier_fees", precision = 14, scale = 2)
    private BigDecimal carrierFees;

    @Column(name = "commissions", precision = 14, scale = 2)
    private BigDecimal commissions;

    @Column(name = "net_payable", precision = 14, scale = 2)
    private BigDecimal netPayable;

    @Column(name = "discrepancies_json", columnDefinition = "TEXT")
    private String discrepanciesJson;

    @Column(name = "generated_at")
    private LocalDateTime generatedAt;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", length = 40, columnDefinition = "VARCHAR(40)")
    private CarrierSettlementStatus status;

    /* ---------- Getters & Setters ---------- */

    public Long getSettleId() {
        return settleId;
    }

    public String getCarrierId() {
        return carrierId;
    }

    public void setCarrierId(String carrierId) {
        this.carrierId = carrierId;
    }

    public LocalDateTime getPeriodStart() {
        return periodStart;
    }

    public void setPeriodStart(LocalDateTime periodStart) {
        this.periodStart = periodStart;
    }

    public LocalDateTime getPeriodEnd() {
        return periodEnd;
    }

    public void setPeriodEnd(LocalDateTime periodEnd) {
        this.periodEnd = periodEnd;
    }

    public BigDecimal getGrossBilled() {
        return grossBilled;
    }

    public void setGrossBilled(BigDecimal grossBilled) {
        this.grossBilled = grossBilled;
    }

    public BigDecimal getCarrierFees() {
        return carrierFees;
    }

    public void setCarrierFees(BigDecimal carrierFees) {
        this.carrierFees = carrierFees;
    }

    public BigDecimal getCommissions() {
        return commissions;
    }

    public void setCommissions(BigDecimal commissions) {
        this.commissions = commissions;
    }

    public BigDecimal getNetPayable() {
        return netPayable;
    }

    public void setNetPayable(BigDecimal netPayable) {
        this.netPayable = netPayable;
    }

    public String getDiscrepanciesJson() {
        return discrepanciesJson;
    }

    public void setDiscrepanciesJson(String discrepanciesJson) {
        this.discrepanciesJson = discrepanciesJson;
    }

    public LocalDateTime getGeneratedAt() {
        return generatedAt;
    }

    public void setGeneratedAt(LocalDateTime generatedAt) {
        this.generatedAt = generatedAt;
    }

    public CarrierSettlementStatus getStatus() {
        return status;
    }

    public void setStatus(CarrierSettlementStatus status) {
        this.status = status;
    }
}