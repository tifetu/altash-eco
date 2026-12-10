# Database setup

1. Start MySQL and create a database.
2. Set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, and `JWT_SECRET` in `backend/.env`.
3. Run `001_create_users.sql` against the configured database.
4. Run `npm run check:db` to verify connectivity.
