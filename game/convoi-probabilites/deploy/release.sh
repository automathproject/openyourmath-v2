#!/bin/sh
set -eu
cd "$(dirname "$0")"
target=${1:?Indiquer une version locale testée ou rollback}
current=$(cat .version 2>/dev/null || true)
if [ "$target" = rollback ]; then target=$(cat .previous); fi
docker image inspect "convoi-probabilites:$target" >/dev/null
if [ -n "$current" ]; then ./backup.sh; fi
if ! VERSION=$target docker compose up --wait --wait-timeout 80 --pull never -d; then
  if [ -n "$current" ]; then VERSION=$current docker compose up -d --pull never; fi
  exit 1
fi
if [ -n "$current" ]; then printf '%s\n' "$current" > .previous; fi
printf '%s\n' "$target" > .version
