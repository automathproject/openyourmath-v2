# ./Dockerfile
# ---- Stage 0: Manifeste des dépendances ----
# package.json change à chaque release pour son seul champ version. Copié tel
# quel avant `pnpm install`, il invaliderait l'installation des dépendances (et
# la compilation de better-sqlite3) à chaque version. On en retire la version :
# le fichier produit est identique d'une release à l'autre, et BuildKit réutilise
# les couches d'installation tant que les dépendances ne bougent pas.
FROM node:26-alpine AS manifest
WORKDIR /app
COPY package.json ./
RUN node -e "const fs = require('fs'); const p = JSON.parse(fs.readFileSync('package.json', 'utf8')); delete p.version; fs.writeFileSync('package.json', JSON.stringify(p, null, 2) + '\n');"

# ---- Stage 1: Builder ----
# Ce stage sert à construire le build SvelteKit
# Le contenu (DB, SVGs) est construit localement avant Docker
FROM node:26-alpine AS builder

# Installer les dépendances système minimales pour better-sqlite3 et le build
RUN apk add --no-cache \
    python3 \
    make \
    g++ \
    && addgroup -g 1001 -S nodejs \
    && adduser -S sveltekit -u 1001

WORKDIR /app

# Seuls les fichiers dont dépend l'installation : le manifeste sans version, le
# lockfile, et ce qu'exécute le hook preinstall. Copier tout scripts/ ferait
# réinstaller les dépendances à chaque modification d'un script.
COPY --from=manifest /app/package.json ./package.json
COPY pnpm-lock.yaml .nvmrc ./
COPY scripts/check-node-version.js ./scripts/check-node-version.js

# Node 26 ne fournit plus Corepack : installer pnpm à la version que fixe le
# champ packageManager de package.json (« pnpm@x.y.z »)
RUN npm install -g "$(node -p "require('./package.json').packageManager")"
RUN pnpm install --frozen-lockfile --prod=false

# Copier le code source ET les artéfacts pré-construits localement
# (le vrai package.json, avec sa version, remplace ici le manifeste)
COPY --chown=sveltekit:nodejs . .

# Construire l'application SvelteKit uniquement
# Le build de contenu (pnpm build:content) est fait localement avant Docker
RUN pnpm run build:app

# ---- Stage 2: Production ----
# Ce stage crée l'image finale, propre et légère
FROM node:26-alpine AS production

# Installer sqlite au runtime
RUN apk add --no-cache \
    sqlite \
    && addgroup -g 1001 -S nodejs \
    && adduser -S sveltekit -u 1001

WORKDIR /app

# Variables d'environnement pour la production
ENV NODE_ENV=production
ENV NODE_OPTIONS="--enable-source-maps"
ENV PORT=3000

# Manifeste sans version (voir le stage manifest) et lockfile
COPY --from=manifest /app/package.json ./package.json
COPY pnpm-lock.yaml ./

# Installer UNIQUEMENT les dépendances de production
# pnpm est installé à la version définie dans package.json, puis retiré
# better-sqlite3 sera installé et compilé pour cet environnement
# Les outils de compilation sont ajoutés et retirés dans ce seul RUN : une couche
# Docker est additive, donc les supprimer dans un RUN ultérieur les laisserait
# peser dans l'image (~300 Mo) tout en les rendant invisibles.
RUN apk add --no-cache --virtual .build-deps python3 make g++ && \
    npm install -g "$(node -p "require('./package.json').packageManager")" && \
    pnpm install --frozen-lockfile --prod --ignore-scripts && \
    pnpm rebuild better-sqlite3 && \
    pnpm store prune && \
    rm -rf ~/.pnpm-store && \
    npm uninstall -g pnpm && npm cache clean --force && \
    apk del .build-deps

# Le vrai package.json, avec sa version, une fois les dépendances installées
COPY --chown=sveltekit:nodejs package.json ./

# Copier les artéfacts de build depuis le stage 'builder'.
# static/ n'est pas copié : son contenu est déjà dans build/client, où le
# serveur le sert et où exerciseFigures.js le cherche à défaut de static/.
COPY --from=builder --chown=sveltekit:nodejs /app/build ./build
COPY --from=builder --chown=sveltekit:nodejs /app/data ./data

# Passer à l'utilisateur non-root
USER sveltekit

# Exposer le port
EXPOSE 3000

# Healthcheck pour vérifier que l'app fonctionne
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/api/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1) })" || exit 1

# Commande de démarrage avec gestion propre des signaux
CMD ["node", "build/index.js"]
