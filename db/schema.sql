CREATE DATABASE IF NOT EXISTS inventory_app
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE inventory_app;

CREATE TABLE IF NOT EXISTS products (
  id         VARCHAR(36)  NOT NULL PRIMARY KEY,
  name       VARCHAR(255) NOT NULL,
  category   ENUM('Paper', 'Plastic') NOT NULL,
  quantity   INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_products_category_name (category, name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS users (
  id            VARCHAR(36)  NOT NULL PRIMARY KEY,
  username      VARCHAR(50)  NOT NULL,
  password_hash VARCHAR(100) NOT NULL,
  role          ENUM('user', 'admin') NOT NULL DEFAULT 'user',
  created_by    VARCHAR(50)  NULL,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_username (username)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS activity_log (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  username     VARCHAR(50)  NOT NULL,
  action       VARCHAR(30)  NOT NULL,
  product_name VARCHAR(255) NOT NULL,
  detail       VARCHAR(255) NULL,
  created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_activity_created_at (created_at)
) ENGINE=InnoDB;

ALTER TABLE activity_log
  ADD COLUMN category VARCHAR(20) NULL AFTER product_name;

