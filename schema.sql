-- Inventory Management System Schema
-- Categories restricted to Paper and Plastic
-- Price field removed

CREATE DATABASE IF NOT EXISTS inventory_app;
USE inventory_app;

DROP TABLE IF EXISTS products;

CREATE TABLE products (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    category ENUM('Paper', 'Plastic') NOT NULL,
    quantity INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Optional: sample data
-- INSERT INTO products (id, name, category, quantity) VALUES
-- (UUID(), 'A4 Paper Ream', 'Paper', 50),
-- (UUID(), 'Plastic Bags (Pack)', 'Plastic', 100);
