package com.college.bloodbank.inventory.dto;

import java.time.LocalDateTime;

public record InventoryResponse(
        String bloodGroup,
        String name,
        int unitsAvailable,
        LocalDateTime updatedAt
) {
}
