-- Blood Bank Management System - normalized MySQL schema (7 tables, 3NF)
-- Executed automatically by Spring SQL initialization at startup.

CREATE TABLE IF NOT EXISTS blood_groups (
    code       CHAR(3)      NOT NULL,
    name       VARCHAR(20)  NOT NULL,
    sort_order INT          NOT NULL,
    PRIMARY KEY (code)
) ENGINE=InnoDB;

INSERT IGNORE INTO blood_groups (code, name, sort_order) VALUES
    ('A+',  'A Positive',  1),
    ('A-',  'A Negative',  2),
    ('B+',  'B Positive',  3),
    ('B-',  'B Negative',  4),
    ('AB+', 'AB Positive', 5),
    ('AB-', 'AB Negative', 6),
    ('O+',  'O Positive',  7),
    ('O-',  'O Negative',  8);

CREATE TABLE IF NOT EXISTS users (
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    email         VARCHAR(120) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role          ENUM('ADMIN','DONOR','HOSPITAL') NOT NULL,
    enabled       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_users_email (email),
    KEY idx_users_role (role)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS donors (
    id           BIGINT       NOT NULL AUTO_INCREMENT,
    user_id      BIGINT       NOT NULL,
    full_name    VARCHAR(120) NOT NULL,
    phone        VARCHAR(20)  NOT NULL,
    address      VARCHAR(255) NOT NULL,
    city         VARCHAR(80)  NOT NULL,
    blood_group  CHAR(3)      NOT NULL,
    date_of_birth DATE        NULL,
    is_available BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_donors_user (user_id),
    KEY idx_donors_blood_group (blood_group),
    CONSTRAINT fk_donors_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_donors_blood_group FOREIGN KEY (blood_group) REFERENCES blood_groups (code)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS hospitals (
    id             BIGINT       NOT NULL AUTO_INCREMENT,
    user_id        BIGINT       NOT NULL,
    name           VARCHAR(150) NOT NULL,
    license_number VARCHAR(50)  NOT NULL,
    address        VARCHAR(255) NOT NULL,
    city           VARCHAR(80)  NOT NULL,
    contact_person VARCHAR(120) NOT NULL,
    phone          VARCHAR(20)  NOT NULL,
    created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_hospitals_user (user_id),
    UNIQUE KEY uk_hospitals_license (license_number),
    CONSTRAINT fk_hospitals_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS blood_inventory (
    id              BIGINT      NOT NULL AUTO_INCREMENT,
    blood_group     CHAR(3)     NOT NULL,
    units_available INT         NOT NULL DEFAULT 0,
    updated_at      DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_inventory_blood_group (blood_group),
    CONSTRAINT chk_inventory_units CHECK (units_available >= 0),
    CONSTRAINT fk_inventory_blood_group FOREIGN KEY (blood_group) REFERENCES blood_groups (code)
) ENGINE=InnoDB;

INSERT IGNORE INTO blood_inventory (blood_group, units_available)
SELECT code, 0 FROM blood_groups;

CREATE TABLE IF NOT EXISTS donations (
    id            BIGINT      NOT NULL AUTO_INCREMENT,
    donor_id      BIGINT      NOT NULL,
    blood_group   CHAR(3)     NOT NULL,
    units         INT         NOT NULL,
    donation_date DATE        NOT NULL,
    status        ENUM('PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'PENDING',
    notes         VARCHAR(255) NULL,
    created_at    DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_donations_donor (donor_id),
    KEY idx_donations_status (status),
    KEY idx_donations_group (blood_group),
    CONSTRAINT chk_donation_units CHECK (units > 0),
    CONSTRAINT fk_donations_donor FOREIGN KEY (donor_id) REFERENCES donors (id) ON DELETE CASCADE,
    CONSTRAINT fk_donations_blood_group FOREIGN KEY (blood_group) REFERENCES blood_groups (code)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS blood_requests (
    id            BIGINT      NOT NULL AUTO_INCREMENT,
    hospital_id   BIGINT      NOT NULL,
    blood_group   CHAR(3)     NOT NULL,
    units         INT         NOT NULL,
    urgency       ENUM('NORMAL','URGENT') NOT NULL DEFAULT 'NORMAL',
    status        ENUM('PENDING','APPROVED','REJECTED','FULFILLED') NOT NULL DEFAULT 'PENDING',
    request_date  DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    approved_at   DATETIME    NULL,
    remarks       VARCHAR(255) NULL,
    reviewed_by   BIGINT      NULL,
    PRIMARY KEY (id),
    KEY idx_requests_hospital (hospital_id),
    KEY idx_requests_status (status),
    KEY idx_requests_group (blood_group),
    KEY idx_requests_reviewer (reviewed_by),
    CONSTRAINT chk_request_units CHECK (units > 0),
    CONSTRAINT fk_requests_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals (id) ON DELETE CASCADE,
    CONSTRAINT fk_requests_blood_group FOREIGN KEY (blood_group) REFERENCES blood_groups (code),
    CONSTRAINT fk_requests_reviewer FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB;
