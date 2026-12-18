#!/bin/sh
# Met en service une image du catalogue déjà chargée, ou revient à la précédente.
set -eu
cd "$(dirname "$0")"
target=${1:?Indiquer une version locale testée ou rollback}
current=$(cat .version 2>/dev/null || true)
if [ "$target" = rollback ]; then target=$(cat .previous); fi
docker image inspect "jeu-catalogue:$target" >/dev/null
if ! VERSION=$target docker compose up --wait --wait-timeout 60 --pull never -d; then
  if [ -n "$current" ]; then VERSION=$current docker compose up -d --pull never; fi
  exit 1
fi
if [ -n "$current" ]; then printf '%s\n' "$current" > .previous; fi
printf '%s\n' "$target" > .version
