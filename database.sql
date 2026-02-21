-- PARTNERS
CREATE TABLE partners (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100),
    city VARCHAR(100),
    rating DECIMAL(3,2) DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- BOOKINGS
CREATE TABLE bookings (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    partner_id BIGINT,
    customer_id BIGINT,
    slot_start DATETIME,
    slot_end DATETIME,
    status ENUM('pending','confirmed','cancelled') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY uniq_partner_slot (partner_id, slot_start),
    INDEX idx_partner_status (partner_id, status),
    INDEX idx_slot (slot_start),

    FOREIGN KEY (partner_id) REFERENCES partners(id)
);

-- PAYMENTS
CREATE TABLE payments (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    booking_id BIGINT,
    amount DECIMAL(10,2),
    status ENUM('pending','success','failed','refunded') DEFAULT 'pending',
    gateway_event_id VARCHAR(150) UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (booking_id) REFERENCES bookings(id)
);

-- WEBHOOK EVENTS (IDEMPOTENCY)
CREATE TABLE webhook_events (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    gateway_event_id VARCHAR(150) UNIQUE,
    payload JSON,
    processed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);