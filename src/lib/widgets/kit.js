// src/lib/widgets/kit.js
// Kit des figures interactives (widgets) d'OpenYourMath.
//
// Script autonome, sans module ni dépendance autre que KaTeX (facultatif) : la
// page /animation/<nom> l'intègre en ligne (voir widgets/page.js), et un
// diaporama ou une autre page peut le recopier de même, avec kit.css. Une figure
// s'enregistre par
//
//   OYMWidgets.define('nom', { meta, intro, state, mount(root, { kit, state }) { … } })
//
// meta ({ title, description, author, kit, concepts }) est écrit en dur : le site
// le lit sans exécuter la figure (voir widgets/source.js).
//
// et s'affiche dans tout élément <div data-widget="nom">, dont les attributs
// data-* remplacent les valeurs de `state` (data-deg="45" donne state.deg = 45).
// Le kit fournit le repère SVG, les commandes, la mise en page et les couleurs ;
// le fichier de la figure ne contient que ses mathématiques, ses commandes et
// ses textes. Les formules s'écrivent \( … \) et \[ … \] : KaTeX les rend s'il
// est chargé, sinon elles restent en LaTeX.
//
// Le repère (Plot) et les commandes reprennent le noyau des diaporamas OPTRN
// (slides/_commun/kit.js), aux mêmes noms : une figure de diaporama se convertit
// sans réécrire son dessin.
//
// Contrat de version : meta.kit nomme la version du kit pour laquelle la figure
// est écrite. Une version ne fait qu'ajouter : les fonctions existantes gardent
// leur nom, leurs arguments et leur comportement. Un changement incompatible
// crée la version suivante, et le kit continue d'afficher les figures écrites
// pour les précédentes. Une figure qui attend une version plus récente que celle
// chargée affiche un message au lieu de s'exécuter. Garder VERSION égal à
// KIT_VERSION de widgets/source.js.

(function (global) {
  'use strict';

  // 1 : repère 2D, commandes, mise en page. 2 : repère 3D (kit.plot3d).
  const VERSION = 2;
  const doc = global.document;
  const SVGNS = 'http://www.w3.org/2000/svg';
  let uid = 0;

  const DELIMITERS = [
    { left: '\\[', right: '\\]', display: true },
    { left: '\\(', right: '\\)', display: false },
  ];

  /** Rend les formules d'un élément, si KaTeX est là. */
  function math(el) {
    if (typeof global.renderMathInElement === 'function') {
      global.renderMathInElement(el, { delimiters: DELIMITERS, throwOnError: false });
    }
    return el;
  }

  function svg(tag, attrs, parent) {
    const e = doc.createElementNS(SVGNS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.append(e);
    return e;
  }

  /** Élément HTML ; `content` est du HTML dont les formules sont rendues. */
  function html(tag, attrs, parent, content) {
    const e = doc.createElement(tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.append(e);
    if (content != null) put(e, content);
    return e;
  }

  /** Remplace le contenu d'un élément et rend ses formules. */
  function put(el, content) {
    el.innerHTML = content;
    return math(el);
  }

  const SUPERSCRIPTS = { '-': '⁻', '+': '', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };

  /** Nombre à la française : virgule décimale, signe moins, notation scientifique hors de [1e-3, 1e5[. */
  function fmt(x, d = 3) {
    if (!Number.isFinite(x)) return x > 0 ? '+∞' : x < 0 ? '−∞' : '—';
    if ((x !== 0 && Math.abs(x) < 1e-3) || Math.abs(x) >= 1e5) {
      const [m, e] = x.toExponential(2).split('e');
      return m.replace('-', '−').replace('.', ',') + '·10' + [...e].map((c) => SUPERSCRIPTS[c]).join('');
    }
    return String(+x.toFixed(d)).replace('-', '−').replace('.', ',');
  }

  /** Nombre pour une formule TeX : virgule décimale « {,} ». */
  const tn = (x, d = 3) => fmt(x, d).replace(',', '{,}');

  /** Graduations rondes de [a, b] : pas de 1, 2 ou 5 × 10^k, au plus 9 valeurs. */
  function niceTicks(a, b) {
    const out = [];
    const s = Math.pow(10, Math.floor(Math.log10((b - a) / 6)));
    const st = [1, 2, 5, 10].map((k) => k * s).find((k) => (b - a) / k <= 8);
    for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + 1e-9; v += st) out.push(+v.toFixed(10));
    return out;
  }

  // Pointes de flèche : nom → couleur (variables de kit.css).
  const HEADS = { ah: '--oym-accent', ahk: '--oym-ink', aht: '--oym-brand' };

  /**
   * Repère SVG : coordonnées « données » → pixels du viewBox, avec calques
   * découpés au cadre. La figure prend la largeur de son conteneur (au plus
   * `maxWidth` pixels) et garde ses proportions.
   */
  class Plot {
    constructor(parent, { w, h, x, y, margins, labels = [], ticks = {}, grid = true, zero = true, maxWidth, title }) {
      const m = { l: 44, r: 14, t: 14, b: 34, ...margins };
      Object.assign(this, { w, h, xr: x, yr: y, m, gs: {} });
      this.svg = svg('svg', { viewBox: `0 0 ${w} ${h}`, class: 'plot', role: 'img' }, parent);
      if (title) this.svg.setAttribute('aria-label', title);
      if (maxWidth) this.svg.style.maxWidth = `${maxWidth}px`;
      this.id = `oym-clip${++uid}`;
      const defs = svg('defs', {}, this.svg);
      svg('rect', { x: m.l, y: m.t, width: w - m.l - m.r, height: h - m.t - m.b }, svg('clipPath', { id: this.id }, defs));
      for (const [id, color] of Object.entries(HEADS)) {
        const marker = svg('marker', { id: this.id + id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs);
        svg('path', { d: 'M0,0 L10,5 L0,10 z', style: `fill:var(${color})` }, marker);
      }
      this.back = svg('g', {}, this.svg); // quadrillage et axes
      this.axes({ xt: ticks.x, yt: ticks.y, xl: labels[0], yl: labels[1], grid, zero });
    }

    X(x) {
      const m = this.m;
      return m.l + ((x - this.xr[0]) / (this.xr[1] - this.xr[0])) * (this.w - m.l - m.r);
    }

    Y(y) {
      const m = this.m;
      return this.h - m.b - ((y - this.yr[0]) / (this.yr[1] - this.yr[0])) * (this.h - m.t - m.b);
    }

    /** Position (en coordonnées données) d'un événement souris ou tactile. */
    at(ev) {
      const p = this.svg.createSVGPoint();
      p.x = ev.clientX;
      p.y = ev.clientY;
      const q = p.matrixTransform(this.svg.getScreenCTM().inverse());
      const m = this.m;
      return [
        this.xr[0] + ((q.x - m.l) / (this.w - m.l - m.r)) * (this.xr[1] - this.xr[0]),
        this.yr[0] + ((this.h - m.b - q.y) / (this.h - m.t - m.b)) * (this.yr[1] - this.yr[0]),
      ];
    }

    /** Calque nommé, vidé à chaque appel (clip : découpé au cadre du repère). */
    layer(name, clip = true) {
      let g = this.gs[name];
      if (!g) g = this.gs[name] = svg('g', clip ? { 'clip-path': `url(#${this.id})` } : {}, this.svg);
      g.replaceChildren();
      return g;
    }

    axes({ xt, yt, xl, yl, grid = true, zero = true } = {}) {
      const g = this.back;
      const m = this.m;
      g.replaceChildren();
      const [x0, x1] = this.xr;
      const [y0, y1] = this.yr;
      for (const v of xt || niceTicks(x0, x1)) {
        if (grid) svg('line', { x1: this.X(v), x2: this.X(v), y1: m.t, y2: this.h - m.b, class: 'grid' }, g);
        svg('text', { x: this.X(v), y: this.h - m.b + 17, 'text-anchor': 'middle', class: 'tick' }, g).textContent = fmt(v, 2);
      }
      for (const v of yt || niceTicks(y0, y1)) {
        if (grid) svg('line', { y1: this.Y(v), y2: this.Y(v), x1: m.l, x2: this.w - m.r, class: 'grid' }, g);
        svg('text', { x: m.l - 7, y: this.Y(v) + 4, 'text-anchor': 'end', class: 'tick' }, g).textContent = fmt(v, 2);
      }
      svg('rect', { x: m.l, y: m.t, width: this.w - m.l - m.r, height: this.h - m.t - m.b, class: 'axis' }, g);
      if (zero) {
        if (x0 < 0 && x1 > 0) svg('line', { x1: this.X(0), x2: this.X(0), y1: m.t, y2: this.h - m.b, class: 'axis', opacity: 0.5 }, g);
        if (y0 < 0 && y1 > 0) svg('line', { y1: this.Y(0), y2: this.Y(0), x1: m.l, x2: this.w - m.r, class: 'axis', opacity: 0.5 }, g);
      }
      if (xl) this.label(g, this.w - m.r - 4, this.h - m.b - 16, xl, 'end');
      if (yl) this.label(g, m.l + 6, m.t + 14, yl, 'start');
    }

    /** Étiquette HTML (formules permises), position en pixels du viewBox. */
    label(g, px, py, s, anchor = 'start', cls = '') {
      const w = 300;
      const h = 30;
      const x = anchor === 'end' ? px - w : anchor === 'middle' ? px - w / 2 : px;
      const fo = svg('foreignObject', { x, y: py - h / 2, width: w, height: h }, g);
      const justify = anchor === 'end' ? 'flex-end' : anchor === 'middle' ? 'center' : 'flex-start';
      html('div', { class: `fo-in ${cls}`, style: `justify-content:${justify}` }, fo, `<span>${s}</span>`);
      return fo;
    }

    /** Étiquette en coordonnées données, décalée de (dx, dy) pixels. */
    math(g, x, y, s, cls = '', anchor = 'start', dx = 0, dy = 0) {
      return this.label(g, this.X(x) + dx, this.Y(y) + dy, s, anchor, cls);
    }

    /** Nouvelle plage (puis rappeler axes()). */
    range(xr, yr) {
      this.xr = xr;
      this.yr = yr;
    }

    /** Carte de couleur : une cellule par point d'une grille n×n, color(valeur) → couleur CSS. */
    heat(g, f, n, color) {
      const [x0, x1] = this.xr;
      const [y0, y1] = this.yr;
      const dx = (x1 - x0) / n;
      const dy = (y1 - y0) / n;
      const m = this.m;
      const wpx = (this.w - m.l - m.r) / n + 0.6;
      const hpx = (this.h - m.t - m.b) / n + 0.6;
      for (let j = 0; j < n; j++) {
        for (let i = 0; i < n; i++) {
          const v = f(x0 + (i + 0.5) * dx, y0 + (j + 0.5) * dy);
          svg('rect', { x: this.X(x0 + i * dx).toFixed(1), y: (this.Y(y0 + (j + 1) * dy) - 0.3).toFixed(1), width: wpx.toFixed(1), height: hpx.toFixed(1), fill: color(v) }, g);
        }
      }
    }

    /** Ligne brisée par les points [[x, y], …] (coordonnées données). */
    poly(g, pts, cls = 'path') {
      const d = pts.map((p, i) => `${i ? 'L' : 'M'}${this.X(p[0]).toFixed(1)} ${this.Y(p[1]).toFixed(1)}`).join('');
      return svg('path', { d, class: cls }, g);
    }

    /** Graphe de f sur [a, b], d'un seul tenant. */
    fn(g, f, a, b, n = 200, cls = 'curve') {
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const x = a + ((b - a) * i) / n;
        pts.push([x, f(x)]);
      }
      return this.poly(g, pts, cls);
    }

    /**
     * Graphe de f sur [a, b], coupé là où f n'est pas définie, part très loin
     * du cadre ou saute de plus d'une hauteur de cadre (asymptotes, sauts).
     */
    graph(g, f, a, b, { n = 400, cls = 'curve' } = {}) {
      const [y0, y1] = this.yr;
      const span = y1 - y0;
      const pieces = [];
      let piece = [];
      const cut = () => {
        if (piece.length > 1) pieces.push(piece);
        piece = [];
      };
      for (let i = 0; i <= n; i++) {
        const x = a + ((b - a) * i) / n;
        const v = f(x);
        if (!Number.isFinite(v) || v < y0 - 4 * span || v > y1 + 4 * span) {
          cut();
          continue;
        }
        if (piece.length && Math.abs(v - piece[piece.length - 1][1]) > span) cut();
        piece.push([x, v]);
      }
      cut();
      return pieces.map((p) => this.poly(g, p, cls));
    }

    dot(g, x, y, r = 6, cls = 'pt') {
      return svg('circle', { cx: this.X(x), cy: this.Y(y), r, class: cls }, g);
    }

    line(g, x1, y1, x2, y2, cls = 'ref') {
      return svg('line', { x1: this.X(x1), y1: this.Y(y1), x2: this.X(x2), y2: this.Y(y2), class: cls }, g);
    }

    /** Flèche ; head : 'aht' (vert d'eau), 'ah' (orange), 'ahk' (encre). */
    arrow(g, x1, y1, x2, y2, cls = 'gr', head = 'aht') {
      return svg('line', { x1: this.X(x1), y1: this.Y(y1), x2: this.X(x2), y2: this.Y(y2), class: cls, 'marker-end': `url(#${this.id}${head})` }, g);
    }

    text(g, x, y, s, cls = '', anchor = 'start', dx = 0, dy = 0) {
      const t = svg('text', { x: this.X(x) + dx, y: this.Y(y) + dy, 'text-anchor': anchor, class: cls, 'font-size': 16 }, g);
      t.textContent = s;
      return t;
    }

    /**
     * Lignes de niveau : segments de marching squares, un <path> par niveau.
     * skip(x0, y0, x1, y1) renvoie true pour ignorer une cellule (discontinuité de f).
     */
    contours(g, f, levels, n = 110, cls = 'lvl', skip = null) {
      const [x0, x1] = this.xr;
      const [y0, y1] = this.yr;
      const dx = (x1 - x0) / n;
      const dy = (y1 - y0) / n;
      const v = [];
      for (let j = 0; j <= n; j++) {
        const r = [];
        for (let i = 0; i <= n; i++) r.push(f(x0 + i * dx, y0 + j * dy));
        v.push(r);
      }
      for (const L of levels) {
        let d = '';
        const cut = (a, b, pa, pb) => {
          const t = (L - a) / (b - a);
          return [pa[0] + t * (pb[0] - pa[0]), pa[1] + t * (pb[1] - pa[1])];
        };
        for (let j = 0; j < n; j++) {
          for (let i = 0; i < n; i++) {
            const a = v[j][i];
            const b = v[j][i + 1];
            const c = v[j + 1][i + 1];
            const e = v[j + 1][i];
            const A = [x0 + i * dx, y0 + j * dy];
            const B = [x0 + (i + 1) * dx, y0 + j * dy];
            const C = [x0 + (i + 1) * dx, y0 + (j + 1) * dy];
            const D = [x0 + i * dx, y0 + (j + 1) * dy];
            if (skip && skip(A[0], A[1], C[0], C[1])) continue;
            const code = (a > L ? 1 : 0) | (b > L ? 2 : 0) | (c > L ? 4 : 0) | (e > L ? 8 : 0);
            if (code === 0 || code === 15) continue;
            const bot = () => cut(a, b, A, B);
            const rig = () => cut(b, c, B, C);
            const top = () => cut(e, c, D, C);
            const lef = () => cut(a, e, A, D);
            const segments = {
              1: [[lef, bot]], 14: [[lef, bot]], 2: [[bot, rig]], 13: [[bot, rig]],
              3: [[lef, rig]], 12: [[lef, rig]], 4: [[rig, top]], 11: [[rig, top]],
              6: [[bot, top]], 9: [[bot, top]], 7: [[lef, top]], 8: [[lef, top]],
              5: [[lef, top], [bot, rig]], 10: [[lef, bot], [top, rig]],
            }[code];
            for (const [p, q] of segments.map(([s, t]) => [s(), t()])) {
              d += `M${this.X(p[0]).toFixed(1)} ${this.Y(p[1]).toFixed(1)}L${this.X(q[0]).toFixed(1)} ${this.Y(q[1]).toFixed(1)}`;
            }
          }
        }
        if (d) svg('path', { d, class: cls }, g);
      }
    }
  }

  // ---- Repère 3D (version 2) ----------------------------------------------

  const DEG = Math.PI / 180;

  /** Couleur CSS (#rrggbb ou rgb(…)) → [r, g, b] ; `fallback` sinon. */
  function rgb(css, fallback) {
    const s = (css || '').trim();
    let m = s.match(/^#([0-9a-f]{6})$/i);
    if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
    m = s.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
    return m ? [+m[1], +m[2], +m[3]] : fallback;
  }

  /** Garde la partie du polygone [[x, y, z], …] où k·(z − c) ≥ 0 (k = ±1). */
  function clipZ(pts, c, k) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const q = pts[(i + 1) % pts.length];
      const pin = k * (p[2] - c) >= 0;
      const qin = k * (q[2] - c) >= 0;
      if (pin) out.push(p);
      if (pin !== qin) {
        const t = (c - p[2]) / (q[2] - p[2]);
        out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1]), c]);
      }
    }
    return out;
  }

  // Lumière (repère de l'œil : droite, haut, vers l'œil), venue d'en haut à gauche.
  const LIGHT = (() => {
    const l = [-0.35, 0.55, 0.76];
    const n = Math.hypot(...l);
    return l.map((c) => c / n);
  })();

  /**
   * Repère 3D : la boîte [x] × [y] × [z] en projection orthogonale, que l'on
   * fait tourner en la faisant glisser (souris, doigt) ou aux flèches du clavier.
   * Les objets des calques (facettes de surface, segments de courbe, points) sont
   * triés du plus loin au plus proche à chaque vue : ce qui passe derrière la
   * surface est caché. Les étiquettes (KaTeX) restent devant.
   *
   * view : [azimut, élévation] en degrés, comme view={az}{el} de pgfplots ;
   * box : demi-côtés de la boîte affichée, relatifs ; rotate: false fige la vue ;
   * onView(az, el) est appelée à chaque changement de vue.
   */
  class Plot3 {
    constructor(parent, { w = 440, h = 440, x, y, z, box = [1, 1, 0.8], view = [30, 25], labels = [], ticks = {}, zoom = 1, maxWidth, title, rotate = true, hint = true, onView } = {}) {
      Object.assign(this, { w, h, xr: x, yr: y, zr: z, box, ticks, onView, layers: new Map(), pool: [], pending: false });
      [this.az, this.el] = view;
      // Échelle fixe : la boîte tient dans le cadre quelle que soit la vue.
      const m = 46;
      this.s = zoom * Math.min((w / 2 - m) / Math.hypot(box[0], box[1]), (h / 2 - m) / Math.hypot(...box));
      this.svg = svg('svg', { viewBox: `0 0 ${w} ${h}`, class: 'plot plot3', role: 'img' }, parent);
      if (title) this.svg.setAttribute('aria-label', title);
      if (maxWidth) this.svg.style.maxWidth = `${maxWidth}px`;
      this.back = svg('g', {}, this.svg); // faces du fond, quadrillage, graduations
      this.scene = svg('g', {}, this.svg); // objets triés par profondeur
      this.top = svg('g', {}, this.svg); // étiquettes
      this.axisTags = [0, 1, 2].map((k) => labels[k] && this.tag(this.top, labels[k], 'm'));
      const style = global.getComputedStyle(this.svg);
      const read = (name, fallback) => rgb(style.getPropertyValue(name), fallback);
      this.ramp = [read('--oym-surface-low', [58, 143, 143]), read('--oym-surface-mid', [246, 241, 231]), read('--oym-surface-high', [184, 93, 63])];
      if (rotate) {
        this.interact();
        if (hint) html('div', { class: 'oym-legend oym-hint' }, parent, 'Faire glisser la figure, ou utiliser les flèches du clavier, pour la tourner.');
      }
      this.render();
    }

    /** Coordonnées données → boîte normalisée [−bx, bx] × [−by, by] × [−bz, bz]. */
    norm(x, y, z) {
      const r = [this.xr, this.yr, this.zr];
      return [x, y, z].map((v, k) => this.box[k] * ((2 * (v - r[k][0])) / (r[k][1] - r[k][0]) - 1));
    }

    /** Rotation de la vue : [droite, haut, vers l'œil] d'un vecteur de la boîte normalisée. */
    turn([u, v, w]) {
      const [ca, sa, ce, se] = this.trig;
      const v1 = -sa * u + ca * v;
      return [ca * u + sa * v, ce * w + se * v1, se * w - ce * v1];
    }

    /** Point de la boîte normalisée → [px, py, profondeur] (la profondeur croît vers l'œil). */
    eye(p) {
      const [a, b, c] = this.turn(p);
      return [this.w / 2 + this.s * a, this.h / 2 - this.s * b, c];
    }

    /** Point en coordonnées données → [px, py, profondeur]. */
    project(x, y, z) {
      return this.eye(this.norm(x, y, z));
    }

    /** Vue courante [azimut, élévation], en degrés. */
    get angles() {
      return [this.az, this.el];
    }

    /** Change la vue (azimut modulo 360, élévation entre −90 et 90). */
    view(az, el = this.el) {
      this.az = ((az % 360) + 360) % 360;
      this.el = Math.max(-90, Math.min(90, el));
      this.render();
      if (this.onView) this.onView(this.az, this.el);
    }

    /** Calque nommé, vidé à chaque appel ; ses objets sont redessinés à chaque vue. */
    layer(name) {
      let g = this.layers.get(name);
      if (!g) this.layers.set(name, (g = { items: [], tags: [] }));
      g.items.length = 0;
      for (const t of g.tags) t.fo.remove();
      g.tags.length = 0;
      this.update();
      return g;
    }

    /** Surface z = f(x, y) sur [x] × [y] (le repère par défaut), n × ny mailles, coupée aux bornes de z. */
    surface(g, f, { n = 30, ny = n, x = this.xr, y = this.yr } = {}) {
      const [z0, z1] = this.zr;
      const grid = [];
      for (let j = 0; j <= ny; j++) {
        const row = [];
        for (let i = 0; i <= n; i++) {
          const px = x[0] + ((x[1] - x[0]) * i) / n;
          const py = y[0] + ((y[1] - y[0]) * j) / ny;
          row.push([px, py, f(px, py)]);
        }
        grid.push(row);
      }
      for (let j = 0; j < ny; j++) {
        for (let i = 0; i < n; i++) {
          const quad = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]];
          if (!quad.every((p) => Number.isFinite(p[2]))) continue;
          const pts = clipZ(clipZ(quad, z0, 1), z1, -1);
          if (pts.length < 3) continue;
          const [a, b, c, d] = quad.map((p) => this.norm(...p));
          const e = [0, 1, 2].map((k) => c[k] - a[k]);
          const r = [0, 1, 2].map((k) => d[k] - b[k]);
          const nv = [e[1] * r[2] - e[2] * r[1], e[2] * r[0] - e[0] * r[2], e[0] * r[1] - e[1] * r[0]];
          const len = Math.hypot(...nv) || 1;
          const mean = quad.reduce((s, p) => s + p[2], 0) / 4;
          g.items.push({
            kind: 'face',
            pts: pts.map((p) => this.norm(...p)),
            normal: nv.map((v) => v / len),
            t: Math.max(0, Math.min(1, (mean - z0) / (z1 - z0))),
          });
        }
      }
      this.update();
    }

    /** Ligne brisée par les points [[x, y, z], …] ; les morceaux qui sortent de la boîte sont omis. */
    poly(g, pts, cls = 'curve', { over = false } = {}) {
      const r = [this.xr, this.yr, this.zr];
      const inside = (p) => p.every((v, k) => Number.isFinite(v) && v >= r[k][0] - 1e-9 && v <= r[k][1] + 1e-9);
      for (let i = 1; i < pts.length; i++) {
        if (!inside(pts[i - 1]) || !inside(pts[i])) continue;
        g.items.push({ kind: 'seg', pts: [this.norm(...pts[i - 1]), this.norm(...pts[i])], cls, over });
      }
      this.update();
    }

    /** Courbe paramétrée t ↦ F(t) = [x, y, z] sur [a, b]. */
    curve(g, F, a, b, { n = 160, cls = 'curve', over } = {}) {
      const pts = [];
      for (let i = 0; i <= n; i++) pts.push(F(a + ((b - a) * i) / n));
      this.poly(g, pts, cls, { over });
    }

    /** Segment de p à q ([x, y, z]), découpé en n morceaux pour passer devant ou derrière la surface. */
    line(g, p, q, cls = 'ref', { n = 24, over } = {}) {
      this.curve(g, (t) => p.map((c, k) => c + t * (q[k] - c)), 0, 1, { n, cls, over });
    }

    dot(g, x, y, z, r = 6, cls = 'pt', { over = false } = {}) {
      g.items.push({ kind: 'dot', pts: [this.norm(x, y, z)], r, cls, over });
      this.update();
    }

    /** Étiquette (formules permises) au point (x, y, z), décalée de (dx, dy) pixels, toujours devant. */
    math(g, x, y, z, s, cls = '', anchor = 'start', dx = 0, dy = 0) {
      const tag = Object.assign(this.tag(this.top, s, cls), { p: this.norm(x, y, z), anchor, dx, dy });
      g.tags.push(tag);
      this.update();
      return tag.fo;
    }

    tag(parent, s, cls) {
      const fo = svg('foreignObject', { width: 300, height: 30 }, parent);
      return { fo, inner: html('div', { class: `fo-in ${cls}` }, fo, `<span>${s}</span>`) };
    }

    place(tag, px, py, anchor) {
      const x = anchor === 'end' ? px - 300 : anchor === 'middle' ? px - 150 : px;
      tag.fo.setAttribute('x', x.toFixed(1));
      tag.fo.setAttribute('y', (py - 15).toFixed(1));
      tag.inner.style.justifyContent = anchor === 'end' ? 'flex-end' : anchor === 'middle' ? 'center' : 'flex-start';
    }

    /** Redessin groupé : un seul rendu après une suite de tracés. */
    update() {
      if (this.pending) return;
      this.pending = true;
      queueMicrotask(() => {
        this.pending = false;
        this.render();
      });
    }

    /** Faire glisser (souris, doigt) ou flèches du clavier : la vue tourne. */
    interact() {
      const el = this.svg;
      el.setAttribute('tabindex', '0');
      el.setAttribute('aria-roledescription', 'figure orientable');
      let last = null;
      let next = null;
      let frame = 0;
      const go = () => {
        frame = 0;
        const [a, e] = next;
        next = null;
        this.view(a, e);
      };
      el.addEventListener('pointerdown', (ev) => {
        ev.preventDefault(); // pas de sélection du texte des graduations
        el.focus({ preventScroll: true });
        last = [ev.clientX, ev.clientY];
        el.setPointerCapture(ev.pointerId);
        el.classList.add('on');
      });
      el.addEventListener('pointermove', (ev) => {
        if (!last) return;
        const k = 300 / (el.getBoundingClientRect().width || 300); // degrés par pixel
        const [a, e] = next || [this.az, this.el];
        next = [a - (ev.clientX - last[0]) * k, Math.max(-90, Math.min(90, e + (ev.clientY - last[1]) * k))];
        last = [ev.clientX, ev.clientY];
        if (!frame) frame = global.requestAnimationFrame(go);
      });
      const end = () => {
        last = null;
        el.classList.remove('on');
      };
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
      el.addEventListener('keydown', (ev) => {
        const step = { ArrowLeft: [5, 0], ArrowRight: [-5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[ev.key];
        if (!step) return;
        ev.preventDefault();
        this.view(this.az + step[0], this.el + step[1]);
      });
    }

    /** Couleur d'une facette : sa hauteur sur la rampe de kit.css, éclairée selon son inclinaison. */
    shade(face) {
      const [lo, mid, hi] = this.ramp;
      const t = face.t;
      const [A, B, u] = t < 0.5 ? [lo, mid, t * 2] : [mid, hi, t * 2 - 1];
      const n = this.turn(face.normal);
      const light = 0.62 + 0.38 * Math.abs(n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
      const c = A.map((v, k) => Math.round((v + u * (B[k] - v)) * light));
      return `rgb(${c[0]},${c[1]},${c[2]})`;
    }

    /** Faces du fond (les plus éloignées de l'œil), quadrillage, graduations et noms des axes. */
    frame() {
      const g = this.back;
      g.replaceChildren();
      const B = this.box;
      const r = [this.xr, this.yr, this.zr];
      // Au plus 6 graduations par arête : la boîte est petite, et vue de biais.
      const sparse = (a, b) => {
        const ticks = niceTicks(a, b);
        return ticks.length > 6 ? ticks.filter((_, i) => i % 2 === (ticks.length % 2 ? 0 : 1)) : ticks;
      };
      const tickSets = [this.ticks.x, this.ticks.y, this.ticks.z].map((t, k) => t || sparse(...r[k]));
      const toN = (k, v) => B[k] * ((2 * (v - r[k][0])) / (r[k][1] - r[k][0]) - 1);
      const point = (k, v, rest) => {
        const p = [...rest];
        p[k] = v;
        return p;
      };
      const d = (pts) => 'M' + pts.map((p) => this.eye(p).slice(0, 2).map((c) => c.toFixed(1)).join(' ')).join('L');
      // Côté du fond de chaque axe : la face ±B[k] la plus éloignée de l'œil.
      const back = [0, 1, 2].map((k) => (this.eye(point(k, B[k], [0, 0, 0]))[2] > 0 ? -1 : 1));
      for (let k = 0; k < 3; k++) {
        const [i, j] = [0, 1, 2].filter((m) => m !== k);
        const corner = (si, sj) => point(j, sj * B[j], point(i, si * B[i], point(k, back[k] * B[k], [0, 0, 0])));
        svg('path', { d: d([corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)]) + 'Z', class: 'pane' }, g);
        for (const [m, o] of [[i, j], [j, i]]) {
          for (const v of tickSets[m]) {
            const p = point(m, toN(m, v), point(k, back[k] * B[k], [0, 0, 0]));
            svg('path', { d: d([point(o, -B[o], p), point(o, B[o], p)]), class: 'grid' }, g);
          }
        }
      }
      // Arêtes graduées : x et y sur le bas de la face avant, z sur l'arête verticale la plus à gauche.
      const verticals = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * B[0], b * B[1], 0]);
      const left = verticals.reduce((p, q) => (this.eye(p)[0] <= this.eye(q)[0] ? p : q));
      const edges = [
        [0, [0, -back[1] * B[1], back[2] * B[2]]],
        [1, [-back[0] * B[0], 0, back[2] * B[2]]],
        [2, left],
      ];
      for (const [k, base] of edges) {
        const mid = this.eye(point(k, 0, base));
        let ux = mid[0] - this.w / 2;
        let uy = mid[1] - this.h / 2;
        const len = Math.hypot(ux, uy) || 1;
        ux /= len;
        uy /= len;
        const anchor = ux > 0.35 ? 'start' : ux < -0.35 ? 'end' : 'middle';
        for (const v of tickSets[k]) {
          const q = this.eye(point(k, toN(k, v), base));
          svg('text', { x: (q[0] + 13 * ux).toFixed(1), y: (q[1] + 13 * uy + 4).toFixed(1), 'text-anchor': anchor, class: 'tick' }, g).textContent = fmt(v, 2);
        }
        if (!this.axisTags[k]) continue;
        if (k === 2) {
          // Nom de l'axe vertical au-dessus de son arête : un nom long comme
          // f(x, y) ne déborde pas du cadre à gauche.
          const top = this.eye(point(2, B[2], base));
          this.place(this.axisTags[k], top[0], top[1] - 18, 'middle');
        } else this.place(this.axisTags[k], mid[0] + 38 * ux, mid[1] + 38 * uy, anchor);
      }
    }

    render() {
      const a = this.az * DEG;
      const e = this.el * DEG;
      this.trig = [Math.cos(a), Math.sin(a), Math.cos(e), Math.sin(e)];
      this.frame();
      const drawn = [];
      for (const g of this.layers.values()) {
        for (const it of g.items) {
          const q = it.pts.map((p) => this.eye(p));
          let depth = q.reduce((s, p) => s + p[2], 0) / q.length;
          // Une courbe ou un point posé sur la surface passe devant sa facette.
          if (it.kind !== 'face') depth = it.over ? Infinity : depth + (it.kind === 'dot' ? 0.08 : 0.05);
          drawn.push({ it, q, depth });
        }
      }
      drawn.sort((p, q) => p.depth - q.depth);
      while (this.pool.length < drawn.length) this.pool.push(svg('path', {}, this.scene));
      drawn.forEach(({ it, q }, i) => {
        const el = this.pool[i];
        const xy = q.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`);
        if (it.kind === 'face') {
          el.setAttribute('d', `M${xy.join('L')}Z`);
          el.setAttribute('class', 'face');
          el.setAttribute('fill', this.shade(it));
          return;
        }
        el.removeAttribute('fill');
        el.setAttribute('class', it.cls);
        if (it.kind === 'seg') el.setAttribute('d', `M${xy[0]}L${xy[1]}`);
        else {
          const [px, py] = q[0];
          el.setAttribute('d', `M${(px - it.r).toFixed(1)} ${py.toFixed(1)}a${it.r} ${it.r} 0 1 0 ${2 * it.r} 0a${it.r} ${it.r} 0 1 0 ${-2 * it.r} 0`);
        }
      });
      for (let i = drawn.length; i < this.pool.length; i++) {
        this.pool[i].removeAttribute('d');
        this.pool[i].removeAttribute('fill');
      }
      for (const g of this.layers.values()) {
        for (const t of g.tags) {
          const [px, py] = this.eye(t.p);
          this.place(t, px + t.dx, py + t.dy, t.anchor);
        }
      }
    }
  }

  // ---- Mise en page et commandes ------------------------------------------

  /**
   * Deux colonnes, dans les proportions `ratio`, empilées quand la figure a
   * moins de 720 pixels de large (kit.css). Renvoie [gauche, droite].
   */
  function columns(parent, { ratio = [1, 1] } = {}) {
    const box = html('div', { class: 'oym-cols', style: `--oym-cols:minmax(0,${ratio[0]}fr) minmax(0,${ratio[1]}fr)` }, parent);
    return [html('div', {}, box), html('div', {}, box)];
  }

  /** Rangée de commandes (column : les unes sous les autres). */
  function controls(parent, { column = false } = {}) {
    return html('div', { class: column ? 'oym-controls column' : 'oym-controls' }, parent);
  }

  /** Zone de lecture des valeurs, remplie par put(). */
  function output(parent) {
    return html('div', { class: 'oym-readout', 'aria-live': 'polite' }, parent);
  }

  /** Curseur avec sa valeur affichée : renvoie { el, input, set(v), value }. */
  function slider(parent, { label, min, max, step = 'any', value, onInput, show = (v) => fmt(v, 2) }) {
    const lab = html('label', {}, parent);
    html('span', {}, lab, label);
    const input = html('input', { type: 'range', min, max, step, value }, lab);
    const out = html('output', { class: 'oym-value' }, lab);
    const update = () => {
      out.textContent = show(+input.value);
    };
    input.addEventListener('input', () => {
      update();
      onInput(+input.value);
    });
    update();
    return {
      el: lab,
      input,
      set(v) {
        input.value = v;
        update();
      },
      get value() {
        return +input.value;
      },
    };
  }

  function button(parent, content, onClick, cls = 'oym-action') {
    const b = html('button', { type: 'button', class: cls }, parent, content);
    b.addEventListener('click', onClick);
    return b;
  }

  /** Boutons exclusifs : opts = [[valeur, contenu], …] ; renvoie { set(valeur) }. */
  function segmented(parent, opts, onPick) {
    const box = html('span', { class: 'oym-seg', role: 'group' }, parent);
    const buttons = {};
    const pick = (v) => {
      for (const k in buttons) {
        buttons[k].classList.toggle('on', k === String(v));
        buttons[k].setAttribute('aria-pressed', k === String(v));
      }
    };
    for (const [v, content] of opts) {
      buttons[v] = button(box, content, () => {
        pick(v);
        onPick(v);
      }, '');
    }
    return { set: pick };
  }

  const reducedMotion = Boolean(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /**
   * Lecture pas à pas, lancée par un bouton : start(tick) appelle tick() toutes
   * les `ms` jusqu'à ce qu'il renvoie false. Avec prefers-reduced-motion, le
   * rythme ralentit de moitié ; la lecture reste à la demande.
   */
  function ticker(ms = 550) {
    let timer = null;
    return {
      start(tick) {
        this.stop();
        timer = setInterval(() => {
          if (tick() === false) this.stop();
        }, reducedMotion ? 2 * ms : ms);
      },
      stop() {
        if (timer) {
          clearInterval(timer);
          timer = null;
        }
      },
      get on() {
        return timer !== null;
      },
    };
  }

  const kit = {
    svg, html, put, math, fmt, tn,
    plot: (parent, options) => new Plot(parent, options),
    plot3d: (parent, options) => new Plot3(parent, options),
    Plot, Plot3, columns, controls, output, slider, button, segmented, ticker, reducedMotion,
  };

  // ---- Enregistrement et affichage ----------------------------------------

  const registry = new Map();

  function define(name, spec) {
    registry.set(name, spec);
  }

  /** Version du kit attendue par la figure (1 quand meta ne la donne pas). */
  function wantedVersion(spec) {
    return (spec.meta && spec.meta.kit) || 1;
  }

  /** État initial : celui de la figure, remplacé par les attributs data-* de l'élément. */
  function readState(el, base) {
    const state = { ...base };
    for (const [key, raw] of Object.entries(el.dataset)) {
      if (key === 'widget') continue;
      const n = Number(raw);
      state[key] = raw.trim() !== '' && Number.isFinite(n) ? n : raw;
    }
    return state;
  }

  /** Affiche la figure nommée par data-widget dans `el` (une seule fois). */
  function mount(el) {
    if (el.oymWidget) return el.oymWidget;
    const name = el.dataset.widget;
    const spec = registry.get(name);
    if (!spec) {
      el.textContent = `Figure « ${name} » introuvable.`;
      return null;
    }
    if (!(wantedVersion(spec) <= VERSION)) {
      el.textContent = `La figure « ${name} » demande la version ${wantedVersion(spec)} du kit ; cette page charge la version ${VERSION}.`;
      return null;
    }
    const title = (spec.meta && spec.meta.title) || spec.title;
    el.classList.add('oym-widget');
    el.replaceChildren();
    if (title) el.setAttribute('aria-label', title);
    if (spec.intro) html('div', { class: 'oym-intro' }, el, spec.intro);
    const body = html('div', { class: 'oym-body' }, el);
    el.oymWidget = spec.mount(body, { kit, state: readState(el, spec.state), root: el }) || {};
    return el.oymWidget;
  }

  function mountAll(scope = doc) {
    scope.querySelectorAll('[data-widget]').forEach(mount);
  }

  /**
   * Page d'une seule figure (/animation/<nom>) : affiche la figure quand KaTeX
   * est chargé, puis signale sa hauteur à la page qui l'embarque.
   */
  function page() {
    const start = () => {
      mountAll();
      const first = doc.querySelector('[data-widget]');
      const spec = first && registry.get(first.dataset.widget);
      const title = spec && ((spec.meta && spec.meta.title) || spec.title);
      if (title) doc.title = title;
      if (global.parent === global) return;
      const report = () => {
        const height = Math.ceil(doc.documentElement.getBoundingClientRect().height);
        global.parent.postMessage({ oym: 'animation-size', height }, '*');
      };
      new ResizeObserver(report).observe(doc.body);
      report();
    };
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start);
    else start();
  }

  global.OYMWidgets = { version: VERSION, define, mount, mountAll, page, kit };
})(globalThis);
