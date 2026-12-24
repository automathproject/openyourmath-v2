#!/bin/sh
set -eu
cd "$(dirname "$0")"
export VERSION=$(cat .version)
mkdir -p backups
umask 077
file="backups/$(date -u +%Y%m%dT%H%M%SZ)-$$.sqlite"
docker compose exec -T jeu node -e '
 const {DatabaseSync}=require("node:sqlite"),fs=require("node:fs");
 const db=new DatabaseSync("/data/sessions.sqlite");
 const path="/data/backup-"+crypto.randomUUID()+".sqlite";
 try {
   db.prepare("VACUUM INTO ?").run(path);
   db.close();
   process.stdout.write(fs.readFileSync(path));
 } finally { fs.rmSync(path,{force:true}) }
' > "$file.partial"
test -s "$file.partial"
mv "$file.partial" "$file"
echo "$file"
