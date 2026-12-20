import { free, ground, route as roads, length } from "./layout.js";

// Les positions sont locales à la visite. La séance reste l'autorité sur les accès.
// Les postes 1 à 3 détiennent les dossiers : le sergent près du mât de la place
// d'armes, la caisse Dumont devant l'abri du stand de tir, l'analyste au portail
// de la station radar, en haut de la colline. Le poste 0 est le P.C. : la
// colonelle attend devant son bureau, derrière le point de départ, et son bureau
// reste ouvert. Le plan de la base est dans layout.js.
export const posts = [
  {
    id: 1,
    x: 0,
    z: 0,
    name: "Cour de la base",
    goal: "Trouvez le sergent près du drapeau",
    action: "Parler au sergent",
    item: "Registres de nuit",
  },
  {
    id: 2,
    x: -30,
    z: -30.5,
    name: "Stand de mesure",
    goal: "Cherchez la caisse Dumont au stand de tir",
    action: "Fouiller la caisse Dumont",
    item: "Relevés du lot",
  },
  {
    id: 3,
    x: 32,
    z: -29.4,
    name: "Station radar",
    goal: "Montez rejoindre l’analyste à la station radar",
    action: "Interroger l’analyste",
    item: "Journal de veille",
  },
  {
    id: 0,
    x: 0,
    z: 14,
    name: "Bureau de la colonelle",
    goal: "Rejoignez la colonelle au P.C.",
    action: "Entrer au P.C.",
    item: "Bureau de la colonelle",
  },
];
// Dans l'ordre des numéros, pour les boutons de lieu.
export const byNumber = [...posts].sort((a, b) => a.id - b.id);
export const start = () => ({ x: 0, z: 11, yaw: 0, pitch: 0 });
// Hauteur des yeux au-dessus du sol, colline comprise.
export const eye = 1.63;
export const height = (p) => eye + ground(p.x, p.z);
export function accessible(data, id) {
  if (id === 0) return true;
  const c = data.cases[id - 1];
  return (
    !!c && (data.open.includes(id) || !!c.result || data.status === "closed")
  );
}
// Distance et cap relatif d'un point vu depuis le joueur.
function bearingTo(p, q) {
  const dx = q.x - p.x,
    dz = p.z - q.z;
  const angle = Math.atan2(dx, dz) - p.yaw;
  return {
    distance: Math.hypot(dx, dz),
    bearing: Math.atan2(Math.sin(angle), Math.cos(angle)),
  };
}
export function approach(p, post) {
  const { distance, bearing } = bearingTo(p, post);
  return {
    distance,
    bearing,
    ready: distance < 2.65 && Math.abs(bearing) < 0.72,
  };
}
// Le détenteur d'un dossier garde ses distances : le joueur s'arrête à portée
// d'interaction (approach) sans que le personnage remplisse l'écran.
export const reach = 2.4;
// Pas de marche, en m/s. La marche guidée va plus vite : la base est grande.
export const pace = 4.5;
export const guidedPace = 7.2;
export function walk(p, forward, right, dt, speed = pace) {
  const stride =
    (speed * Math.min(dt, 0.08)) / Math.max(1, Math.hypot(forward, right));
  const sin = Math.sin(p.yaw),
    cos = Math.cos(p.yaw);
  let x = p.x + (forward * sin + right * cos) * stride,
    z = p.z + (right * sin - forward * cos) * stride;
  for (const s of posts) {
    const d = Math.hypot(x - s.x, z - s.z);
    if (d >= reach) continue;
    const before = Math.hypot(p.x - s.x, p.z - s.z);
    // Déjà trop près : seul un pas qui éloigne est permis.
    if (before < reach - 1e-6) {
      if (d < before) (x = p.x), (z = p.z);
      continue;
    }
    // Sinon, glisser sur le cercle de portée plutôt que s'arrêter net.
    x = s.x + ((x - s.x) * reach) / d;
    z = s.z + ((z - s.z) * reach) / d;
  }
  // Glisser le long des murs : chaque axe est essayé séparément.
  if (free(x, p.z)) p.x = x;
  if (free(p.x, z)) p.z = z;
}

// Chemin par les allées, en contournant les détenteurs des autres dossiers.
export const route = (p, post) =>
  roads(p, post, posts.filter((s) => s !== post).map(({ x, z }) => ({ x, z, r: reach })));

// Trajet jusqu'à un poste par les allées, avec le cap du prochain point de
// passage et la distance restante, pour le bandeau d'objectif.
export function itinerary(p, post) {
  const path = route(p, post);
  return { ...bearingTo(p, path[0]), path, distance: length(p, path) };
}

// Conduite d'un bouton de lieu : tourner vers le prochain point de passage,
// puis avancer. Chaque appel fait un pas et répond « arrived », « blocked » ou
// « walking ». Le trajet est recalculé si le joueur est bloqué.
export function guide(post) {
  let path = null,
    retried = false;
  return function step(p, dt, still) {
    if (approach(p, post).ready) return "arrived";
    path ??= route(p, post);
    while (path.length > 1 && Math.hypot(path[0].x - p.x, path[0].z - p.z) < 0.9)
      path.shift();
    const { bearing } = bearingTo(p, path[0]);
    const turn = still
      ? bearing
      : Math.sign(bearing) * Math.min(Math.abs(bearing), Math.min(dt, 0.08) * 4);
    p.yaw += turn;
    p.pitch = still ? 0 : p.pitch * (1 - Math.min(1, Math.min(dt, 0.08) * 6));
    // Marcher une fois à peu près face au point visé ; s'arrêter si un mur bloque.
    if (Math.abs(bearing - turn) > 0.35) return "walking";
    const { x, z } = p;
    walk(p, 1, 0, dt, guidedPace);
    if (x !== p.x || z !== p.z) {
      retried = false;
      return "walking";
    }
    if (retried) return "blocked";
    retried = true;
    path = null;
    return "walking";
  };
}
