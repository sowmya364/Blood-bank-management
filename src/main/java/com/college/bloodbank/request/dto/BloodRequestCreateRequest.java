package com.college.bloodbank.request.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record BloodRequestCreateRequest(
        @NotBlank(message = "Blood group is required")
        @Pattern(regexp = "A\\+|A-|B\\+|B-|AB\\+|AB-|O\\+|O-", message = "Invalid blood group") String bloodGroup,
        @Min(value = 1, message = "Units must be at least 1") int units,
        @NotBlank(message = "Urgency is required")
        @Pattern(regexp = "NORMAL|URGENT", message = "Urgency must be NORMAL or URGENT") String urgency
) {
}
