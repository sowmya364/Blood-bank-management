package com.college.bloodbank.donation;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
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
import com.college.bloodbank.donation.dto.DonationDecisionRequest;
import com.college.bloodbank.donor.Donor;
import com.college.bloodbank.donor.DonorRepository;
import com.college.bloodbank.exception.BadRequestException;
import com.college.bloodbank.inventory.InventoryService;
import com.college.bloodbank.shared.DonationStatus;
import com.college.bloodbank.user.User;

@ExtendWith(MockitoExtension.class)
class DonationServiceTest {

    @Mock private DonationRepository donationRepository;
    @Mock private DonorRepository donorRepository;
    @Mock private BloodGroupRepository bloodGroupRepository;
    @Mock private InventoryService inventoryService;

    @InjectMocks private DonationService service;

    private Donation pendingDonation(DonationStatus status) {
        User user = new User();
        user.setEmail("donor@example.com");
        Donor donor = new Donor();
        donor.setFullName("Test Donor");
        donor.setUser(user);

        Donation donation = new Donation();
        donation.setDonor(donor);
        donation.setBloodGroup(new BloodGroup("O-"));
        donation.setUnits(3);
        donation.setStatus(status);
        return donation;
    }

    @Test
    void decide_whenApproved_addsUnitsToInventory() {
        when(donationRepository.findById(1L)).thenReturn(Optional.of(pendingDonation(DonationStatus.PENDING)));
        when(donationRepository.save(any(Donation.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var result = service.decide(1L, new DonationDecisionRequest(DonationStatus.APPROVED, "Verified"));

        assertEquals("APPROVED", result.status());
        verify(inventoryService).addUnits("O-", 3);
    }

    @Test
    void decide_whenAlreadyReviewed_throwsBadRequest() {
        when(donationRepository.findById(1L)).thenReturn(Optional.of(pendingDonation(DonationStatus.APPROVED)));

        assertThrows(BadRequestException.class,
                () -> service.decide(1L, new DonationDecisionRequest(DonationStatus.REJECTED, null)));
        verify(inventoryService, never()).addUnits(any(), org.mockito.ArgumentMatchers.anyInt());
    }
}
