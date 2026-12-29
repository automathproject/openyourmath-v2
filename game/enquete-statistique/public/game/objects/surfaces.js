import * as T from "../../kit/three.module.min.js";

// Matières du décor, dans l'esprit des illustrations : aplats éclairés, grain de
// papier et joints tracés. Le motif est calculé dans le matériau à partir de la
// position du point : il garde son échelle sur toutes les pièces, sans image à
// charger ni coordonnées de texture à préparer.

// Bruit doux qui se répète sans raccord : une échelle par composante.
function grainTexture() {
  const N = 128;
  const hash = (x, y, s) => {
    const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const noise = (x, y, cells, s) => {
    const u = (x / N) * cells,
      v = (y / N) * cells,
      i = Math.floor(u),
      j = Math.floor(v);
    const a = (u - i) ** 2 * (3 - 2 * (u - i)),
      b = (v - j) ** 2 * (3 - 2 * (v - j));
    const at = (p, q) => hash((i + p) % cells, (j + q) % cells, s);
    return (at(0, 0) * (1 - a) + at(1, 0) * a) * (1 - b) + (at(0, 1) * (1 - a) + at(1, 1) * a) * b;
  };
  const data = new Uint8Array(4 * N * N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const k = 4 * (y * N + x);
      data[k] = 255 * (0.6 * noise(x, y, 5, 1) + 0.4 * noise(x, y, 11, 2));
      data[k + 1] = 255 * (0.5 * noise(x, y, 16, 3) + 0.5 * noise(x, y, 32, 4));
      data[k + 2] = 255 * (0.5 * noise(x, y, 64, 5) + 0.5 * hash(x, y, 6));
      data[k + 3] = 255;
    }
  const texture = new T.DataTexture(data, N, N);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

// q : coordonnées dans le plan de la face, en mètres. g : les trois bruits.
// Chaque motif module la couleur c ; mouille compte l'eau au sol.
const patterns = {
  grain: "c *= 0.8 + 0.28 * g.r + 0.14 * g.b;",
  brique: `
    float rang = floor(q.y / 0.2);
    vec2 b = vec2(q.x / 0.52 + 0.5 * mod(rang, 2.0), q.y / 0.2);
    float ton = fract(sin(dot(floor(b), vec2(12.9, 78.2))) * 43758.5);
    float net = 1.0 - smoothstep(0.25, 0.8, max(fwidth(q.x) / 0.52, fwidth(q.y) / 0.2));
    c *= 0.78 + 0.3 * g.r + net * (0.26 * ton - 0.13);
    c = mix(c, c * 0.62 + 0.012, net * max(trait(b.x, 0.03), trait(b.y, 0.07)));
    c *= 0.72 + 0.28 * smoothstep(0.0, 1.6, h);`,
  enduit: `
    c *= 0.76 + 0.3 * g.r + 0.12 * g.b;
    c *= 1.0 - 0.32 * smoothstep(0.52, 0.8, texture2D(grain, vec2(q.x * 0.45, q.y * 0.035)).r);
    c *= 0.68 + 0.32 * smoothstep(0.0, 1.4, h);`,
  beton: `
    c *= 0.78 + 0.3 * g.r + 0.14 * g.b;
    c *= 1.0 - 0.4 * max(trait(q.x / 2.4, 0.008), trait(q.y / 1.2, 0.014));`,
  tole: `
    float onde = q.x / 0.3;
    float net = 1.0 - smoothstep(0.2, 0.7, fwidth(onde));
    c *= 0.86 + 0.24 * g.r + net * 0.2 * sin(6.2832 * onde);
    c *= 1.0 - 0.35 * trait(q.y / 2.2, 0.012);`,
  planches: `
    float lame = floor(q.y / 0.24);
    c *= 0.84 + 0.26 * fract(sin(lame * 91.7) * 437.5);
    c *= 0.82 + 0.36 * texture2D(grain, vec2(q.x * 0.12, q.y * 2.3 + lame * 0.37)).g;
    c *= 1.0 - 0.6 * trait(q.y / 0.24, 0.05);`,
  tuiles: `
    float rang = floor(q.y / 0.34);
    vec2 b = vec2(q.x / 0.3 + 0.5 * mod(rang, 2.0), q.y / 0.34);
    float net = 1.0 - smoothstep(0.25, 0.8, max(fwidth(b.x), fwidth(b.y)));
    c *= 0.82 + 0.28 * g.r;
    c *= 1.0 - net * (0.32 * fract(b.y) + 0.2 * trait(b.x, 0.06) - 0.14);`,
  herbe: `
    c = mix(c * 0.66, c * 1.24, smoothstep(0.28, 0.72, g.r));
    c *= 0.72 + 0.34 * g.g + 0.3 * g.b;`,
  terre: `
    c = mix(c * 0.72, c * 1.18, smoothstep(0.3, 0.7, g.r));
    c *= 0.8 + 0.42 * g.b;`,
  sapin: "c *= 0.55 + 0.1 * h + 0.35 * g.g;",
  dalle: `
    c *= 0.82 + 0.24 * g.r + 0.16 * g.b;
    vec2 d = (q - vec2(0.0, 0.5)) / 4.0;
    c *= 1.0 - 0.42 * max(trait(d.x, 0.006), trait(d.y, 0.006));
    mouille = smoothstep(0.5, 0.6, 0.72 * texture2D(grain, q * 0.043).r + 0.28 * g.g);`,
  route: `
    c *= 0.74 + 0.28 * g.r + 0.32 * g.b;
    mouille = 0.8 * smoothstep(0.52, 0.64, 0.75 * texture2D(grain, q * 0.057).r + 0.25 * g.g);`,
};
const wet = ["dalle", "route"];
const dry = Object.keys(patterns).filter((name) => !wet.includes(name));
// Un seul programme graphique par famille, avec le motif en paramètre : la
// compilation des matières est ce qui coûte le plus à l'ouverture d'une scène.
const branches = (names) =>
  names.map((name, i) => `${i ? "else " : ""}if (motif == ${i}) {${patterns[name]}}`).join("\n");

export function surfaces(assets) {
  const grain = { value: null };
  // Couleur du ciel reflétée par le sol mouillé (environment.js la suit).
  const mirror = { value: new T.Color(0x2a65a8) };
  const texture = () => {
    if (!grain.value) assets.textures.push((grain.value = grainTexture()));
    return grain.value;
  };
  function make(color, pattern, options) {
    const family = wet.includes(pattern) ? wet : dry;
    const m = family === wet
      ? new T.MeshPhongMaterial({ color, flatShading: true, shininess: 70, specular: 0xffffff, ...options })
      : new T.MeshLambertMaterial({ color, flatShading: true, ...options });
    if (!pattern) return m;
    texture();
    const motif = { value: family.indexOf(pattern) };
    m.onBeforeCompile = (shader) => {
      shader.uniforms.grain = grain;
      shader.uniforms.motif = motif;
      shader.uniforms.mirror = mirror;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vLieu;\nvarying vec3 vFace;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLieu = position;\nvFace = normal;");
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
          varying vec3 vLieu;
          varying vec3 vFace;
          uniform sampler2D grain;
          uniform int motif;
          uniform vec3 mirror;
          // Joint adouci à chaque valeur entière de u, effacé au loin.
          float trait(float u, float largeur) {
            float f = fwidth(u);
            float ecart = abs(fract(u - 0.5) - 0.5);
            return (1.0 - smoothstep(largeur, largeur + 1.5 * f, ecart)) * (1.0 - smoothstep(0.15, 0.5, f));
          }`,
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          float mouille = 0.0;
          {
            vec3 face = abs(vFace);
            vec2 q = face.y > 0.75 ? vLieu.xz : face.x > face.z ? vLieu.zy : vLieu.xy;
            float h = vLieu.y;
            vec3 g = vec3(texture2D(grain, q * 0.13).r, texture2D(grain, q * 0.19).g, texture2D(grain, q * 0.55).b);
            vec3 c = diffuseColor.rgb;
            ${branches(family)}
            c *= 1.0 - 0.45 * mouille;
            diffuseColor.rgb = c;
          }`,
        );
      if (family === wet)
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <specularmap_fragment>", "float specularStrength = 0.02 + 0.16 * mouille;")
          .replace(
            "#include <opaque_fragment>",
            `float rasant = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0);
            outgoingLight = mix(outgoingLight, mirror, (0.08 + 0.72 * mouille) * rasant);
            #include <opaque_fragment>`,
          );
    };
    m.customProgramCacheKey = () => (family === wet ? "matiere-mouillee" : "matiere");
    return m;
  }
  // Un matériau par couleur et motif, partagé pour que la fusion les regroupe.
  function paint(color, pattern = "", options) {
    const key = "matiere:" + pattern + ":" + color + (options ? JSON.stringify(options) : "");
    if (!assets.mats.has(key)) {
      const m = make(color, pattern, options);
      if (!options?.vertexColors)
        m.userData.merged = () => paint(0xffffff, pattern, { ...options, vertexColors: true });
      assets.mats.set(key, m);
    }
    return assets.mats.get(key);
  }
  return { paint, mirror };
}
