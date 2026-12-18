let audio, ambient;
export function enabled() {
  return !!audio && audio.state === "running";
}
export async function unlock() {
  if (!audio) audio = new AudioContext();
  await audio.resume();
}
export async function toggle(i) {
  if (!audio) audio = new AudioContext();
  else if (enabled()) {
    clearInterval(ambient);
    await audio.suspend();
    return;
  }
  await audio.resume();
  background(i);
}
function note(freq, duration, amplitude, delay = 0, noise = false) {
  if (!enabled()) return;
  const t = audio.currentTime + delay,
    g = audio.createGain();
  let s;
  if (noise) {
    s = audio.createBufferSource();
    s.buffer = audio.createBuffer(
      1,
      Math.floor(audio.sampleRate * duration),
      audio.sampleRate,
    );
    const d = s.buffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const filter = audio.createBiquadFilter();
    filter.frequency.value = freq;
    s.connect(filter);
    filter.connect(g);
  } else {
    s = audio.createOscillator();
    s.frequency.value = freq;
    s.connect(g);
  }
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(amplitude, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  g.connect(audio.destination);
  s.start(t);
  s.stop(t + duration);
}
export function cue(type) {
  if (type === "mark") {
    note(900, 0.1, 0.085, 0, true);
    note(460, 0.19, 0.02, 0.1, true);
  }
  if (type === "stamp") {
    note(97, 0.19, 0.22);
    note(780, 0.15, 0.27, 0, true);
  }
  if (type === "ring")
    for (const d of [0, 0.12, 0.24, 0.62, 0.74, 0.86]) {
      note(903, 0.15, 0.025, d);
      note(1183, 0.16, 0.03, d);
    }
}
export function background(i) {
  clearInterval(ambient);
  let tick = 0;
  ambient = setInterval(() => {
    if (!enabled() || document.hidden) return;
    tick++;
    if (!i) {
      note(tick % 2 ? 1090 : 830, 0.048, 0.045, 0, true);
      if (tick % 12 === 0) note(3200, 0.6, 0.015, 0, true);
    } else if (i !== 2) {
      note(70, 1.3, 0.018);
      if (tick % 5 === 0)
        for (let k = 0; k < 4; k++) note(230, 0.25, 0.13, k * 0.56, true);
    } else note(310, 1.2, 0.018, 0, true);
  }, 1000);
}
export function stop() {
  clearInterval(ambient);
  if (audio && enabled()) audio.suspend();
}
