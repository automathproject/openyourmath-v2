FROM node:24-alpine
RUN addgroup -S -g 11222 convoi && adduser -S -D -H -u 11222 -G convoi convoi && mkdir -p /data && chown convoi:convoi /data
# Contexte de construction : game/. Le jeu et le socle gardent leurs places relatives.
WORKDIR /srv/convoi/convoi-probabilites
COPY commun/ ../commun/
COPY convoi-probabilites/package.json convoi-probabilites/server.js ./
COPY convoi-probabilites/engine/ ./engine/
COPY convoi-probabilites/public/ ./public/
# Les droits de la copie de travail suivent les fichiers : rendre tout lisible par l’utilisateur du service.
RUN chmod -R a+rX /srv/convoi
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3230 PROBA_DB=/data/sessions.sqlite
USER convoi
EXPOSE 3230
HEALTHCHECK --start-period=8s --start-interval=2s --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:3230/convoi-probabilites/').then(r=>process.exit(r.ok?0:1))"
CMD ["node", "server.js"]
