-- MySQL 8.0.16 及以上。先选定独立的正式库或演示库，再执行本文件。
-- 所有业务表使用 InnoDB。账号、教学卡和取件流水均不在这里预置。
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS users (
    username VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    role ENUM('ADMIN','STAFF') NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    salt CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    verifier CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    iterations INT UNSIGNED NOT NULL DEFAULT 600000,
    display_name VARCHAR(24) NOT NULL DEFAULT '',
    account_version BIGINT UNSIGNED NOT NULL DEFAULT 1,
    CHECK (enabled IN (0,1)),
    CHECK (iterations BETWEEN 100000 AND 5000000)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 学号按字符串处理，保留前导零。允许只有运单、尚未绑卡的收件人。
CREATE TABLE IF NOT EXISTS students (
    student_no VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    card_uid VARCHAR(20) CHARACTER SET ascii COLLATE ascii_bin NULL UNIQUE,
    card_status ENUM('UNBOUND','ACTIVE','LOST') NOT NULL DEFAULT 'UNBOUND',
    bind_time DATETIME(3) NULL,
    bound_by VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin NULL,
    CHECK (student_no REGEXP '^[0-9]{1,32}$'),
    -- 135K-UL 输出的十位数字允许前导零，PC/SC 保留原规则。
    CONSTRAINT chk_students_card_uid CHECK (card_uid IS NULL OR card_uid REGEXP '^([0-9A-F]{8}|[0-9]{10}|[0-9A-F]{14}|[0-9A-F]{20})$'),
    CHECK ((card_status='UNBOUND' AND card_uid IS NULL)
        OR (card_status IN ('ACTIVE','LOST') AND card_uid IS NOT NULL))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 补卡后 students 中的 UID 会发生变化，原卡仍保留在挂失表中。
CREATE TABLE IF NOT EXISTS revoked_cards (
    card_uid VARCHAR(20) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    student_no VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    revoked_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    operator_name VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    FOREIGN KEY (student_no) REFERENCES students(student_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS waybills (
    tracking_no VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    student_no VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    carrier VARCHAR(40) NOT NULL,
    FOREIGN KEY (student_no) REFERENCES students(student_no),
    CHECK (CHAR_LENGTH(TRIM(carrier))>0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 初装与旧库升级共用这一段。初始 8 架各 3 层，可逐架扩展。
-- BEGIN RACK_SLOTS
CREATE TABLE IF NOT EXISTS rack_slots (
    shelf_no TINYINT UNSIGNED NOT NULL,
    level_no TINYINT UNSIGNED NOT NULL,
    PRIMARY KEY (shelf_no,level_no),
    CONSTRAINT chk_rack_slot_range CHECK (shelf_no BETWEEN 1 AND 99 AND level_no BETWEEN 1 AND 99)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO rack_slots(shelf_no,level_no) VALUES
    (1,1),(1,2),(1,3),(2,1),(2,2),(2,3),(3,1),(3,2),(3,3),(4,1),(4,2),(4,3),
    (5,1),(5,2),(5,3),(6,1),(6,2),(6,3),(7,1),(7,2),(7,3),(8,1),(8,2),(8,3)
    ON DUPLICATE KEY UPDATE level_no=level_no;
-- END RACK_SLOTS

-- 唯一索引约束的是完整取件码。出库置 NULL，已取包裹不再占用码。
-- 每次移库增加版本号，用于识别扫码后发生的移库，包括移走后再移回。
CREATE TABLE IF NOT EXISTS packages (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    tracking_no VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
    shelf_no TINYINT UNSIGNED NOT NULL,
    level_no TINYINT UNSIGNED NOT NULL,
    pickup_code VARCHAR(10) CHARACTER SET ascii COLLATE ascii_bin NULL UNIQUE,
    batch_no VARCHAR(32) NOT NULL,
    in_time DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    status ENUM('IN_STOCK','PICKED') NOT NULL DEFAULT 'IN_STOCK',
    operator_name VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    version BIGINT UNSIGNED NOT NULL DEFAULT 1,
    INDEX idx_stock_time(status,in_time),
    INDEX idx_stock_batch(status,batch_no,in_time),
    INDEX idx_zone(shelf_no,level_no,status),
    INDEX idx_in_time(in_time),
    FOREIGN KEY (tracking_no) REFERENCES waybills(tracking_no),
    CONSTRAINT fk_packages_slot FOREIGN KEY (shelf_no,level_no) REFERENCES rack_slots(shelf_no,level_no),
    CHECK (CHAR_LENGTH(TRIM(batch_no))>0),
    CONSTRAINT chk_packages_code CHECK ((status='IN_STOCK' AND pickup_code IS NOT NULL
            AND pickup_code REGEXP '^[1-9][0-9]?-[1-9][0-9]?-[0-9]{4}$'
            AND SUBSTRING_INDEX(pickup_code,'-',2)=CONCAT(shelf_no,'-',level_no))
        OR (status='PICKED' AND pickup_code IS NULL))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 一件最多一条生效流水。所有字段按出库当时的值留存，换卡后仍可追溯。
CREATE TABLE IF NOT EXISTS pickup_records (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    package_id BIGINT UNSIGNED NOT NULL UNIQUE,
    tracking_no VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
    carrier VARCHAR(40) NOT NULL,
    recipient_no VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    collector_no VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    card_uid VARCHAR(20) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    pickup_type ENUM('SELF','PROXY') NOT NULL,
    pickup_code VARCHAR(10) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    shelf_no TINYINT UNSIGNED NOT NULL,
    level_no TINYINT UNSIGNED NOT NULL,
    in_time DATETIME(3) NOT NULL,
    start_time DATETIME(3) NOT NULL,
    pickup_time DATETIME(3) NOT NULL,
    operator_name VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    duration_ms BIGINT UNSIGNED NOT NULL,
    operator_display_name VARCHAR(24) NOT NULL DEFAULT '',
    INDEX idx_pickup_time(pickup_time),
    INDEX idx_recipient(recipient_no,pickup_time),
    INDEX idx_collector(collector_no,pickup_time),
    FOREIGN KEY (package_id) REFERENCES packages(id),
    CHECK ((pickup_type='SELF' AND recipient_no=collector_no)
        OR (pickup_type='PROXY' AND recipient_no<>collector_no)),
    CHECK (pickup_time>=start_time AND pickup_time>=in_time),
    CHECK (TIMESTAMPDIFF(MICROSECOND,start_time,pickup_time)=duration_ms*1000)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS operation_logs (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    action VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    tracking_no VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT '',
    operator_name VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    detail VARCHAR(255) NOT NULL,
    INDEX idx_target(tracking_no,created_at),
    INDEX idx_action(action,created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
