#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

ENV_FILE="${ENV_FILE:-$SCRIPT_DIR/.env}"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Error: environment file not found at $ENV_FILE" >&2
  exit 1
fi

set -a
# Strip CR in case the .env file has Windows line endings
# shellcheck disable=SC1090
source <(tr -d '\r' < "$ENV_FILE")
set +a

exec ./mvnw spring-boot:run -Dmaven.test.skip=true "$@"
