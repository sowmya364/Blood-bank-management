package com.college.bloodbank.donation.dto;

import com.college.bloodbank.shared.DonationStatus;

import jakarta.validation.constraints.NotNull;

public record DonationDecisionRequest(
        @NotNull(message = "Decision is required") DonationStatus status,
        String notes
) {
}
