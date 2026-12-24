#!/bin/sh
set -eu

mkdir -p data
rm -f data/e2e.db data/e2e.db-shm data/e2e.db-wal

export DATABASE_URL=file:./data/e2e.db
export AUTH_SECRET=e2e-secret-at-least-32-characters-long
export AUTH_TRUST_HOST=true
export PORT=3300

node scripts/migrate.mjs
exec npm start
