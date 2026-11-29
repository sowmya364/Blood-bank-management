package com.college.bloodbank.donor;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface DonorRepository extends JpaRepository<Donor, Long> {

    Optional<Donor> findByUserEmail(String email);

    List<Donor> findAllByOrderByIdDesc();
}
