#!/usr/bin/env bash
# Roll the Worker back to the previous deployed version.
# Does not reset D1. Pass a version id to restore a specific upload:
#   npm run rollback
#   npm run rollback -- <VERSION_ID>
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CONFIG="$ROOT/dist/server/wrangler.json"
if [[ ! -f "$CONFIG" ]]; then
  echo "Build the Worker first: npm run build" >&2
  exit 1
fi
if [[ "${1:-}" != "" ]]; then
  npx wrangler rollback "$1" --config "$CONFIG" --name seed-journal --yes --message "Rollback to $1"
else
  npx wrangler rollback --config "$CONFIG" --name seed-journal --yes --message "Rollback to previous version"
fi
