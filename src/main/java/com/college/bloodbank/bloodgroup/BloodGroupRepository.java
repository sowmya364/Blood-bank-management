package com.college.bloodbank.bloodgroup;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface BloodGroupRepository extends JpaRepository<BloodGroup, String> {

    List<BloodGroup> findAllByOrderBySortOrderAsc();
}
