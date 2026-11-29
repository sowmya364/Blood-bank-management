package com.college.bloodbank.admin;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.college.bloodbank.admin.dto.DashboardResponse;
import com.college.bloodbank.donation.DonationRepository;
import com.college.bloodbank.donation.DonationService;
import com.college.bloodbank.donation.dto.DonationDecisionRequest;
import com.college.bloodbank.donation.dto.DonationResponse;
import com.college.bloodbank.donor.DonorService;
import com.college.bloodbank.donor.dto.DonorResponse;
import com.college.bloodbank.donor.dto.ProfileUpdateRequest;
import com.college.bloodbank.hospital.HospitalRepository;
import com.college.bloodbank.hospital.HospitalService;
import com.college.bloodbank.hospital.dto.HospitalResponse;
import com.college.bloodbank.hospital.dto.HospitalUpdateRequest;
import com.college.bloodbank.inventory.InventoryService;
import com.college.bloodbank.inventory.dto.InventoryResponse;
import com.college.bloodbank.inventory.dto.InventoryUpdateRequest;
import com.college.bloodbank.request.BloodRequestRepository;
import com.college.bloodbank.request.RequestService;
import com.college.bloodbank.request.dto.BloodRequestResponse;
import com.college.bloodbank.request.dto.RequestDecisionRequest;
import com.college.bloodbank.security.SecurityUtils;
import com.college.bloodbank.shared.RequestStatus;
import com.college.bloodbank.donor.DonorRepository;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final DonorRepository donorRepository;
    private final HospitalRepository hospitalRepository;
    private final DonationRepository donationRepository;
    private final BloodRequestRepository requestRepository;
    private final DonorService donorService;
    private final HospitalService hospitalService;
    private final InventoryService inventoryService;
    private final DonationService donationService;
    private final RequestService requestService;

    public AdminController(DonorRepository donorRepository, HospitalRepository hospitalRepository,
            DonationRepository donationRepository, BloodRequestRepository requestRepository,
            DonorService donorService, HospitalService hospitalService, InventoryService inventoryService,
            DonationService donationService, RequestService requestService) {
        this.donorRepository = donorRepository;
        this.hospitalRepository = hospitalRepository;
        this.donationRepository = donationRepository;
        this.requestRepository = requestRepository;
        this.donorService = donorService;
        this.hospitalService = hospitalService;
        this.inventoryService = inventoryService;
        this.donationService = donationService;
        this.requestService = requestService;
    }

    @GetMapping("/dashboard")
    public DashboardResponse dashboard() {
        int totalUnits = inventoryService.listAll().stream()
                .mapToInt(InventoryResponse::unitsAvailable).sum();
        return new DashboardResponse(
                donorRepository.count(),
                hospitalRepository.count(),
                requestRepository.countByStatus(RequestStatus.PENDING),
                requestRepository.countByStatus(RequestStatus.APPROVED),
                donationRepository.count(),
                totalUnits);
    }

    @GetMapping("/donors")
    public List<DonorResponse> donors() {
        return donorService.listAll();
    }

    @PutMapping("/donors/{id}")
    public DonorResponse updateDonor(@PathVariable Long id, @Valid @RequestBody ProfileUpdateRequest request) {
        return donorService.update(id, request);
    }

    @DeleteMapping("/donors/{id}")
    public ResponseEntity<Map<String, String>> deleteDonor(@PathVariable Long id) {
        donorService.delete(id);
        return ResponseEntity.ok(Map.of("message", "Donor deleted"));
    }

    @GetMapping("/hospitals")
    public List<HospitalResponse> hospitals() {
        return hospitalService.listAll();
    }

    @PutMapping("/hospitals/{id}")
    public HospitalResponse updateHospital(@PathVariable Long id, @Valid @RequestBody HospitalUpdateRequest request) {
        return hospitalService.update(id, request);
    }

    @DeleteMapping("/hospitals/{id}")
    public ResponseEntity<Map<String, String>> deleteHospital(@PathVariable Long id) {
        hospitalService.delete(id);
        return ResponseEntity.ok(Map.of("message", "Hospital deleted"));
    }

    @GetMapping("/inventory")
    public List<InventoryResponse> inventory() {
        return inventoryService.listAll();
    }

    @PutMapping("/inventory/{code}")
    public InventoryResponse updateInventory(@PathVariable String code,
            @Valid @RequestBody InventoryUpdateRequest request) {
        return inventoryService.update(code.trim().toUpperCase(), request.units());
    }

    @GetMapping("/requests")
    public List<BloodRequestResponse> requests() {
        return requestService.allRequests();
    }

    @PostMapping("/requests/{id}/decision")
    public BloodRequestResponse decideRequest(@PathVariable Long id,
            @Valid @RequestBody RequestDecisionRequest request) {
        return requestService.decide(id, request, SecurityUtils.currentEmail());
    }

    @GetMapping("/donations")
    public List<DonationResponse> donations() {
        return donationService.allDonations();
    }

    @PostMapping("/donations/{id}/decision")
    public DonationResponse decideDonation(@PathVariable Long id,
            @Valid @RequestBody DonationDecisionRequest request) {
        return donationService.decide(id, request);
    }
}
