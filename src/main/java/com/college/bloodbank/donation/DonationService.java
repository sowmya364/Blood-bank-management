package com.college.bloodbank.donation;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.college.bloodbank.bloodgroup.BloodGroupRepository;
import com.college.bloodbank.donation.dto.DonationCreateRequest;
import com.college.bloodbank.donation.dto.DonationDecisionRequest;
import com.college.bloodbank.donation.dto.DonationResponse;
import com.college.bloodbank.donor.Donor;
import com.college.bloodbank.donor.DonorRepository;
import com.college.bloodbank.exception.BadRequestException;
import com.college.bloodbank.exception.ResourceNotFoundException;
import com.college.bloodbank.inventory.InventoryService;
import com.college.bloodbank.shared.DonationStatus;

@Service
public class DonationService {

    private final DonationRepository donationRepository;
    private final DonorRepository donorRepository;
    private final BloodGroupRepository bloodGroupRepository;
    private final InventoryService inventoryService;

    public DonationService(DonationRepository donationRepository, DonorRepository donorRepository,
            BloodGroupRepository bloodGroupRepository, InventoryService inventoryService) {
        this.donationRepository = donationRepository;
        this.donorRepository = donorRepository;
        this.bloodGroupRepository = bloodGroupRepository;
        this.inventoryService = inventoryService;
    }

    @Transactional
    public DonationResponse create(String email, DonationCreateRequest request) {
        Donor donor = donorRepository.findByUserEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Donor profile not found"));

        Donation donation = new Donation();
        donation.setDonor(donor);
        donation.setBloodGroup(bloodGroupRepository.findById(request.bloodGroup())
                .orElseThrow(() -> new BadRequestException("Select a valid blood group")));
        donation.setUnits(request.units());
        donation.setDonationDate(request.donationDate());
        donation.setNotes(request.notes());
        donation.setStatus(DonationStatus.PENDING);
        return toResponse(donationRepository.save(donation));
    }

    @Transactional(readOnly = true)
    public List<DonationResponse> myDonations(String email) {
        Donor donor = donorRepository.findByUserEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Donor profile not found"));
        return donationRepository.findByDonorUserIdOrderByDonationDateDesc(donor.getUser().getId())
                .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<DonationResponse> allDonations() {
        return donationRepository.findAllByOrderByIdDesc().stream().map(this::toResponse).toList();
    }

    @Transactional
    public DonationResponse decide(Long id, DonationDecisionRequest request) {
        Donation donation = donationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Donation record not found"));
        if (donation.getStatus() != DonationStatus.PENDING) {
            throw new BadRequestException("This donation has already been reviewed");
        }
        if (request.status() == DonationStatus.APPROVED) {
            inventoryService.addUnits(donation.getBloodGroup().getCode(), donation.getUnits());
        }
        donation.setStatus(request.status());
        if (request.notes() != null && !request.notes().isBlank()) {
            donation.setNotes(request.notes());
        }
        return toResponse(donationRepository.save(donation));
    }

    private DonationResponse toResponse(Donation donation) {
        return new DonationResponse(
                donation.getId(),
                donation.getDonor().getFullName(),
                donation.getDonor().getUser().getEmail(),
                donation.getBloodGroup().getCode(),
                donation.getUnits(),
                donation.getDonationDate(),
                donation.getStatus().name(),
                donation.getNotes());
    }
}
