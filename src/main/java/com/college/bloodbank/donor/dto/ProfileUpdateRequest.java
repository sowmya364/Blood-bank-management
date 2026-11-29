package com.college.bloodbank.donor.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record ProfileUpdateRequest(
        @NotBlank(message = "Full name is required") String fullName,
        @NotBlank(message = "Phone is required") String phone,
        @NotBlank(message = "Address is required") String address,
        @NotBlank(message = "City is required") String city,
        @NotBlank(message = "Blood group is required")
        @Pattern(regexp = "A\\+|A-|B\\+|B-|AB\\+|AB-|O\\+|O-", message = "Invalid blood group") String bloodGroup,
        LocalDate dateOfBirth
) {
}
