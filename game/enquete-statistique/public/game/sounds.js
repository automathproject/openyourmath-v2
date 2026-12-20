export function cue(note, type) {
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
export function ambience(theme, note, tick) {
  if (theme === "office") {
    note(tick % 2 ? 1090 : 830, 0.048, 0.045, 0, true);
    if (tick % 12 === 0) note(3200, 0.6, 0.015, 0, true);
  } else if (theme !== "range") {
    note(70, 1.3, 0.018);
    if (tick % 5 === 0)
      for (let k = 0; k < 4; k++) note(230, 0.25, 0.13, k * 0.56, true);
  } else note(310, 1.2, 0.018, 0, true);
}
