package com.college.bloodbank.donation;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface DonationRepository extends JpaRepository<Donation, Long> {

    List<Donation> findByDonorUserIdOrderByDonationDateDesc(Long userId);

    List<Donation> findAllByOrderByIdDesc();
}
