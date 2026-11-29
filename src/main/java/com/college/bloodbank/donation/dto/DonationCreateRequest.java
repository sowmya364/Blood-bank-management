package com.college.bloodbank.donation.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record DonationCreateRequest(
        @NotBlank(message = "Blood group is required")
        @Pattern(regexp = "A\\+|A-|B\\+|B-|AB\\+|AB-|O\\+|O-", message = "Invalid blood group") String bloodGroup,
        @Min(value = 1, message = "Units must be at least 1") int units,
        @NotNull(message = "Donation date is required") LocalDate donationDate,
        String notes
) {
}
