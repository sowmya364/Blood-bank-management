package com.college.bloodbank.hospital;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.college.bloodbank.hospital.dto.HospitalResponse;
import com.college.bloodbank.inventory.InventoryService;
import com.college.bloodbank.inventory.dto.InventoryResponse;
import com.college.bloodbank.request.RequestService;
import com.college.bloodbank.request.dto.BloodRequestCreateRequest;
import com.college.bloodbank.request.dto.BloodRequestResponse;
import com.college.bloodbank.security.SecurityUtils;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/hospital")
public class HospitalController {

    private final HospitalService hospitalService;
    private final InventoryService inventoryService;
    private final RequestService requestService;

    public HospitalController(HospitalService hospitalService, InventoryService inventoryService,
            RequestService requestService) {
        this.hospitalService = hospitalService;
        this.inventoryService = inventoryService;
        this.requestService = requestService;
    }

    @GetMapping("/profile")
    public HospitalResponse profile() {
        return hospitalService.getProfile(SecurityUtils.currentEmail());
    }

    @GetMapping("/inventory")
    public List<InventoryResponse> search(@RequestParam(required = false) String bloodGroup) {
        if (bloodGroup == null || bloodGroup.isBlank()) {
            return inventoryService.listAll();
        }
        return List.of(inventoryService.get(bloodGroup.trim().toUpperCase()));
    }

    @PostMapping("/requests")
    public BloodRequestResponse createRequest(@Valid @RequestBody BloodRequestCreateRequest request) {
        return requestService.create(SecurityUtils.currentEmail(), request);
    }

    @GetMapping("/requests")
    public List<BloodRequestResponse> myRequests() {
        return requestService.myRequests(SecurityUtils.currentEmail());
    }
}
