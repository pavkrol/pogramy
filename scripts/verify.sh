#!/usr/bin/env bash
# Runs what CI runs. CI has no .env files, so they are set aside and restored on exit.
set -euo pipefail
cd "$(dirname "$0")/.."

APPS=(web api)
GENERATED=(apps/api/src/graphql/generated packages/graphql-client/src/generated)

restore_env() {
  for app in "${APPS[@]}"; do
    if [ -f "apps/$app/.env.verify-backup" ]; then
      mv "apps/$app/.env.verify-backup" "apps/$app/.env"
    fi
  done
}

diff_hash() {
  { git diff --no-ext-diff -- "$@"; git ls-files --others --exclude-standard -- "$@"; } | shasum
}

step() {
  echo "### $*"
  "$@"
}

trap restore_env EXIT
trap 'exit 130' INT TERM HUP

for app in "${APPS[@]}"; do
  if [ -f "apps/$app/.env" ]; then
    mv "apps/$app/.env" "apps/$app/.env.verify-backup"
  fi
done

step yarn install --immutable

before=$(diff_hash "${GENERATED[@]}")
step yarn codegen
if [ "$before" != "$(diff_hash "${GENERATED[@]}")" ]; then
  echo "yarn codegen changed the generated files: commit them with the .graphql change." >&2
  exit 1
fi

step yarn format:check
step yarn lint
step node scripts/check-names.js
step yarn typecheck
step yarn test

before=$(diff_hash packages/tokens/theme.css)
step yarn build
if [ "$before" != "$(diff_hash packages/tokens/theme.css)" ]; then
  echo "yarn build changed packages/tokens/theme.css: commit it with the tokens.json change." >&2
  exit 1
fi

echo "verify: all checks passed"
