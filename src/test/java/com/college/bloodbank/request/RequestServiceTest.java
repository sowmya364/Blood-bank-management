package com.college.bloodbank.request;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.college.bloodbank.bloodgroup.BloodGroup;
import com.college.bloodbank.bloodgroup.BloodGroupRepository;
import com.college.bloodbank.hospital.Hospital;
import com.college.bloodbank.hospital.HospitalRepository;
import com.college.bloodbank.inventory.InventoryService;
import com.college.bloodbank.request.dto.RequestDecisionRequest;
import com.college.bloodbank.shared.RequestStatus;
import com.college.bloodbank.user.User;
import com.college.bloodbank.user.UserRepository;

@ExtendWith(MockitoExtension.class)
class RequestServiceTest {

    @Mock private BloodRequestRepository requestRepository;
    @Mock private HospitalRepository hospitalRepository;
    @Mock private BloodGroupRepository bloodGroupRepository;
    @Mock private UserRepository userRepository;
    @Mock private InventoryService inventoryService;

    @InjectMocks private RequestService service;

    private BloodRequest pendingRequest() {
        Hospital hospital = new Hospital();
        hospital.setName("City Hospital");
        BloodGroup group = new BloodGroup("A+");

        BloodRequest request = new BloodRequest();
        request.setHospital(hospital);
        request.setBloodGroup(group);
        request.setUnits(2);
        request.setStatus(RequestStatus.PENDING);
        return request;
    }

    @Test
    void decide_whenStockAvailable_approvesAndDeducts() {
        when(requestRepository.findForUpdate(1L)).thenReturn(Optional.of(pendingRequest()));
        when(inventoryService.deductIfAvailable("A+", 2)).thenReturn(true);
        when(userRepository.findByEmail("admin@bloodbank.local")).thenReturn(Optional.of(new User()));
        when(requestRepository.save(any(BloodRequest.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var result = service.decide(1L, new RequestDecisionRequest(RequestStatus.APPROVED, null),
                "admin@bloodbank.local");

        assertEquals(RequestStatus.APPROVED, result.status());
        verify(inventoryService).deductIfAvailable("A+", 2);
    }

    @Test
    void decide_whenStockUnavailable_rejectsWithReason() {
        when(requestRepository.findForUpdate(1L)).thenReturn(Optional.of(pendingRequest()));
        when(inventoryService.deductIfAvailable("A+", 2)).thenReturn(false);
        when(userRepository.findByEmail("admin@bloodbank.local")).thenReturn(Optional.of(new User()));
        when(requestRepository.save(any(BloodRequest.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var result = service.decide(1L, new RequestDecisionRequest(RequestStatus.APPROVED, null),
                "admin@bloodbank.local");

        assertEquals(RequestStatus.REJECTED, result.status());
        assertEquals("Rejected automatically: insufficient stock", result.remarks());
    }
}
