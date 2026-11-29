package com.college.bloodbank.donor.dto;

import java.time.LocalDate;

public record DonorResponse(
        Long id,
        String fullName,
        String email,
        String phone,
        String address,
        String city,
        String bloodGroup,
        LocalDate dateOfBirth,
        boolean available
) {
}
