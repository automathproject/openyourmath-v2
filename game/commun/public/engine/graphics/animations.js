// Animation à 25 images/s au maximum par défaut. Le mode réduit affiche la pose
// finale. Une scène à la première personne passe interval = 0 : une image par
// rafraîchissement de l'écran, pour une marche fluide. covered() dit si une
// fenêtre recouvre la scène : elle ne tourne alors qu'à 4 images/s, pour laisser
// la machine répondre aux clics.
export function animate(render, reduce, interval = 40, covered = () => false) {
  const base = performance.now();
  let frame,
    prev = 0;
  function loop(now) {
    frame = requestAnimationFrame(loop);
    if (now - prev < interval || document.hidden) return;
    if (now - prev < 250 && covered()) return;
    prev = now;
    render(reduce ? 9 : (now - base) / 1000);
  }
  loop(base);
  return () => cancelAnimationFrame(frame);
}
