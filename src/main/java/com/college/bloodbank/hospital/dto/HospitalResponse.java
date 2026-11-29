package com.college.bloodbank.hospital.dto;

public record HospitalResponse(
        Long id,
        String name,
        String licenseNumber,
        String address,
        String city,
        String contactPerson,
        String phone,
        String email
) {
}
