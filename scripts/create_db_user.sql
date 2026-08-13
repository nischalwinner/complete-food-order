-- Create a dedicated database user for the Restaurant Platform (MySQL)
-- Edit password before running on your server.

CREATE DATABASE IF NOT EXISTS restaurant;

-- Replace 'change_me' with a strong password before executing.
CREATE USER IF NOT EXISTS 'restaurant_user'@'127.0.0.1' IDENTIFIED BY 'change_me';
GRANT ALL PRIVILEGES ON restaurant.* TO 'restaurant_user'@'127.0.0.1';
FLUSH PRIVILEGES;

-- Optional: allow connections from localhost as well
CREATE USER IF NOT EXISTS 'restaurant_user'@'localhost' IDENTIFIED BY 'change_me';
GRANT ALL PRIVILEGES ON restaurant.* TO 'restaurant_user'@'localhost';
FLUSH PRIVILEGES;
