// Répliques préenregistrées : un fichier par réplique, listé dans un index
// (clé → fichier), joué dans le contexte audio du jeu. Deux traitements :
// « radio » (bande étroite, saturation légère, souffle) et « echo » (part de
// réverbération, 0 pour une voix sèche). Sans fichier, rien n'est joué : le
// texte reste affiché (décisions D08 à D10).
export function createVoices(player, url) {
  let index = null,
    current = null,
    hall = null,
    turn = 0;
  const buffers = new Map();
  const list = () =>
    (index ??= fetch(url)
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({})));
  function load(ctx, file) {
    if (!buffers.has(file))
      buffers.set(
        file,
        fetch(new URL(file, new URL(url, location.href)))
          .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
          .then((bytes) => ctx.decodeAudioData(bytes))
          .catch(() => {
            buffers.delete(file);
            return null;
          }),
      );
    return buffers.get(file);
  }
  // Réponse d'une petite pièce : bruit stéréo à décroissance exponentielle.
  function impulse(ctx) {
    if (hall) return hall;
    const length = Math.floor(ctx.sampleRate * 0.9);
    hall = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = hall.getChannelData(c);
      for (let i = 0; i < length; i++)
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 4);
    }
    return hall;
  }
  function radio(ctx, input, output, duration) {
    const low = ctx.createBiquadFilter(),
      high = ctx.createBiquadFilter(),
      clip = ctx.createWaveShaper();
    low.type = "highpass";
    low.frequency.value = 380;
    high.type = "lowpass";
    high.frequency.value = 2900;
    const curve = new Float32Array(1024);
    for (let i = 0; i < curve.length; i++) {
      const x = (i / (curve.length - 1)) * 2 - 1;
      curve[i] = Math.tanh(2.2 * x) / Math.tanh(2.2);
    }
    clip.curve = curve;
    input.connect(low).connect(high).connect(clip).connect(output);
    // Souffle de la liaison, un peu plus long que la réplique.
    const hiss = ctx.createBufferSource(),
      band = ctx.createBiquadFilter(),
      level = ctx.createGain();
    hiss.buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = hiss.buffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    hiss.loop = true;
    band.type = "bandpass";
    band.frequency.value = 1800;
    level.gain.value = 0.025;
    hiss.connect(band).connect(level).connect(output);
    const t = ctx.currentTime;
    hiss.start(t);
    hiss.stop(t + duration + 0.25);
    return hiss;
  }
  function stop() {
    turn++;
    for (const node of current ?? []) {
      try {
        node.stop();
      } catch {
        // Déjà arrêté.
      }
    }
    current = null;
  }
  // Rend la durée de la réplique, en secondes, quand elle commence ; rien si elle est muette.
  async function say(key, { radio: onAir = false, echo = 0 } = {}) {
    stop();
    if (!key || !player.enabled()) return;
    const mine = turn,
      ctx = player.context(),
      entry = (await list())[key],
      buffer = entry && (await load(ctx, entry.file));
    if (!buffer || mine !== turn || !player.enabled()) return;
    const source = ctx.createBufferSource(),
      out = ctx.createGain();
    source.buffer = buffer;
    out.gain.value = 0.9;
    out.connect(ctx.destination);
    current = [source];
    if (onAir) current.push(radio(ctx, source, out, buffer.duration));
    else source.connect(out);
    if (echo > 0) {
      const room = ctx.createConvolver(),
        wet = ctx.createGain();
      room.buffer = impulse(ctx);
      wet.gain.value = echo;
      source.connect(room).connect(wet).connect(ctx.destination);
    }
    source.onended = () => {
      if (mine === turn) current = null;
    };
    source.start();
    return buffer.duration;
  }
  return { say, stop, list };
}
