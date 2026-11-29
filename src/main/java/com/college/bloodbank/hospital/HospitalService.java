package com.college.bloodbank.hospital;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.college.bloodbank.exception.DuplicateResourceException;
import com.college.bloodbank.exception.ResourceNotFoundException;
import com.college.bloodbank.hospital.dto.HospitalResponse;
import com.college.bloodbank.hospital.dto.HospitalUpdateRequest;
import com.college.bloodbank.user.UserRepository;

@Service
public class HospitalService {

    private final HospitalRepository hospitalRepository;
    private final UserRepository userRepository;

    public HospitalService(HospitalRepository hospitalRepository, UserRepository userRepository) {
        this.hospitalRepository = hospitalRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public HospitalResponse getProfile(String email) {
        return toResponse(findByEmail(email));
    }

    @Transactional(readOnly = true)
    public List<HospitalResponse> listAll() {
        return hospitalRepository.findAllByOrderByIdDesc().stream().map(this::toResponse).toList();
    }

    @Transactional
    public HospitalResponse update(Long id, HospitalUpdateRequest request) {
        Hospital hospital = hospitalRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Hospital not found"));
        hospitalRepository.findByLicenseNumber(request.licenseNumber())
                .filter(other -> !other.getId().equals(id))
                .ifPresent(other -> {
                    throw new DuplicateResourceException("Hospital license number already registered");
                });
        hospital.setName(request.name());
        hospital.setLicenseNumber(request.licenseNumber());
        hospital.setAddress(request.address());
        hospital.setCity(request.city());
        hospital.setContactPerson(request.contactPerson());
        hospital.setPhone(request.phone());
        return toResponse(hospitalRepository.save(hospital));
    }

    @Transactional
    public void delete(Long id) {
        Hospital hospital = hospitalRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Hospital not found"));
        userRepository.delete(hospital.getUser());
    }

    private Hospital findByEmail(String email) {
        return hospitalRepository.findByUserEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Hospital profile not found"));
    }

    private HospitalResponse toResponse(Hospital hospital) {
        return new HospitalResponse(
                hospital.getId(),
                hospital.getName(),
                hospital.getLicenseNumber(),
                hospital.getAddress(),
                hospital.getCity(),
                hospital.getContactPerson(),
                hospital.getPhone(),
                hospital.getUser().getEmail());
    }
}
