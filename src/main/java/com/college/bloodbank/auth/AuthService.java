package com.college.bloodbank.auth;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.college.bloodbank.auth.dto.AuthResponse;
import com.college.bloodbank.auth.dto.LoginRequest;
import com.college.bloodbank.auth.dto.RegisterDonorRequest;
import com.college.bloodbank.auth.dto.RegisterHospitalRequest;
import com.college.bloodbank.bloodgroup.BloodGroup;
import com.college.bloodbank.bloodgroup.BloodGroupRepository;
import com.college.bloodbank.donor.Donor;
import com.college.bloodbank.donor.DonorRepository;
import com.college.bloodbank.exception.BadRequestException;
import com.college.bloodbank.exception.DuplicateResourceException;
import com.college.bloodbank.exception.ResourceNotFoundException;
import com.college.bloodbank.hospital.Hospital;
import com.college.bloodbank.hospital.HospitalRepository;
import com.college.bloodbank.shared.Role;
import com.college.bloodbank.user.User;
import com.college.bloodbank.user.UserRepository;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final DonorRepository donorRepository;
    private final HospitalRepository hospitalRepository;
    private final BloodGroupRepository bloodGroupRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContextRepository = new HttpSessionSecurityContextRepository();

    public AuthService(UserRepository userRepository, DonorRepository donorRepository,
            HospitalRepository hospitalRepository, BloodGroupRepository bloodGroupRepository,
            PasswordEncoder passwordEncoder, AuthenticationManager authenticationManager) {
        this.userRepository = userRepository;
        this.donorRepository = donorRepository;
        this.hospitalRepository = hospitalRepository;
        this.bloodGroupRepository = bloodGroupRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
    }

    @Transactional
    public AuthResponse registerDonor(RegisterDonorRequest request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new DuplicateResourceException("An account with this email already exists");
        }
        BloodGroup group = bloodGroupRepository.findById(request.bloodGroup())
                .orElseThrow(() -> new BadRequestException("Select a valid blood group"));

        User user = newUser(request.email(), request.password(), Role.DONOR);
        userRepository.save(user);

        Donor donor = new Donor();
        donor.setUser(user);
        donor.setFullName(request.fullName());
        donor.setPhone(request.phone());
        donor.setAddress(request.address());
        donor.setCity(request.city());
        donor.setBloodGroup(group);
        donor.setDateOfBirth(request.dateOfBirth());
        donor.setAvailable(false);
        donorRepository.save(donor);

        return new AuthResponse(user.getEmail(), Role.DONOR.name(), "Donor registered successfully");
    }

    @Transactional
    public AuthResponse registerHospital(RegisterHospitalRequest request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new DuplicateResourceException("An account with this email already exists");
        }
        if (hospitalRepository.existsByLicenseNumber(request.licenseNumber())) {
            throw new DuplicateResourceException("Hospital license number already registered");
        }

        User user = newUser(request.email(), request.password(), Role.HOSPITAL);
        userRepository.save(user);

        Hospital hospital = new Hospital();
        hospital.setUser(user);
        hospital.setName(request.name());
        hospital.setLicenseNumber(request.licenseNumber());
        hospital.setAddress(request.address());
        hospital.setCity(request.city());
        hospital.setContactPerson(request.contactPerson());
        hospital.setPhone(request.phone());
        hospitalRepository.save(hospital);

        return new AuthResponse(user.getEmail(), Role.HOSPITAL.name(), "Hospital registered successfully");
    }

    public AuthResponse login(LoginRequest request, HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.email(), request.password()));
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, httpRequest, httpResponse);

        User user = userRepository.findByEmail(request.email())
                .orElseThrow(() -> new ResourceNotFoundException("Account not found"));
        return new AuthResponse(user.getEmail(), user.getRole().name(), "Login successful");
    }

    public void logout(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        SecurityContextHolder.clearContext();
    }

    public AuthResponse me(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found"));
        return new AuthResponse(user.getEmail(), user.getRole().name(), "Authenticated");
    }

    private User newUser(String email, String rawPassword, Role role) {
        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setRole(role);
        user.setEnabled(true);
        return user;
    }
}
