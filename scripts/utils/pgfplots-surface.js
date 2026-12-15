// scripts/utils/pgfplots-surface.js
// Surfaces pgfplots → figure 3D de la version web.
//
// Une tikzpicture qui ne contient qu'un axe pgfplots fait de \addplot3 reconnus
// (surface z = f(x, y) en `surf`, courbe paramétrée d'une seule variable) est
// décrite en données : bornes du repère, vue, noms des axes (composés par KaTeX)
// et valeurs de chaque tracé, calculées ici sur la grille de pgfplots. La page
// d'exercice en fait un repère 3D orientable (src/lib/actions/surfaceFigures.js) ;
// le SVG compilé reste l'image de secours, et le PDF garde le TikZ.
//
// Tout ce qui n'est pas reconnu (autre commande, option inconnue, expression
// hors du sous-ensemble ci-dessous) laisse la figure en SVG : `reason` dit
// pourquoi. On ne devine pas une figure.
//
// Expressions : nombres, x et y (ou \x, \y), pi, e, + − * / ^, parenthèses et
// les fonctions de FUNCTIONS. Comme pgfmath, les fonctions trigonométriques
// travaillent en degrés, sauf avec l'option `trig format plots=rad`.

import katex from 'katex';

const MAX_SAMPLES = 60;
const DEFAULT_SAMPLES = 25; // valeur par défaut de pgfplots

// Options d'axe et de tracé sans effet sur la géométrie : elles règlent l'aspect
// du rendu pgfplots, que la version web remplace par celui du kit.
const COSMETIC = new Set([
  'width', 'height', 'colorbar', 'colorbar horizontal', 'grid', 'major grid style', 'minor grid style',
  'title', 'shader', 'faceted color', 'opacity', 'fill opacity', 'draw opacity', 'line width', 'mark', 'no marks',
  'thick', 'very thick', 'ultra thick', 'thin', 'very thin', 'semithick', 'dashed', 'dotted', 'solid',
  'smooth', 'point meta', 'point meta min', 'point meta max', 'z buffer', 'axis lines', 'axis lines*',
  'tick label style', 'label style', 'every axis label', 'xtick', 'ytick', 'ztick', 'enlargelimits',
  'black', 'red', 'blue', 'green', 'orange', 'gray', 'violet', 'purple', 'cyan', 'magenta', 'teal', 'brown',
  'color', 'draw', 'fill', 'surf', 'unbounded coords', 'restrict z to domain', 'restrict z to domain*',
]);
const COSMETIC_PREFIXES = ['colormap', 'mesh/', 'every ', 'legend', 'xlabel style', 'ylabel style', 'zlabel style', 'x tick', 'y tick', 'z tick'];

const isCosmetic = (key) => COSMETIC.has(key) || COSMETIC_PREFIXES.some((prefix) => key.startsWith(prefix));

// ---- Expressions pgfmath (sous-ensemble) ------------------------------------

const RAD = Math.PI / 180;

function functions(degrees) {
  const toRad = degrees ? (v) => v * RAD : (v) => v;
  const fromRad = degrees ? (v) => v / RAD : (v) => v;
  return {
    sin: [1, (v) => Math.sin(toRad(v))],
    cos: [1, (v) => Math.cos(toRad(v))],
    tan: [1, (v) => Math.tan(toRad(v))],
    asin: [1, (v) => fromRad(Math.asin(v))],
    acos: [1, (v) => fromRad(Math.acos(v))],
    atan: [1, (v) => fromRad(Math.atan(v))],
    atan2: [2, (a, b) => fromRad(Math.atan2(a, b))],
    deg: [1, (v) => v / RAD],
    rad: [1, (v) => v * RAD],
    exp: [1, Math.exp],
    ln: [1, Math.log],
    log10: [1, Math.log10],
    log2: [1, Math.log2],
    sqrt: [1, Math.sqrt],
    abs: [1, Math.abs],
    sinh: [1, Math.sinh],
    cosh: [1, Math.cosh],
    tanh: [1, Math.tanh],
    floor: [1, Math.floor],
    ceil: [1, Math.ceil],
    sign: [1, Math.sign],
    pow: [2, Math.pow],
    min: [2, Math.min],
    max: [2, Math.max],
  };
}

const CONSTANTS = { pi: Math.PI, e: Math.E };

function tokenize(source) {
  const tokens = [];
  const re = /\s*(?:(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)|\\?([A-Za-z][A-Za-z0-9]*)|([-+*/^(),]))/y;
  let index = 0;
  const text = source.trim();
  while (index < text.length) {
    re.lastIndex = index;
    const m = re.exec(text);
    if (!m) throw new Error(`caractère inattendu « ${text[index]} »`);
    index = re.lastIndex;
    if (m[1] !== undefined) tokens.push({ type: 'num', value: Number(m[1]) });
    else if (m[2] !== undefined) tokens.push({ type: 'id', value: m[2] });
    else tokens.push({ type: 'op', value: m[3] });
  }
  return tokens;
}

/**
 * Compile une expression pgfmath en fonction (x, y) → nombre, sans eval.
 * Renvoie aussi les variables employées.
 */
export function compileExpression(source, { degrees = true } = {}) {
  const tokens = tokenize(source);
  const FUNCTIONS = functions(degrees);
  const used = new Set();
  let pos = 0;
  const peek = () => tokens[pos];
  const isOp = (value) => peek()?.type === 'op' && peek().value === value;
  const expect = (value) => {
    if (!isOp(value)) throw new Error(`« ${value} » attendu`);
    pos++;
  };

  function expr() {
    let left = term();
    while (isOp('+') || isOp('-')) {
      const op = tokens[pos++].value;
      const a = left;
      const b = term();
      left = op === '+' ? (x, y) => a(x, y) + b(x, y) : (x, y) => a(x, y) - b(x, y);
    }
    return left;
  }

  function term() {
    let left = unary();
    while (isOp('*') || isOp('/')) {
      const op = tokens[pos++].value;
      const a = left;
      const b = unary();
      left = op === '*' ? (x, y) => a(x, y) * b(x, y) : (x, y) => a(x, y) / b(x, y);
    }
    return left;
  }

  // Comme pgfmath : −x^2 vaut −(x^2), et 2^−1 est permis.
  function unary() {
    if (isOp('-')) {
      pos++;
      const a = unary();
      return (x, y) => -a(x, y);
    }
    if (isOp('+')) {
      pos++;
      return unary();
    }
    return power();
  }

  function power() {
    const base = atom();
    if (!isOp('^')) return base;
    pos++;
    const exponent = unary();
    return (x, y) => Math.pow(base(x, y), exponent(x, y));
  }

  function atom() {
    const token = tokens[pos++];
    if (!token) throw new Error('expression incomplète');
    if (token.type === 'num') {
      const v = token.value;
      return () => v;
    }
    if (token.type === 'op' && token.value === '(') {
      const inner = expr();
      expect(')');
      return inner;
    }
    if (token.type === 'id') {
      const name = token.value;
      if (name === 'x' || name === 'y') {
        used.add(name);
        return name === 'x' ? (x) => x : (x, y) => y;
      }
      if (FUNCTIONS[name]) {
        const [arity, fn] = FUNCTIONS[name];
        expect('(');
        const args = [expr()];
        while (isOp(',')) {
          pos++;
          args.push(expr());
        }
        expect(')');
        if (args.length !== arity) throw new Error(`${name} attend ${arity} argument(s)`);
        return arity === 1 ? (x, y) => fn(args[0](x, y)) : (x, y) => fn(args[0](x, y), args[1](x, y));
      }
      if (name in CONSTANTS) {
        const v = CONSTANTS[name];
        return () => v;
      }
      throw new Error(`nom inconnu « ${name} »`);
    }
    throw new Error(`« ${token.value} » inattendu`);
  }

  const fn = expr();
  if (pos < tokens.length) throw new Error(`« ${tokens[pos].value} » inattendu`);
  return { fn, used };
}

// ---- Lecture du TikZ ---------------------------------------------------------

const stripComments = (source) => source.replace(/(?<!\\)%.*$/gm, '');

/** Contenu du groupe ouvert à `start` (caractère `open`), et position après sa fermeture. */
function readGroup(source, start, open, close) {
  if (source[start] !== open) return null;
  let depth = 0;
  for (let i = start; i < source.length; i++) {
    const c = source[i];
    if (c === '\\') {
      i++;
      continue;
    }
    if (c === open) depth++;
    else if (c === close && --depth === 0) return { body: source.slice(start + 1, i), end: i + 1 };
  }
  return null;
}

/** Sépare `a, b={c, d}, e` aux virgules de premier niveau. */
function splitTopLevel(text, separator = ',') {
  const parts = [];
  let depth = 0;
  let current = '';
  for (const c of text) {
    if (c === '{' || c === '(' || c === '[') depth++;
    if (c === '}' || c === ')' || c === ']') depth--;
    if (c === separator && depth === 0) {
      parts.push(current);
      current = '';
    } else current += c;
  }
  parts.push(current);
  return parts.map((p) => p.trim()).filter(Boolean);
}

/** Options pgfplots → Map clé → valeur (valeur null pour une clé seule). */
function parseOptions(text) {
  const options = new Map();
  for (const part of splitTopLevel(text || '')) {
    const eq = part.indexOf('=');
    const key = (eq < 0 ? part : part.slice(0, eq)).trim().replace(/\s+/g, ' ');
    const value = eq < 0 ? null : part.slice(eq + 1).trim();
    options.set(key, value);
  }
  return options;
}

const unbrace = (value) => {
  let v = (value ?? '').trim();
  while (v.startsWith('{') && v.endsWith('}') && readGroup(v, 0, '{', '}')?.end === v.length) v = v.slice(1, -1).trim();
  return v;
};

function parseNumber(value, what) {
  const { fn, used } = compileExpression(unbrace(value));
  const v = fn(0, 0);
  if (used.size || !Number.isFinite(v)) throw new Error(`${what} : « ${value} » n'est pas un nombre`);
  return v;
}

function parseDomain(value, what) {
  const parts = unbrace(value).split(':');
  if (parts.length !== 2) throw new Error(`${what} : « ${value} » n'est pas de la forme a:b`);
  const [a, b] = parts.map((p) => parseNumber(p, what));
  if (!(b > a)) throw new Error(`${what} : intervalle vide`);
  return [a, b];
}

/** Nom d'axe : texte, formules entre $…$ composées par KaTeX. */
function renderLabel(value) {
  const text = unbrace(value);
  if (!text) return '';
  return text
    .split(/(\$[^$]+\$)/)
    .map((part) => (part.startsWith('$') && part.endsWith('$') && part.length > 1
      ? katex.renderToString(part.slice(1, -1), { throwOnError: true, output: 'html' })
      : part.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])))
    .join('');
}

/** Lit les \addplot3 du corps d'un axe ; rien d'autre n'y est admis. */
function readPlots(body) {
  const plots = [];
  let rest = body;
  const head = /^\s*\\addplot3\+?\s*/;
  for (;;) {
    rest = rest.trimStart();
    if (!rest) break;
    const m = rest.match(head);
    if (!m) throw new Error(`commande non prise en charge dans l'axe : « ${rest.slice(0, 30).split('\n')[0]} »`);
    let index = m[0].length;
    let options = new Map();
    if (rest[index] === '[') {
      const group = readGroup(rest, index, '[', ']');
      if (!group) throw new Error('options de \\addplot3 non fermées');
      options = parseOptions(group.body);
      index = group.end;
    }
    while (/\s/.test(rest[index])) index++;
    let plot;
    if (rest[index] === '{') {
      const group = readGroup(rest, index, '{', '}');
      if (!group) throw new Error('expression de \\addplot3 non fermée');
      plot = { kind: 'function', expression: group.body, options };
      index = group.end;
    } else if (rest[index] === '(') {
      const group = readGroup(rest, index, '(', ')');
      if (!group) throw new Error('courbe paramétrée non fermée');
      plot = { kind: 'parametric', expressions: splitTopLevel(group.body), options };
      index = group.end;
    } else {
      throw new Error('\\addplot3 sans expression (coordonnées, table…) : non pris en charge');
    }
    while (/\s/.test(rest[index])) index++;
    if (rest[index] !== ';') throw new Error('« ; » attendu après \\addplot3');
    plots.push(plot);
    rest = rest.slice(index + 1);
  }
  if (!plots.length) throw new Error('aucun \\addplot3');
  return plots;
}

const round = (v) => (Number.isFinite(v) ? Number(v.toPrecision(5)) : null);

/** Bornes « rondes » englobant [a, b]. */
function niceRange(a, b) {
  if (a === b) return [a - 1, b + 1];
  const step = Math.pow(10, Math.floor(Math.log10(b - a))) / 2;
  return [Math.floor(a / step) * step, Math.ceil(b / step) * step];
}

/**
 * Décrit la tikzpicture `latex` pour la figure 3D de la version web.
 * @returns {{ spec: object } | { reason: string }}
 */
export function surfaceFromTikz(latex) {
  try {
    return { spec: describe(latex) };
  } catch (error) {
    return { reason: error.message };
  }
}

function describe(latex) {
  const source = stripComments(latex);
  const pic = source.match(/^\s*\\begin\{tikzpicture\}\s*(\[[\s\S]*?\])?([\s\S]*)\\end\{tikzpicture\}\s*$/);
  if (!pic) throw new Error('pas une tikzpicture');
  const inside = pic[2];
  const axis = inside.match(/^\s*\\begin\{axis\}\s*/);
  if (!axis) throw new Error('pas un unique axe pgfplots');
  let index = axis[0].length;
  let axisOptions = new Map();
  if (inside[index] === '[') {
    const group = readGroup(inside, index, '[', ']');
    if (!group) throw new Error("options d'axe non fermées");
    axisOptions = parseOptions(group.body);
    index = group.end;
  }
  const close = inside.indexOf('\\end{axis}', index);
  if (close < 0 || inside.slice(close + '\\end{axis}'.length).trim()) throw new Error('pas un unique axe pgfplots');
  const plots = readPlots(inside.slice(index, close));

  const AXIS_KEYS = new Set(['view', 'domain', 'y domain', 'domain y', 'samples', 'samples y', 'xlabel', 'ylabel', 'zlabel',
    'xmin', 'xmax', 'ymin', 'ymax', 'zmin', 'zmax', 'trig format plots']);
  const PLOT_KEYS = new Set(['domain', 'y domain', 'domain y', 'samples', 'samples y', 'trig format plots']);
  for (const key of axisOptions.keys()) {
    if (!AXIS_KEYS.has(key) && !isCosmetic(key)) throw new Error(`option d'axe non prise en charge : « ${key} »`);
  }
  for (const plot of plots) {
    for (const key of plot.options.keys()) {
      if (!PLOT_KEYS.has(key) && !isCosmetic(key)) throw new Error(`option de \\addplot3 non prise en charge : « ${key} »`);
    }
  }

  const get = (key, plot) => (plot?.options.has(key) ? plot.options.get(key) : axisOptions.get(key));
  const has = (key, plot) => plot?.options.has(key) || axisOptions.has(key);
  const domainOf = (plot) => (has('domain', plot) ? parseDomain(get('domain', plot), 'domain') : [-5, 5]);
  const yDomainOf = (plot) => {
    // y domain du tracé, sinon de l'axe, sinon le domaine en x (règle de pgfplots).
    for (const owner of [plot, null]) {
      for (const key of ['y domain', 'domain y']) {
        const value = owner ? (owner.options.has(key) ? owner.options.get(key) : undefined) : axisOptions.get(key);
        if (value !== undefined && value !== null) return parseDomain(value, key);
      }
    }
    return domainOf(plot);
  };
  const samplesOf = (plot, key = 'samples') => {
    const value = has(key, plot) ? Math.round(parseNumber(get(key, plot), key)) : key === 'samples y' ? samplesOf(plot) : DEFAULT_SAMPLES;
    if (!(value >= 2)) throw new Error(`${key} : au moins 2 points`);
    return Math.min(value, MAX_SAMPLES);
  };
  const degreesOf = (plot) => !/^rad$/.test(unbrace(get('trig format plots', plot) ?? 'deg'));

  const drawn = plots.map((plot) => {
    if (plot.kind === 'function') {
      if (!plot.options.has('surf')) throw new Error('surface sans « surf » : non prise en charge');
      const { fn } = compileExpression(plot.expression, { degrees: degreesOf(plot) });
      const x = domainOf(plot);
      const y = yDomainOf(plot);
      const nx = samplesOf(plot) - 1;
      const ny = samplesOf(plot, 'samples y') - 1;
      const z = [];
      for (let j = 0; j <= ny; j++) {
        const row = [];
        for (let i = 0; i <= nx; i++) row.push(round(fn(x[0] + ((x[1] - x[0]) * i) / nx, y[0] + ((y[1] - y[0]) * j) / ny)));
        z.push(row);
      }
      return { kind: 'surface', x, y, z };
    }
    if (plot.options.has('surf')) throw new Error('surface paramétrée : non prise en charge');
    if (plot.expressions.length !== 3) throw new Error('courbe paramétrée : trois coordonnées attendues');
    const compiled = plot.expressions.map((e) => compileExpression(e, { degrees: degreesOf(plot) }));
    const used = new Set(compiled.flatMap((c) => [...c.used]));
    if (used.size > 1) throw new Error('surface paramétrée en x et y : non prise en charge');
    const variable = used.has('y') ? 'y' : 'x';
    const [a, b] = variable === 'y' ? yDomainOf(plot) : domainOf(plot);
    const n = Math.max(2, samplesOf(plot, variable === 'y' ? 'samples y' : 'samples')) * 3;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = a + ((b - a) * i) / n;
      pts.push(compiled.map((c) => round(variable === 'y' ? c.fn(0, t) : c.fn(t, 0))));
    }
    return { kind: 'curve', pts };
  });

  // Bornes du repère : celles de l'axe, sinon l'étendue des tracés.
  const values = (k) => drawn.flatMap((d) => (d.kind === 'surface'
    ? (k === 2 ? d.z.flat() : d[k === 0 ? 'x' : 'y'])
    : d.pts.map((p) => p[k]))).filter((v) => v !== null);
  const range = (k, minKey, maxKey) => {
    const vs = values(k);
    if (!vs.length) throw new Error('aucune valeur calculable');
    let lo = Math.min(...vs);
    let hi = Math.max(...vs);
    if (k === 2 && !(axisOptions.has(minKey) && axisOptions.has(maxKey))) [lo, hi] = niceRange(lo, hi);
    if (axisOptions.has(minKey)) lo = parseNumber(axisOptions.get(minKey), minKey);
    if (axisOptions.has(maxKey)) hi = parseNumber(axisOptions.get(maxKey), maxKey);
    if (!(hi > lo)) throw new Error(`${minKey}/${maxKey} : intervalle vide`);
    return [lo, hi];
  };

  let view = [25, 30]; // vue par défaut de pgfplots
  if (axisOptions.has('view')) {
    const m = (axisOptions.get('view') ?? '').match(/^\{([^{}]+)\}\s*\{([^{}]+)\}$/);
    if (!m) throw new Error(`view : « ${axisOptions.get('view')} » non pris en charge`);
    view = [parseNumber(m[1], 'view'), parseNumber(m[2], 'view')];
  }

  return {
    version: 1,
    x: range(0, 'xmin', 'xmax'),
    y: range(1, 'ymin', 'ymax'),
    z: range(2, 'zmin', 'zmax'),
    view,
    labels: ['xlabel', 'ylabel', 'zlabel'].map((key) => renderLabel(axisOptions.get(key))),
    plots: drawn,
  };
}
