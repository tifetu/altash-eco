ALTER TABLE `users`
    ADD COLUMN `email_verified` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `verification_token_hash` VARCHAR(64) NULL,
    ADD COLUMN `verification_expires` DATETIME(3) NULL,
    ADD COLUMN `reset_token_hash` VARCHAR(64) NULL,
    ADD COLUMN `reset_expires` DATETIME(3) NULL,
    ADD COLUMN `failed_login_attempts` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `locked_until` DATETIME(3) NULL;
