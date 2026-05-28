package com.cognizant.smartlogix.dto.Manager;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/**
 * Request body sent by a merchant when approving or rejecting a customer order.
 *
 * decision: "APPROVE" → transitions to MERCHANT_APPROVED
 *           "REJECT"  → transitions to REJECTED
 */
public record MerchantDecisionRequest(

        @NotBlank(message = "Decision is required")
        @Pattern(regexp = "APPROVE|REJECT", message = "Decision must be APPROVE or REJECT")
        String decision,

        /** Optional free-text reason (stored in logs; useful for rejections). */
        String remarks
) {}
