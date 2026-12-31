FROM node:24-alpine
RUN addgroup -S -g 11223 labo && adduser -S -D -H -u 11223 -G labo labo && mkdir -p /data && chown labo:labo /data
# Contexte de construction : game/. Le jeu et le socle gardent leurs places relatives.
WORKDIR /srv/labo/prototypes/laboratoire-lois
COPY package.json /srv/labo/
COPY commun/ /srv/labo/commun/
COPY prototypes/laboratoire-lois/server.js ./
COPY prototypes/laboratoire-lois/engine/ ./engine/
COPY prototypes/laboratoire-lois/public/ ./public/
COPY prototypes/laboratoire-lois/exercices/references.json ./exercices/
# Les droits de la copie de travail suivent les fichiers : rendre tout lisible par l’utilisateur du service.
RUN chmod -R a+rX /srv/labo
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3240 LABO_DB=/data/sessions.sqlite
USER labo
EXPOSE 3240
HEALTHCHECK --start-period=8s --start-interval=2s --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:3240/laboratoire-lois/').then(r=>process.exit(r.ok?0:1))"
CMD ["node", "server.js"]
