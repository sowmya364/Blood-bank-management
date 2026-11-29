package com.college.bloodbank.hospital.dto;

import jakarta.validation.constraints.NotBlank;

public record HospitalUpdateRequest(
        @NotBlank(message = "Hospital name is required") String name,
        @NotBlank(message = "License number is required") String licenseNumber,
        @NotBlank(message = "Address is required") String address,
        @NotBlank(message = "City is required") String city,
        @NotBlank(message = "Contact person is required") String contactPerson,
        @NotBlank(message = "Phone is required") String phone
) {
}
