package com.college.bloodbank.donor;

import java.time.LocalDate;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.college.bloodbank.bloodgroup.BloodGroupRepository;
import com.college.bloodbank.donor.dto.AvailabilityRequest;
import com.college.bloodbank.donor.dto.DonorResponse;
import com.college.bloodbank.donor.dto.ProfileUpdateRequest;
import com.college.bloodbank.exception.BadRequestException;
import com.college.bloodbank.exception.ResourceNotFoundException;
import com.college.bloodbank.user.UserRepository;

@Service
public class DonorService {

    private final DonorRepository donorRepository;
    private final BloodGroupRepository bloodGroupRepository;
    private final UserRepository userRepository;

    public DonorService(DonorRepository donorRepository, BloodGroupRepository bloodGroupRepository,
            UserRepository userRepository) {
        this.donorRepository = donorRepository;
        this.bloodGroupRepository = bloodGroupRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public DonorResponse getProfile(String email) {
        return toResponse(findByEmail(email));
    }

    @Transactional
    public DonorResponse updateProfile(String email, ProfileUpdateRequest request) {
        Donor donor = findByEmail(email);
        applyProfile(donor, request);
        return toResponse(donorRepository.save(donor));
    }

    @Transactional
    public DonorResponse setAvailability(String email, AvailabilityRequest request) {
        Donor donor = findByEmail(email);
        donor.setAvailable(Boolean.TRUE.equals(request.available()));
        return toResponse(donorRepository.save(donor));
    }

    @Transactional(readOnly = true)
    public List<DonorResponse> listAll() {
        return donorRepository.findAllByOrderByIdDesc().stream().map(this::toResponse).toList();
    }

    @Transactional
    public DonorResponse update(Long id, ProfileUpdateRequest request) {
        Donor donor = donorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Donor not found"));
        applyProfile(donor, request);
        return toResponse(donorRepository.save(donor));
    }

    @Transactional
    public void delete(Long id) {
        Donor donor = donorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Donor not found"));
        userRepository.delete(donor.getUser());
    }

    private void applyProfile(Donor donor, ProfileUpdateRequest request) {
        donor.setFullName(request.fullName());
        donor.setPhone(request.phone());
        donor.setAddress(request.address());
        donor.setCity(request.city());
        donor.setBloodGroup(bloodGroupRepository.findById(request.bloodGroup())
                .orElseThrow(() -> new BadRequestException("Select a valid blood group")));
        LocalDate dob = request.dateOfBirth();
        donor.setDateOfBirth(dob);
    }

    private Donor findByEmail(String email) {
        return donorRepository.findByUserEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Donor profile not found"));
    }

    private DonorResponse toResponse(Donor donor) {
        return new DonorResponse(
                donor.getId(),
                donor.getFullName(),
                donor.getUser().getEmail(),
                donor.getPhone(),
                donor.getAddress(),
                donor.getCity(),
                donor.getBloodGroup().getCode(),
                donor.getDateOfBirth(),
                donor.isAvailable());
    }
}
