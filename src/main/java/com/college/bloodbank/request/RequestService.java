package com.college.bloodbank.request;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.college.bloodbank.bloodgroup.BloodGroupRepository;
import com.college.bloodbank.exception.BadRequestException;
import com.college.bloodbank.exception.ResourceNotFoundException;
import com.college.bloodbank.hospital.Hospital;
import com.college.bloodbank.hospital.HospitalRepository;
import com.college.bloodbank.inventory.InventoryService;
import com.college.bloodbank.request.dto.BloodRequestCreateRequest;
import com.college.bloodbank.request.dto.BloodRequestResponse;
import com.college.bloodbank.request.dto.RequestDecisionRequest;
import com.college.bloodbank.shared.RequestStatus;
import com.college.bloodbank.shared.Urgency;
import com.college.bloodbank.user.User;
import com.college.bloodbank.user.UserRepository;

@Service
public class RequestService {

    private final BloodRequestRepository requestRepository;
    private final HospitalRepository hospitalRepository;
    private final BloodGroupRepository bloodGroupRepository;
    private final UserRepository userRepository;
    private final InventoryService inventoryService;

    public RequestService(BloodRequestRepository requestRepository, HospitalRepository hospitalRepository,
            BloodGroupRepository bloodGroupRepository, UserRepository userRepository,
            InventoryService inventoryService) {
        this.requestRepository = requestRepository;
        this.hospitalRepository = hospitalRepository;
        this.bloodGroupRepository = bloodGroupRepository;
        this.userRepository = userRepository;
        this.inventoryService = inventoryService;
    }

    @Transactional
    public BloodRequestResponse create(String email, BloodRequestCreateRequest request) {
        Hospital hospital = hospitalRepository.findByUserEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Hospital profile not found"));

        BloodRequest bloodRequest = new BloodRequest();
        bloodRequest.setHospital(hospital);
        bloodRequest.setBloodGroup(bloodGroupRepository.findById(request.bloodGroup())
                .orElseThrow(() -> new BadRequestException("Select a valid blood group")));
        bloodRequest.setUnits(request.units());
        bloodRequest.setUrgency(Urgency.valueOf(request.urgency()));
        bloodRequest.setStatus(RequestStatus.PENDING);
        return toResponse(requestRepository.save(bloodRequest));
    }

    @Transactional(readOnly = true)
    public List<BloodRequestResponse> myRequests(String email) {
        Hospital hospital = hospitalRepository.findByUserEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Hospital profile not found"));
        return requestRepository.findByHospitalUserIdOrderByIdDesc(hospital.getUser().getId())
                .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<BloodRequestResponse> allRequests() {
        return requestRepository.findAllByOrderByIdDesc().stream().map(this::toResponse).toList();
    }

    @Transactional
    public BloodRequestResponse decide(Long id, RequestDecisionRequest request, String reviewerEmail) {
        BloodRequest bloodRequest = requestRepository.findForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Blood request not found"));
        if (bloodRequest.getStatus() != RequestStatus.PENDING) {
            throw new BadRequestException("This request has already been reviewed");
        }

        String code = bloodRequest.getBloodGroup().getCode();
        if (request.status() == RequestStatus.APPROVED) {
            boolean stockAvailable = inventoryService.deductIfAvailable(code, bloodRequest.getUnits());
            if (stockAvailable) {
                bloodRequest.setStatus(RequestStatus.APPROVED);
                bloodRequest.setApprovedAt(LocalDateTime.now());
            } else {
                bloodRequest.setStatus(RequestStatus.REJECTED);
                bloodRequest.setRemarks("Rejected automatically: insufficient stock");
            }
        } else {
            bloodRequest.setStatus(RequestStatus.REJECTED);
            bloodRequest.setRemarks(request.remarks());
        }

        User reviewer = userRepository.findByEmail(reviewerEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Reviewer account not found"));
        bloodRequest.setReviewedBy(reviewer);
        return toResponse(requestRepository.save(bloodRequest));
    }

    private BloodRequestResponse toResponse(BloodRequest request) {
        return new BloodRequestResponse(
                request.getId(),
                request.getHospital().getName(),
                request.getBloodGroup().getCode(),
                request.getUnits(),
                request.getUrgency(),
                request.getStatus(),
                request.getRequestDate(),
                request.getRemarks());
    }
}
