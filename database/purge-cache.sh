#!/usr/bin/env bash
# Purge the jsDelivr cache for the resume files so a push or version switch goes live quickly.
# Usage: ./database/purge-cache.sh            # purges index.json and every *.json in database/resumes
#        ./database/purge-cache.sh data-eng   # purges index.json and data-eng.json only
set -euo pipefail

REPO="rishi-singh26/Portfolio"
BRANCH="database"
DIR="database/resumes"
PURGE="https://purge.jsdelivr.net/gh/${REPO}@${BRANCH}/${DIR}"

if [ "$#" -gt 0 ]; then
  files=("index.json")
  for v in "$@"; do
    [[ "$v" =~ ^[a-z0-9-]+$ ]] || { echo "Invalid version name: $v" >&2; exit 1; }
    files+=("${v}.json")
  done
else
  here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  files=()
  for f in "$here"/resumes/*.json; do files+=("$(basename "$f")"); done
fi

for f in "${files[@]}"; do
  printf 'Purging %s ... ' "$f"
  curl -fsS "${PURGE}/${f}" | grep -o '"status": *"[a-z]*"' || true
done
