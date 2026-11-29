package com.college.bloodbank.donation.dto;

import java.time.LocalDate;

public record DonationResponse(
        Long id,
        String donorName,
        String email,
        String bloodGroup,
        int units,
        LocalDate donationDate,
        String status,
        String notes
) {
}
