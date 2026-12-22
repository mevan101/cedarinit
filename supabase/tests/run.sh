#!/usr/bin/env bash
# Runs every migration and every access-rule test on a throwaway local Postgres database.
# Usage (needs psql and a local Postgres you can create databases in):  bash supabase/tests/run.sh
# Read the output: every "expect ..." line is followed by what actually happened.
set -u
DB=${CEDAR_TEST_DB:-cedar_test}
PSQL=${PSQL:-psql}
cd "$(dirname "$0")/.."
dropdb --if-exists "$DB" && createdb "$DB" || exit 1
$PSQL -q -d "$DB" -f tests/00_supabase_stub.sql 2>&1 | grep -v "already exists"
first=$(ls migrations/*.sql | head -1)
$PSQL -q -d "$DB" -f "$first"
$PSQL -q -d "$DB" -f tests/01_rls_test.sql
for m in $(ls migrations/*.sql | tail -n +2); do $PSQL -q -d "$DB" -f "$m"; done
$PSQL -q -d "$DB" -f tests/02_site_editor_test.sql
$PSQL -q -d "$DB" -f tests/03_newsletter_campaigns_test.sql
