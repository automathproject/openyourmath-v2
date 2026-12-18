FROM caddy:2
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY site/ /srv/catalogue/
# Racine en lecture seule : Caddy écrit seulement ses fichiers internes dans /tmp.
ENV XDG_CONFIG_HOME=/tmp/config XDG_DATA_HOME=/tmp/data
USER 11221:11221
EXPOSE 3300
HEALTHCHECK --start-period=5s --start-interval=1s --interval=30s --timeout=5s CMD wget -q -O /dev/null http://127.0.0.1:3300/ || exit 1
CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
