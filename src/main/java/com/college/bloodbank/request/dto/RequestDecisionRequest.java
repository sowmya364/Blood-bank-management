package com.college.bloodbank.request.dto;

import com.college.bloodbank.shared.RequestStatus;

import jakarta.validation.constraints.NotNull;

public record RequestDecisionRequest(
        @NotNull(message = "Decision is required") RequestStatus status,
        String remarks
) {
}
