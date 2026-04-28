#!/usr/bin/env bash
# Quick curl test for the Apps Script Web App.
#
# Usage:
#   export WEBAPP_URL="https://script.google.com/macros/s/.../exec"
#   export WEBAPP_TOKEN="your-shared-token"
#   ./curl_example.sh "hello from shell"

set -euo pipefail

if [[ -z "${WEBAPP_URL:-}" ]]; then
  echo "Set WEBAPP_URL env var." >&2
  exit 2
fi

MESSAGE="${1:-test message}"
SENDER="${SENDER:-curl-client}"

# -L follows the 301 redirect Apps Script returns.
# --data-urlencode handles spaces and special chars in MESSAGE.
curl -sSL "${WEBAPP_URL}" \
  --data-urlencode "token=${WEBAPP_TOKEN:-}" \
  --data-urlencode "message=${MESSAGE}" \
  --data-urlencode "sender=${SENDER}"

echo
