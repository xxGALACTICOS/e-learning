#!/usr/bin/env bash
set -euo pipefail

# Flushes Docker Compose volumes and starts all e-learning services fresh.
# Services: frontend, backend, redis, postgres

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if ! command -v docker >/dev/null 2>&1; then
  echo "Error: docker is not installed or not on PATH." >&2
  exit 1
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "Error: 'docker compose' (v2) is not available." >&2
  exit 1
fi

echo "==> Stopping containers and removing volumes/networks..."
docker compose down -v --remove-orphans

echo "==> Building and starting fresh services..."
docker compose up -d --build frontend backend redis postgres

echo "==> Current status:"
docker compose ps
