package com.college.bloodbank.bloodgroup;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.college.bloodbank.bloodgroup.dto.BloodGroupResponse;

@RestController
@RequestMapping("/api/public")
public class PublicController {

    private final BloodGroupRepository bloodGroupRepository;

    public PublicController(BloodGroupRepository bloodGroupRepository) {
        this.bloodGroupRepository = bloodGroupRepository;
    }

    @GetMapping("/blood-groups")
    public List<BloodGroupResponse> bloodGroups() {
        return bloodGroupRepository.findAllByOrderBySortOrderAsc().stream()
                .map(group -> new BloodGroupResponse(group.getCode(), group.getName()))
                .toList();
    }
}
