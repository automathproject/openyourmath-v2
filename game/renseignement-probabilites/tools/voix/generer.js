// Fabrique les voix de public/voix avec Piper, sur cet ordinateur : aucun texte n’est envoyé
// ailleurs. Mêmes prérequis que le premier jeu : Piper et ses voix dans
// ~/.cache/openyourmath, et ffmpeg. Seules les répliques nouvelles ou changées sont refaites.
//   node tools/voix/generer.js
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { cle } from "../../public/diction.js";
import { DEBIT, empreinte, repliques, VOIX } from "./repliques.js";

const sortie = join(import.meta.dirname, "../../public/voix");
const cache = join(homedir(), ".cache/openyourmath");
const python = process.env.PIPER_PYTHON ?? join(cache, "piper/bin/python");
const modeles = process.env.PIPER_VOICES ?? join(cache, "piper-voices");

const travail = mkdtempSync(join(tmpdir(), "voix-")), index = {};
try {
  for (const { qui, texte, lu } of repliques()) {
    const v = VOIX[qui], k = cle(qui, texte);
    const file = `${k}-${empreinte(lu, qui)}.mp3`;
    index[k] = { file };
    if (existsSync(join(sortie, file))) continue;
    const wav = join(travail, "voix.wav");
    const ids = JSON.parse(readFileSync(join(modeles, v.modele + ".onnx.json"), "utf8")).speaker_id_map ?? {};
    if (v.locuteur && !(v.locuteur in ids)) throw Error("Locuteur inconnu : " + v.locuteur);
    execFileSync(python, ["-m", "piper", "--data-dir", modeles, "-m", v.modele, ...(v.locuteur ? ["--speaker", String(ids[v.locuteur])] : []), "--length-scale", String(v.lenteur), ...(v.alea === undefined ? [] : ["--noise-w-scale", String(v.alea)]), "--sentence-silence", "0.3", "-f", wav], { input: lu, stdio: ["pipe", "ignore", "inherit"] });
    execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", wav, "-af", "loudnorm=I=-18:TP=-2,silenceremove=start_periods=1:start_threshold=-50dB", "-ac", "1", "-ar", "22050", "-codec:a", "libmp3lame", "-b:a", DEBIT, join(sortie, file)], { stdio: "inherit" });
    console.log(qui, "·", lu);
  }
} finally {
  rmSync(travail, { recursive: true, force: true });
}
// Les fichiers des répliques modifiées ne servent plus.
const gardes = new Set(Object.values(index).map((e) => e.file));
for (const f of readdirSync(sortie)) if (f.endsWith(".mp3") && !gardes.has(f)) rmSync(join(sortie, f));
writeFileSync(join(sortie, "index.json"), JSON.stringify(index, null, 1) + "\n");
console.log(gardes.size, "voix au total.");
