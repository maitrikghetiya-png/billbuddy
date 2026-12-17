#!/usr/bin/env bash
set -e

MSG="${1:-chore: auto-sync $(date '+%Y-%m-%d %H:%M:%S')}"
git add -A
if git diff --cached --quiet; then
  echo "Nothing to commit; pushing any unpushed commits..."
  git push -u origin main
else
  git commit -m "$MSG"
  # post-commit hook automatically pushes to origin main
fi
