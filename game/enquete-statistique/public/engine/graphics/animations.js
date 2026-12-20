// Animation à 25 images/s au maximum. Le mode réduit affiche la pose finale.
export function animate(render, reduce) {
  const base = performance.now();
  let frame,
    prev = 0;
  function loop(now) {
    frame = requestAnimationFrame(loop);
    if (now - prev < 40 || document.hidden) return;
    prev = now;
    render(reduce ? 9 : (now - base) / 1000);
  }
  loop(base);
  return () => cancelAnimationFrame(frame);
}
