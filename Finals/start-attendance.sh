#!/usr/bin/env bash
SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR" || exit 1
xdg-open "http://localhost:3000/Tech.html" >/dev/null 2>&1 &
node server.js
