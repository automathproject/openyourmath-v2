// Les voix enregistrées : à jour, complètes pour les missions sonorisées, et discrètes.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import missions from "../engine/missions/index.js";
import { indices } from "../engine/indices.js";
import { cle } from "../public/diction.js";
import { prononcer } from "../tools/voix/lecture.js";
import { empreinte, repliques } from "../tools/voix/repliques.js";

const dossier = new URL("../public/voix/", import.meta.url);
const index = JSON.parse(readFileSync(new URL("index.json", dossier), "utf8"));

test("Les formules se lisent ; une formule inconnue laisse la réplique muette", () => {
  assert.equal(prononcer("jusqu’à $0{,}95$, puis $F$"), "jusqu’à 0,95, puis F");
  assert.equal(prononcer("Calculez $1-F(t)$."), "Calculez 1 moins F de t.");
  assert.equal(prononcer("Calculez $1-G(t)$."), undefined);
});

test("Chaque réplique sonorisée a sa voix à jour : sinon, node tools/voix/generer.js", () => {
  const liste = repliques();
  const lus = new Set(liste.map((r) => r.texte));
  for (const m of missions)
    for (const { texte } of [...Object.values(m.repliques), ...m.bilans]) assert(lus.has(texte), "muette : " + texte);
  for (const texte of Object.values(indices).flat()) assert(lus.has(texte), "muette : " + texte);
  for (const { qui, texte, lu } of liste) {
    assert(index[cle(qui, texte)]?.file.endsWith(`-${empreinte(lu, qui)}.mp3`), texte);
  }
  const fichiers = readdirSync(dossier).filter((f) => f.endsWith(".mp3")).sort();
  assert.deepEqual(fichiers, [...new Set(Object.values(index).map((e) => e.file))].sort());
});

test("Deux répliques n’ont jamais la même clé, et la liste publique ne cite aucun texte", () => {
  const tout = [...missions.flatMap((m) => [...Object.values(m.repliques), ...m.bilans].map((r) => [r.qui ?? "La colonelle", r.texte])), ...Object.values(indices).flat().map((t) => ["Le sergent", t])];
  const textes = new Set(tout.map((x) => x.join("|")));
  assert.equal(new Set([...textes].map((x) => cle(...x.split("|")))).size, textes.size);
  assert(/^[\w\s{}":.,-]+$/.test(readFileSync(new URL("index.json", dossier), "utf8")));
});
