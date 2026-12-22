// Le contexte reste suspendu tant que le joueur n’a pas activé le son.
export function createPlayer() {
  let audio, ambient;
  function enabled() {
    return !!audio && audio.state === "running";
  }
  async function unlock() {
    if (!audio) audio = new AudioContext();
    await audio.resume();
  }
  async function toggle(playTick) {
    if (!audio) audio = new AudioContext();
    else if (enabled()) {
      clearInterval(ambient);
      await audio.suspend();
      return;
    }
    await audio.resume();
    background(playTick);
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
  function background(playTick) {
    clearInterval(ambient);
    let tick = 0;
    ambient = setInterval(() => {
      if (!enabled() || document.hidden) return;
      tick++;
      playTick(note, tick);
    }, 1000);
  }
  function stop() {
    clearInterval(ambient);
    if (audio && enabled()) audio.suspend();
  }
  // Changer de thème sans couper le son, quand le joueur change de lieu.
  function retheme(playTick) {
    if (enabled()) background(playTick);
  }
  const context = () => audio;
  return { enabled, unlock, toggle, stop, note, retheme, context };
}
