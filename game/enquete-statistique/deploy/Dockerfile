FROM node:24-alpine
RUN addgroup -S -g 11220 enquete && adduser -S -D -H -u 11220 -G enquete enquete && mkdir -p /data && chown enquete:enquete /data
WORKDIR /srv/enquete
COPY package.json server.js ./
COPY engine/ ./engine/
COPY public/ ./public/
# Les droits de la copie de travail suivent les fichiers : rendre tout lisible par l’utilisateur du service.
RUN chmod -R a+rX /srv/enquete
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3200 GAME_DB=/data/sessions.sqlite
USER enquete
EXPOSE 3200
HEALTHCHECK --start-period=8s --start-interval=2s --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:3200/enquete-statistique/').then(r=>process.exit(r.ok?0:1))"
CMD ["node", "server.js"]
