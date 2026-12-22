#!/bin/sh
# Compare le Caddyfile du dépôt à la configuration active de Caddy, sans rien
# modifier. Le Caddyfile sert openyourmath.org, l'atelier et les jeux (game/) :
# un git pull ne le recharge pas, et le conteneur peut garder l'ancienne copie.
# À lancer sur le serveur. Sortie : 0 à jour, 1 à recharger, 2 indéterminé.
set -u

cd "$(dirname -- "$0")/.." || exit 2

indetermine() {
  echo "Caddy : comparaison impossible ($1)." >&2
  exit 2
}

ATTENDUE=$(docker compose exec -T caddy caddy adapt --config - --adapter caddyfile < Caddyfile 2>/dev/null) \
  || indetermine "Caddyfile invalide ou conteneur caddy arrêté"
ACTIVE=$(docker compose exec -T caddy wget -qO- http://127.0.0.1:2019/config/ < /dev/null 2>/dev/null) \
  || indetermine "API d'administration injoignable"

# L'ordre des clés diffère entre les deux JSON : comparer les objets, avec le
# Node du conteneur app (le serveur n'en a pas).
RESULTAT=$(printf '%s\n%s\n' "$ATTENDUE" "$ACTIVE" | docker compose exec -T app node -e '
  const [a, b] = require("fs").readFileSync(0, "utf8").trim().split("\n").map(l => JSON.parse(l));
  console.log(require("util").isDeepStrictEqual(a, b) ? "identique" : "different");
' 2>/dev/null) || indetermine "conteneur app indisponible"

case "$RESULTAT" in
  identique)
    echo "Caddy : la configuration active correspond au Caddyfile."
    ;;
  different)
    cat >&2 <<'EOF'
⚠️  Caddy n'applique pas le Caddyfile du dépôt. Si le changement concerne un jeu,
    mettre d'abord son conteneur en service (game/docs/livraison.md). Puis :
  docker compose exec -T caddy caddy validate --config - --adapter caddyfile < Caddyfile
  docker compose exec -T caddy caddy reload --config - --adapter caddyfile < Caddyfile
EOF
    exit 1
    ;;
  *) indetermine "réponse inattendue" ;;
esac
