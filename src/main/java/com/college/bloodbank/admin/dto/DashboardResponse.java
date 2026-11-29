package com.college.bloodbank.admin.dto;

public record DashboardResponse(
        long totalDonors,
        long totalHospitals,
        long pendingRequests,
        long approvedRequests,
        long totalDonations,
        int totalBloodUnits
) {
}
