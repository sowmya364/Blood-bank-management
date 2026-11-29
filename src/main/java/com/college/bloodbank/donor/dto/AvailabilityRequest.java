package com.college.bloodbank.donor.dto;

import jakarta.validation.constraints.NotNull;

public record AvailabilityRequest(@NotNull(message = "Availability is required") Boolean available) {
}
