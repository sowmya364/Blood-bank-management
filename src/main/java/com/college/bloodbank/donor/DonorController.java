package com.college.bloodbank.donor;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.college.bloodbank.donation.DonationService;
import com.college.bloodbank.donation.dto.DonationCreateRequest;
import com.college.bloodbank.donation.dto.DonationResponse;
import com.college.bloodbank.donor.dto.AvailabilityRequest;
import com.college.bloodbank.donor.dto.DonorResponse;
import com.college.bloodbank.donor.dto.ProfileUpdateRequest;
import com.college.bloodbank.security.SecurityUtils;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/donor")
public class DonorController {

    private final DonorService donorService;
    private final DonationService donationService;

    public DonorController(DonorService donorService, DonationService donationService) {
        this.donorService = donorService;
        this.donationService = donationService;
    }

    @GetMapping("/profile")
    public DonorResponse profile() {
        return donorService.getProfile(SecurityUtils.currentEmail());
    }

    @PutMapping("/profile")
    public DonorResponse updateProfile(@Valid @RequestBody ProfileUpdateRequest request) {
        return donorService.updateProfile(SecurityUtils.currentEmail(), request);
    }

    @PostMapping("/availability")
    public DonorResponse availability(@Valid @RequestBody AvailabilityRequest request) {
        return donorService.setAvailability(SecurityUtils.currentEmail(), request);
    }

    @PostMapping("/donations")
    public DonationResponse createDonation(@Valid @RequestBody DonationCreateRequest request) {
        return donationService.create(SecurityUtils.currentEmail(), request);
    }

    @GetMapping("/donations")
    public List<DonationResponse> myDonations() {
        return donationService.myDonations(SecurityUtils.currentEmail());
    }
}
