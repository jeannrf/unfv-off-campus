#!/bin/sh
# Starts a disposable Postgres 16 on port 54329 and runs the RLS/permission
# tests against the real migrations. Requires Docker.
set -eu
NAME=offcampus-test-db
if ! docker ps --format '{{.Names}}' | grep -q "^$NAME$"; then
  docker run -d --rm --name "$NAME" -e POSTGRES_PASSWORD=postgres -p 54329:5432 postgres:16 >/dev/null
  printf 'Waiting for Postgres'
  until docker exec "$NAME" pg_isready -U postgres >/dev/null 2>&1; do printf '.'; sleep 1; done
  sleep 1
  echo
fi
TEST_DATABASE_URL="${TEST_DATABASE_URL:-postgres://postgres:postgres@127.0.0.1:54329/postgres}" npx vitest run --project db
