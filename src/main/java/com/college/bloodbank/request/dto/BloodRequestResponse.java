package com.college.bloodbank.request.dto;

import java.time.LocalDateTime;

import com.college.bloodbank.shared.RequestStatus;
import com.college.bloodbank.shared.Urgency;

public record BloodRequestResponse(
        Long id,
        String hospitalName,
        String bloodGroup,
        int units,
        Urgency urgency,
        RequestStatus status,
        LocalDateTime requestDate,
        String remarks
) {
}
