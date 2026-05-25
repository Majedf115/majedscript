-- ============================================================================
-- sql/install.sql — Install once on your database
-- ============================================================================

CREATE TABLE IF NOT EXISTS `cartel_plants` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `citizenid` VARCHAR(50) NOT NULL,
  `strain` VARCHAR(20) NOT NULL DEFAULT 'regular',
  `water` INT NOT NULL DEFAULT 100,
  `health` INT NOT NULL DEFAULT 100,
  `growth` INT NOT NULL DEFAULT 0,
  `has_insects` TINYINT(1) NOT NULL DEFAULT 0,
  `planted_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `last_tick` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (`citizenid`)
);

CREATE TABLE IF NOT EXISTS `cartel_jobs` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `citizenid` VARCHAR(50) NOT NULL,
  `factory_id` VARCHAR(50) NOT NULL,
  `recipe_id` VARCHAR(50) NOT NULL,
  `started_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `finish_at` DATETIME NOT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'processing',
  INDEX (`citizenid`),
  INDEX (`status`)
);

CREATE TABLE IF NOT EXISTS `cartel_market` (
  `item_id` VARCHAR(50) PRIMARY KEY,
  `current_price` INT NOT NULL,
  `last_updated` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `cartel_market_history` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `item_id` VARCHAR(50) NOT NULL,
  `price` INT NOT NULL,
  `ts` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (`item_id`, `ts`)
);

CREATE TABLE IF NOT EXISTS `cartel_stats` (
  `citizenid` VARCHAR(50) PRIMARY KEY,
  `xp` INT NOT NULL DEFAULT 0,
  `level` INT NOT NULL DEFAULT 1,
  `total_harvested` INT NOT NULL DEFAULT 0,
  `total_crafted` INT NOT NULL DEFAULT 0,
  `total_sold` INT NOT NULL DEFAULT 0,
  `taxes_paid` INT NOT NULL DEFAULT 0,
  `money_earned` INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS `cartel_notifications` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `citizenid` VARCHAR(50) NOT NULL,
  `ntype` VARCHAR(40) NOT NULL,
  `message` TEXT NOT NULL,
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (`citizenid`, `is_read`)
);

CREATE TABLE IF NOT EXISTS `cartel_trades` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `seller_id` VARCHAR(50) NOT NULL,
  `seller_name` VARCHAR(100) NOT NULL,
  `item` VARCHAR(50) NOT NULL,
  `qty` INT NOT NULL,
  `price` INT NOT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'open',
  `buyer_id` VARCHAR(50) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (`status`)
);
