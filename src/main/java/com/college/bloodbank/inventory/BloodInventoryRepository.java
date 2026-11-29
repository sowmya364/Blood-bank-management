package com.college.bloodbank.inventory;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

public interface BloodInventoryRepository extends JpaRepository<BloodInventory, Long> {

    @Query("select i from BloodInventory i join fetch i.bloodGroup")
    List<BloodInventory> findAllWithGroup();

    @Query("select i from BloodInventory i join fetch i.bloodGroup where i.bloodGroup.code = :code")
    Optional<BloodInventory> findByGroupCode(@Param("code") String code);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select i from BloodInventory i join fetch i.bloodGroup where i.bloodGroup.code = :code")
    Optional<BloodInventory> findForUpdate(@Param("code") String code);
}
