#!/bin/sh
set -eu

: "${DB_MIGRATOR_PASSWORD:?DB_MIGRATOR_PASSWORD is required}"
: "${DB_PASSWORD:?DB_PASSWORD is required}"

migrator_password="$DB_MIGRATOR_PASSWORD"
app_password="$DB_PASSWORD"

psql -v ON_ERROR_STOP=1 \
  --username "$POSTGRES_USER" \
  --dbname "$POSTGRES_DB" \
  --set=migrator_password="$migrator_password" \
  --set=app_password="$app_password" <<'SQL'
CREATE ROLE gadgethub_migrator LOGIN PASSWORD :'migrator_password';
CREATE ROLE gadgethub_app LOGIN PASSWORD :'app_password';

GRANT CONNECT ON DATABASE gadgethub TO gadgethub_migrator, gadgethub_app;
GRANT USAGE, CREATE ON SCHEMA public TO gadgethub_migrator;
GRANT USAGE ON SCHEMA public TO gadgethub_app;

ALTER DEFAULT PRIVILEGES FOR ROLE gadgethub_migrator IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO gadgethub_app;
ALTER DEFAULT PRIVILEGES FOR ROLE gadgethub_migrator IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO gadgethub_app;

REVOKE CREATE ON SCHEMA public FROM PUBLIC;
SQL
