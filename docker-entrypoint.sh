#!/bin/sh
set -eu

node scripts/migrate.mjs

if [ -n "${SEED_OWNER_EMAIL:-}" ]; then
  node scripts/seed.mjs
fi

exec "$@"
