import * as T from "../../kit/three.module.min.js";

// Le ciel et l'horizon de la base, repris des illustrations : dégradé de nuit,
// nuages effilés, lune au halo froid et chaîne de montagnes enneigées à grandes
// facettes. Tout suit le joueur à distance fixe et échappe au brouillard.

// Azimut compté depuis le nord, vers l'est ; les lieux des dossiers regardent au nord.
const MOON = { azimuth: -0.19, height: 0.222, radius: 132 };

export function buildSky(scene, assets, hash) {
  const sky = new T.Group();
  scene.add(sky);
  const keep = (key, geometry, material) => {
    assets.geos.set("ciel:" + key, geometry);
    assets.mats.set("ciel:" + key, material);
    return [geometry, material];
  };
  const colors = {
    haut: { value: new T.Color() },
    milieu: { value: new T.Color() },
    bas: { value: new T.Color() },
    nuage: { value: new T.Color() },
  };
  const dome = new T.Mesh(
    ...keep(
      "voute",
      new T.SphereGeometry(160, 32, 20),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: colors,
        vertexShader: `varying vec3 vers;
          void main() {
            vers = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: `varying vec3 vers;
          uniform vec3 haut, milieu, bas, nuage;
          float alea(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          // Bruit à facettes : des triangles, comme les nuages découpés des illustrations.
          float facettes(vec2 p) {
            vec2 i = floor(p), f = fract(p);
            float a = alea(i), b = alea(i + vec2(1.0, 0.0)), c = alea(i + vec2(0.0, 1.0)), d = alea(i + 1.0);
            return f.x + f.y < 1.0 ? a + (b - a) * f.x + (c - a) * f.y : d + (c - d) * (1.0 - f.x) + (b - d) * (1.0 - f.y);
          }
          void main() {
            vec3 v = normalize(vers);
            float e = max(v.y, 0.0);
            vec3 c = mix(bas, milieu, smoothstep(0.0, 0.2, e));
            c = mix(c, haut, smoothstep(0.16, 0.62, e));
            float az = atan(v.x, -v.z);
            float n = 0.66 * facettes(vec2(az * 3.4 + e * 5.0, e * 17.0)) + 0.34 * facettes(vec2(az * 8.0 - e * 7.0, e * 34.0));
            float bande = smoothstep(0.1, 0.2, e) * (1.0 - smoothstep(0.42, 0.62, e));
            c = mix(c, nuage, 0.5 * bande * smoothstep(0.6, 0.66, n));
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    ),
  );
  dome.renderOrder = -3;
  sky.add(dome);

  // Étoiles de trois éclats, plus rares près de l'horizon.
  for (const [size, count, from] of [[1.2, 520, 0], [2, 130, 600], [3, 26, 800]]) {
    const at = [];
    for (let i = from; i < from + count; i++) {
      const a = hash(i, 1) * Math.PI * 2,
        e = 0.14 + 1.3 * hash(i, 2);
      at.push(150 * Math.cos(e) * Math.cos(a), 150 * Math.sin(e), 150 * Math.cos(e) * Math.sin(a));
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(at, 3));
    sky.add(
      new T.Points(
        ...keep(
          "etoiles" + size,
          geometry,
          new T.PointsMaterial({ color: size > 2 ? 0xffffff : 0xbfd4ff, size, sizeAttenuation: false, fog: false }),
        ),
      ),
    );
  }

  // Lune : disque à cratères et halo.
  const el = document.createElement("canvas");
  el.width = el.height = 256;
  const c = el.getContext("2d");
  const halo = c.createRadialGradient(128, 128, 40, 128, 128, 127);
  halo.addColorStop(0, "rgba(176,208,255,.6)");
  halo.addColorStop(0.35, "rgba(120,165,240,.2)");
  halo.addColorStop(1, "rgba(110,155,235,0)");
  c.fillStyle = halo;
  c.fillRect(0, 0, 256, 256);
  const disc = (x, y, r, fill) => {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  };
  disc(128, 128, 48, "#fbf0cd");
  c.save();
  c.beginPath();
  c.arc(128, 128, 48, 0, 7);
  c.clip();
  for (const [x, y, r] of [[110, 108, 15], [142, 130, 19], [116, 150, 11], [152, 102, 9], [98, 132, 8], [134, 162, 7]])
    disc(x, y, r, "rgba(203,190,158,.5)");
  disc(100, 100, 74, "rgba(255,250,226,.16)");
  c.restore();
  const image = new T.CanvasTexture(el);
  image.colorSpace = T.SRGBColorSpace;
  assets.textures.push(image);
  const moon = new T.Mesh(
    ...keep(
      "lune",
      new T.PlaneGeometry(26, 26),
      new T.MeshBasicMaterial({ map: image, transparent: true, depthWrite: false, fog: false }),
    ),
  );
  const { azimuth, height, radius } = MOON;
  moon.position.set(radius * Math.sin(azimuth), radius * Math.tan(height), -radius * Math.cos(azimuth));
  moon.lookAt(0, 0, 0);
  moon.renderOrder = -1;
  sky.add(moon);

  // Deux chaînes de montagnes, la plus haute enneigée. Chaque sommet a une face
  // éclairée et une face à l'ombre, avec une arête brisée entre les deux.
  const at = [],
    tones = [],
    t = new T.Color();
  const face = (color, ...points) => {
    t.set(color);
    for (const p of points) at.push(...p), tones.push(t.r, t.g, t.b);
  };
  const mix = (p, q, u) => p.map((v, i) => v + (q[i] - v) * u);
  for (const [r, peaks, base, extra, snow, light, mid, dark] of [
    [126, 26, 19, 17, true, 0x97a3b6, 0x6b778c, 0x465168],
    [112, 34, 9, 8, false, 0x566279, 0x465168, 0x374258],
  ])
    for (let j = 0; j < peaks; j++) {
      const a = ((j + 0.7 * hash(j, r)) / peaks) * Math.PI * 2;
      const wide = (Math.PI * 2 * r) / peaks,
        l = wide * (0.95 + 0.5 * hash(j, r + 1)),
        h = base + extra * hash(j, r + 2) ** 1.3;
      // Repère du sommet : u le long de l'horizon, y vers le haut, d vers le joueur.
      const point = (u, y, d) => {
        const R = r - d;
        return [R * Math.cos(a) - u * Math.sin(a), y, R * Math.sin(a) + u * Math.cos(a)];
      };
      const lean = l * 0.22 * (hash(j, r + 3) - 0.5);
      const top = point(lean, h, 0),
        left = point(-l, -6, 0),
        right = point(l, -6, 0),
        ridge = point(lean + l * (0.1 + 0.12 * hash(j, r + 4)), h * 0.52, 5),
        foot = point(lean - l * 0.12, -6, 9),
        shoulder = point(-l * 0.5, h * (0.44 + 0.16 * hash(j, r + 5)), 2),
        slope = point(l * 0.52, h * (0.36 + 0.16 * hash(j, r + 6)), 2);
      face(light, top, shoulder, ridge);
      face(mid, shoulder, left, foot);
      face(light, shoulder, foot, ridge);
      face(dark, top, ridge, slope);
      face(dark, slope, foot, right);
      face(mid, ridge, foot, slope);
      if (!snow) continue;
      const near = (p) => mix(p, [0, p[1], 0], 0.004);
      const s = near(top),
        a1 = near(mix(top, shoulder, 0.72)),
        a2 = near(mix(top, ridge, 0.34)),
        a3 = near(mix(top, ridge, 0.74)),
        b1 = near(mix(top, slope, 0.3)),
        b2 = near(mix(top, slope, 0.6)),
        notch = near(mix(mix(top, shoulder, 0.42), mix(top, ridge, 0.42), 0.5)),
        dent = near(mix(mix(top, slope, 0.3), mix(top, ridge, 0.36), 0.5));
      face(0xeef4ff, s, a1, notch);
      face(0xe2ecff, s, notch, a3);
      face(0x9db6df, s, a2, dent);
      face(0x9db6df, s, dent, b2);
      face(0x9db6df, s, dent, b1);
    }
  const range = new T.BufferGeometry();
  range.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  range.setAttribute("color", new T.Float32BufferAttribute(tones, 3));
  const [geometry, rock] = keep(
    "montagnes",
    range,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false }),
  );
  sky.add(new T.Mesh(geometry, rock));
  return { sky, colors, rock: rock.color };
}
