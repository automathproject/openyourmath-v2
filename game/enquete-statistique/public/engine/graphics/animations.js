// Animation à 25 images/s au maximum par défaut. Le mode réduit affiche la pose
// finale. Une scène à la première personne passe interval = 0 : une image par
// rafraîchissement de l'écran, pour une marche fluide.
export function animate(render, reduce, interval = 40) {
  const base = performance.now();
  let frame,
    prev = 0;
  function loop(now) {
    frame = requestAnimationFrame(loop);
    if (now - prev < interval || document.hidden) return;
    prev = now;
    render(reduce ? 9 : (now - base) / 1000);
  }
  loop(base);
  return () => cancelAnimationFrame(frame);
}
