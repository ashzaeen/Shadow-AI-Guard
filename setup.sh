#!/usr/bin/env sh
# Shadow AI Guard: install and start. Needs Node.js 22.13 or newer.  Run: ./setup.sh
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is required. Get it from https://nodejs.org/en/download and run this again."
  exit 1
fi
exec node scripts/setup.mjs "$@"
