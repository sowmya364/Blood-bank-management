package com.college.bloodbank.config;

import java.util.Map;
import java.util.UUID;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.college.bloodbank.shared.Role;
import com.college.bloodbank.user.User;
import com.college.bloodbank.user.UserRepository;

@Component
public class DataSeeder implements ApplicationRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (userRepository.existsByRole(Role.ADMIN)) {
            return;
        }

        Map<String, String> env = System.getenv();
        String email = env.getOrDefault("ADMIN_EMAIL", "admin@bloodbank.local");
        if (userRepository.existsByEmail(email)) {
            email = "admin+" + UUID.randomUUID().toString().substring(0, 8) + "@bloodbank.local";
        }

        String password = env.get("ADMIN_PASSWORD");
        boolean generated = password == null || password.isBlank();
        if (generated) {
            password = UUID.randomUUID().toString();
        }

        User admin = new User();
        admin.setEmail(email);
        admin.setPasswordHash(passwordEncoder.encode(password));
        admin.setRole(Role.ADMIN);
        admin.setEnabled(true);
        userRepository.save(admin);

        System.out.println("Admin account created: " + email);
        if (generated) {
            System.out.println("GENERATED ADMIN PASSWORD (save this now): " + password);
        }
    }
}
