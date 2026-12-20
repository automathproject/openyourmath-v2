// Les positions sont locales à la visite. La séance reste l'autorité sur les accès.
export const posts = [
  {
    id: 1,
    x: 0,
    name: "Cour de la base",
    goal: "Trouvez le sergent près du drapeau",
    action: "Parler au sergent",
    item: "Registres de nuit",
  },
  {
    id: 2,
    x: -10,
    name: "Stand de mesure",
    goal: "Cherchez la caisse marquée Dumont",
    action: "Fouiller la caisse Dumont",
    item: "Relevés du lot",
  },
  {
    id: 3,
    x: 10,
    name: "Station radar",
    goal: "Retrouvez l’analyste sous la parabole",
    action: "Interroger l’analyste",
    item: "Journal de veille",
  },
];
export const start = () => ({ x: 0, z: 11, yaw: 0, pitch: 0 });
export function accessible(data, id) {
  const c = data.cases[id - 1];
  return (
    !!c && (data.open.includes(id) || !!c.result || data.status === "closed")
  );
}
export function approach(p, post) {
  const dx = post.x - p.x,
    dz = p.z;
  const distance = Math.hypot(dx, dz);
  const angle = Math.atan2(dx, dz) - p.yaw;
  const bearing = Math.atan2(Math.sin(angle), Math.cos(angle));
  return {
    distance,
    bearing,
    ready: distance < 2.65 && Math.abs(bearing) < 0.72,
  };
}
// Le détenteur d'un dossier garde ses distances : le joueur s'arrête à portée
// d'interaction (approach) sans que le personnage remplisse l'écran.
export const reach = 2.4;
export function walk(p, forward, right, dt, bounds = { width: 14, min: 1.35, max: 13 }) {
  const stride =
    (4.5 * Math.min(dt, 0.08)) / Math.max(1, Math.hypot(forward, right));
  const sin = Math.sin(p.yaw),
    cos = Math.cos(p.yaw);
  let x = p.x + (forward * sin + right * cos) * stride,
    z = p.z + (right * sin - forward * cos) * stride;
  for (const s of posts) {
    const d = Math.hypot(x - s.x, z);
    if (d >= reach) continue;
    const before = Math.hypot(p.x - s.x, p.z);
    // Déjà trop près : seul un pas qui éloigne est permis.
    if (before < reach - 1e-6) {
      if (d < before) (x = p.x), (z = p.z);
      continue;
    }
    // Sinon, glisser sur le cercle de portée plutôt que s'arrêter net.
    x = s.x + ((x - s.x) * reach) / d;
    z = (z * reach) / d;
  }
  const free = (x, z) =>
    Math.abs(x) <= bounds.width && z >= bounds.min && z <= bounds.max;
  if (free(x, p.z)) p.x = x;
  if (free(p.x, z)) p.z = z;
}
