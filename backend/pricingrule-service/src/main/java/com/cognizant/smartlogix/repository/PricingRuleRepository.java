package com.cognizant.smartlogix.repository;

import com.cognizant.smartlogix.model.PricingRule;
import com.cognizant.smartlogix.model.data.PricingRuleStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface PricingRuleRepository extends JpaRepository<PricingRule, Long> {

    /**
     * Finds active pricing rules based on a specific timeframe and sorts by priority.
     * The method name must match the Service call exactly for JPA to generate the query.
     */
    List<PricingRule> findByStatusAndEffectiveFromBeforeAndEffectiveToAfterOrderByPriorityDesc(
            PricingRuleStatus status,
            LocalDate effectiveFrom,
            LocalDate effectiveTo
    );
}


