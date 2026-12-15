// src/lib/actions/surfaceFigures.js
// Surfaces pgfplots d'un exercice en 3D. Le parseur (scripts/utils/pgfplots-surface.js)
// enveloppe le SVG d'une surface reconnue :
//
//   <span class="oym-surface3d" data-surface="/artifacts/surfaces/<uuid>-tikz_1.json"><img …></span>
//
// Quand l'emplacement approche de l'écran, on charge sa description (bornes,
// vue, noms des axes, valeurs déjà calculées : aucune expression n'est évaluée
// ici) et le kit des figures, puis le SVG laisse place à un repère 3D que l'on
// tourne au glisser. Un bouton rend l'image d'origine. En cas d'échec, le SVG reste.

const NEAR_SCREEN = '300px';

let kitLoading = null;

/** Kit des figures (src/lib/widgets/kit.js), chargé une fois, avec ses styles. */
function loadKit() {
  kitLoading ??= Promise.all([import('../widgets/kit.js'), import('../widgets/kit.css')])
    .then(() => globalThis.OYMWidgets.kit);
  return kitLoading;
}

/** Valeur de la grille au nœud le plus proche de (x, y) ; NaN hors de la surface. */
function gridLookup({ x, y, z }) {
  const nx = z[0].length - 1;
  const ny = z.length - 1;
  return (px, py) => {
    const i = Math.round(((px - x[0]) / (x[1] - x[0])) * nx);
    const j = Math.round(((py - y[0]) / (y[1] - y[0])) * ny);
    const v = z[j]?.[i];
    return v === null || v === undefined ? NaN : v;
  };
}

function draw(host, spec, kit) {
  const image = host.querySelector('img');
  const view = document.createElement('div');
  view.className = 'oym-widget oym-surface3d__view';
  host.append(view);
  const S = kit.plot3d(view, {
    w: 440, h: 440, x: spec.x, y: spec.y, z: spec.z, view: spec.view,
    labels: spec.labels, maxWidth: 520,
    title: image?.alt ? `${image.alt}, en 3D` : 'Surface en 3D',
  });
  // Dans une page qui défile, un glissement vertical fait défiler la page ;
  // le glissement horizontal fait tourner la figure, les flèches font le reste.
  S.svg.style.touchAction = 'pan-y';
  spec.plots.forEach((plot, index) => {
    const layer = S.layer(`trace${index}`);
    if (plot.kind === 'surface') {
      S.surface(layer, gridLookup(plot), { n: plot.z[0].length - 1, ny: plot.z.length - 1, x: plot.x, y: plot.y });
    } else if (plot.kind === 'curve') {
      // pgfplots trace les \addplot3 dans l'ordre, sans les trier en profondeur :
      // une courbe tracée après la surface reste visible, comme dans le PDF.
      S.poly(layer, plot.pts, 'path', { over: true });
    }
  });

  const bar = kit.controls(view);
  const [az, el] = spec.view;
  kit.button(bar, 'Vue initiale', () => S.view(az, el));
  kit.button(bar, 'Vue de dessus', () => S.view(0, 90));
  if (image) {
    const toggle = kit.button(bar, 'Image fixe', () => {
      const showImage = image.hidden;
      image.hidden = !showImage;
      S.svg.style.display = showImage ? 'none' : ''; // `hidden` n'existe pas sur un <svg>
      view.querySelector('.oym-hint')?.toggleAttribute('hidden', showImage);
      toggle.textContent = showImage ? 'Vue 3D' : 'Image fixe';
      toggle.setAttribute('aria-pressed', String(showImage));
    });
    toggle.setAttribute('aria-pressed', 'false');
    // L'image d'origine reste dans la page, masquée, juste au-dessus des boutons.
    view.insertBefore(image, bar);
    image.hidden = true;
  }
  host.classList.add('oym-surface3d--live');
}

async function enhance(host) {
  try {
    const [response, kit] = await Promise.all([fetch(host.dataset.surface), loadKit()]);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const spec = await response.json();
    if (spec.version !== 1 || !Array.isArray(spec.plots)) throw new Error('description inconnue');
    draw(host, spec, kit);
  } catch (error) {
    // Le SVG reste affiché : la figure fixe vaut mieux qu'un cadre vide.
    console.warn(`Surface 3D indisponible (${host.dataset.surface}) :`, error.message);
  }
}

let observer = null;

/** Prépare les surfaces sous `root` : chacune passe en 3D en approchant de l'écran. */
export function mountSurfaces(root) {
  if (!root || typeof window === 'undefined') return;
  const hosts = root.querySelectorAll('.oym-surface3d[data-surface]:not([data-enhanced])');
  if (!hosts.length) return;
  if (!('IntersectionObserver' in window)) return;
  observer ??= new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      enhance(entry.target);
    }
  }, { rootMargin: NEAR_SCREEN });
  for (const host of hosts) {
    host.dataset.enhanced = '';
    observer.observe(host);
  }
}
