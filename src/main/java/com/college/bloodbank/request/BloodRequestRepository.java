package com.college.bloodbank.request;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.college.bloodbank.shared.RequestStatus;

import jakarta.persistence.LockModeType;

public interface BloodRequestRepository extends JpaRepository<BloodRequest, Long> {

    List<BloodRequest> findByHospitalUserIdOrderByIdDesc(Long userId);

    List<BloodRequest> findAllByOrderByIdDesc();

    List<BloodRequest> findByStatusOrderByIdDesc(RequestStatus status);

    long countByStatus(RequestStatus status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from BloodRequest r where r.id = :id")
    Optional<BloodRequest> findForUpdate(@Param("id") Long id);
}
