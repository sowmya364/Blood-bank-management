package com.college.bloodbank.auth.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterDonorRequest(
        @NotBlank(message = "Email is required") @Email(message = "Enter a valid email") String email,
        @NotBlank(message = "Password is required") @Size(min = 8, message = "Password must be at least 8 characters") String password,
        @NotBlank(message = "Full name is required") String fullName,
        @NotBlank(message = "Phone is required") String phone,
        @NotBlank(message = "Address is required") String address,
        @NotBlank(message = "City is required") String city,
        @NotBlank(message = "Blood group is required")
        @Pattern(regexp = "A\\+|A-|B\\+|B-|AB\\+|AB-|O\\+|O-", message = "Invalid blood group") String bloodGroup,
        LocalDate dateOfBirth
) {
}
