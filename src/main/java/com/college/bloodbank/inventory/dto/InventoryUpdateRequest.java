package com.college.bloodbank.inventory.dto;

import jakarta.validation.constraints.Min;

public record InventoryUpdateRequest(
        @Min(value = 0, message = "Units cannot be negative") int units
) {
}
