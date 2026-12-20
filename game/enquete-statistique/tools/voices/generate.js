// Génère les répliques préenregistrées dans public/voices (décision D08).
//
//   node tools/voices/generate.js              régénère les répliques changées
//   node tools/voices/generate.js --force      régénère toutes les répliques
//   node tools/voices/generate.js --audition D écrit dans D un échantillon de
//                                              chaque voix et une page d'écoute
//
// Piper tourne en local, dans un environnement Python hors du dépôt :
//   PIPER_PYTHON  interpréteur où piper-tts est installé
//                 (défaut ~/.cache/openyourmath/piper/bin/python)
//   PIPER_VOICES  répertoire des voix .onnx et .onnx.json
//                 (défaut ~/.cache/openyourmath/piper-voices)
// ffmpeg encode les fichiers en MP3 mono. Les fichiers sont versionnés : le
// serveur n'a besoin ni de Piper ni de ffmpeg.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { lines } from "./lines.js";
import { cast, candidates } from "./cast.js";

const root = join(import.meta.dirname, "../..");
const out = join(root, "public/voices");
const cache = join(homedir(), ".cache/openyourmath");
const python = process.env.PIPER_PYTHON ?? join(cache, "piper/bin/python");
const voices = process.env.PIPER_VOICES ?? join(cache, "piper-voices");
const args = process.argv.slice(2);
const force = args.includes("--force");
const audition = args.includes("--audition")
  ? args[args.indexOf("--audition") + 1]
  : null;

// Même empreinte dans le test : le texte et la voix décident du fichier.
export const fingerprint = (text, voice) =>
  createHash("sha256")
    .update(JSON.stringify({ text, voice }))
    .digest("hex")
    .slice(0, 10);

function config(model) {
  const file = join(voices, model + ".onnx.json");
  if (!existsSync(file))
    throw Error(
      `Voix ${model} absente de ${voices}. Télécharger avec :\n` +
        `  ${python} -m piper.download_voices ${model} --data-dir ${voices}`,
    );
  return JSON.parse(readFileSync(file, "utf8"));
}

function speakerId(voice) {
  if (voice.speaker === undefined) return null;
  const map = config(voice.model).speaker_id_map ?? {};
  if (!(voice.speaker in map))
    throw Error(
      `Locuteur ${voice.speaker} inconnu dans ${voice.model}. Locuteurs : ` +
        Object.keys(map).join(", "),
    );
  return map[voice.speaker];
}

function synthesize(text, voice, file) {
  const work = mkdtempSync(join(tmpdir(), "voix-"));
  try {
    const wav = join(work, "line.wav");
    const id = speakerId(voice);
    execFileSync(
      python,
      [
        "-m",
        "piper",
        "--data-dir",
        voices,
        "-m",
        voice.model,
        ...(id === null ? [] : ["--speaker", String(id)]),
        "--length-scale",
        String(voice.length ?? 1),
        "--sentence-silence",
        "0.25",
        "-f",
        wav,
      ],
      { input: text, stdio: ["pipe", "ignore", "inherit"] },
    );
    // Normalisation douce du volume, mono 22 kHz, MP3 lu par tous les
    // navigateurs.
    execFileSync(
      "ffmpeg",
      [
        "-loglevel",
        "error",
        "-y",
        "-i",
        wav,
        "-af",
        "loudnorm=I=-18:TP=-2,silenceremove=start_periods=1:start_threshold=-50dB",
        "-ac",
        "1",
        "-ar",
        "22050",
        "-codec:a",
        "libmp3lame",
        "-b:a",
        "48k",
        file,
      ],
      { stdio: "inherit" },
    );
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

function generate() {
  const indexFile = join(out, "index.json");
  const before = existsSync(indexFile)
    ? JSON.parse(readFileSync(indexFile, "utf8"))
    : {};
  const index = {};
  let made = 0;
  for (const { key, who, text } of lines()) {
    const voice = cast[who];
    if (!voice) throw Error("Aucune voix pour « " + who + " » dans cast.js.");
    const hash = fingerprint(text, voice);
    const file = key.replace("/", "-") + "-" + hash + ".mp3";
    index[key] = { file, hash, who, model: voice.model };
    if (!force && before[key]?.hash === hash && existsSync(join(out, file)))
      continue;
    synthesize(text, voice, join(out, file));
    made++;
    console.log("Réplique", key, "→", file);
  }
  const kept = new Set(Object.values(index).map((e) => e.file));
  for (const name of readdirSync(out))
    if (name.endsWith(".mp3") && !kept.has(name)) rmSync(join(out, name));
  writeFileSync(indexFile, JSON.stringify(index, null, 2) + "\n");
  console.log(made, "réplique(s) générée(s),", kept.size, "au total.");
}

// Les voix candidates de chaque personnage sur sa propre réplique, pour
// choisir la distribution à l'oreille avant de modifier cast.js. Le filtre
// radio est approché par ffmpeg ; l'écho du bureau n'est pas rendu.
function listen(dir) {
  mkdirSync(dir, { recursive: true });
  const sections = Object.entries(candidates).map(([who, voices]) => {
    const line = lines().find((l) => l.who === who);
    const rows = voices.map((voice, n) => {
      const label =
        voice.model + (voice.speaker === undefined ? "" : ", locuteur " + voice.speaker);
      const file = who + "-" + (n + 1) + ".mp3";
      synthesize(line.text, voice, join(dir, file));
      if (who === "radio") {
        const raw = join(dir, "brut-" + file);
        execFileSync("mv", [join(dir, file), raw]);
        execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", raw, "-af",
          "highpass=f=380,lowpass=f=2900,acrusher=bits=10:mix=0.3", join(dir, file)]);
        rmSync(raw);
      }
      console.log("Échantillon", file, label);
      return `<li><span>${n + 1}. ${label}${n ? "" : " <em>(retenue)</em>"}</span><audio controls preload="none" src="${file}"></audio></li>`;
    });
    return `<h2>${line.name}</h2><p>« ${line.text} »</p><ol>${rows.join("")}</ol>`;
  });
  writeFileSync(
    join(dir, "index.html"),
    `<!doctype html><meta charset="utf-8"><title>Voix candidates · L’Enquête de la base</title>
<style>body{font:16px system-ui;max-width:820px;margin:2em auto;padding:0 1em;color:#1b2533}h2{margin-top:1.6em}p{color:#556}ol{padding:0;list-style:none}li{display:flex;gap:1em;align-items:center;justify-content:space-between;margin:.5em 0;padding:.4em .6em;background:#f2f5f9;border-radius:8px}em{color:#a67000}</style>
<h1>Voix candidates</h1><p>Chaque personnage dit sa réplique avec trois voix. La première est celle retenue dans le jeu.</p>${sections.join("")}`,
  );
  console.log("Page d'écoute :", join(dir, "index.html"));
}

if (import.meta.url === "file://" + process.argv[1])
  audition ? listen(audition) : generate();
