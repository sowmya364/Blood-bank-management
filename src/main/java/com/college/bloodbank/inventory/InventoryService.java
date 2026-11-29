package com.college.bloodbank.inventory;

import java.util.Comparator;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.college.bloodbank.exception.BadRequestException;
import com.college.bloodbank.exception.ResourceNotFoundException;
import com.college.bloodbank.inventory.dto.InventoryResponse;

@Service
public class InventoryService {

    private final BloodInventoryRepository inventoryRepository;

    public InventoryService(BloodInventoryRepository inventoryRepository) {
        this.inventoryRepository = inventoryRepository;
    }

    public List<InventoryResponse> listAll() {
        return inventoryRepository.findAllWithGroup().stream()
                .sorted(Comparator.comparingInt(item -> item.getBloodGroup().getSortOrder()))
                .map(this::toResponse)
                .toList();
    }

    public InventoryResponse get(String code) {
        return toResponse(findByCode(code));
    }

    @Transactional
    public InventoryResponse update(String code, int units) {
        BloodInventory item = findByCode(code);
        item.setUnitsAvailable(units);
        return toResponse(inventoryRepository.save(item));
    }

    @Transactional
    public void addUnits(String code, int units) {
        BloodInventory item = inventoryRepository.findForUpdate(code)
                .orElseThrow(() -> new ResourceNotFoundException("No inventory row for blood group " + code));
        item.setUnitsAvailable(item.getUnitsAvailable() + units);
        inventoryRepository.save(item);
    }

    @Transactional
    public boolean deductIfAvailable(String code, int units) {
        BloodInventory item = inventoryRepository.findForUpdate(code)
                .orElseThrow(() -> new ResourceNotFoundException("No inventory row for blood group " + code));
        if (item.getUnitsAvailable() < units) {
            return false;
        }
        item.setUnitsAvailable(item.getUnitsAvailable() - units);
        inventoryRepository.save(item);
        return true;
    }

    private BloodInventory findByCode(String code) {
        if (code == null || code.isBlank()) {
            throw new BadRequestException("Blood group is required");
        }
        return inventoryRepository.findByGroupCode(code)
                .orElseThrow(() -> new ResourceNotFoundException("No inventory row for blood group " + code));
    }

    private InventoryResponse toResponse(BloodInventory item) {
        return new InventoryResponse(
                item.getBloodGroup().getCode(),
                item.getBloodGroup().getName(),
                item.getUnitsAvailable(),
                item.getUpdatedAt());
    }
}
