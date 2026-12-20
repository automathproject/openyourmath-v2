export function trucks({ target, group, shade, box, cyl, grass, ink, light }) {
  for (let j = 0; j < 3; j++) {
    const truck = target("trucks", group(-4.4 - j * 2.35, 0, -2 - j * 0.85));
    truck.rotation.y = 0.5;
    shade(truck.position.x, truck.position.z, 1.48, 1.9);
    box(0, 0.69, 0, 1.85, 0.64, 3.45, grass, truck);
    box(0, 1.28, 1.19, 1.78, 1.06, 1.13, grass, truck);
    box(0, 1.45, 1.77, 1.55, 0.46, 0.05, ink, truck);
    box(0, 1.47, -0.57, 1.84, 1.42, 2.34, 0x525b47, truck);
    for (const a of [-1, 1]) {
      for (const z of [-1.12, 1.16])
        cyl(a * 0.89, 0.44, z, 0.42, 0.42, 0.32, ink, truck).rotation.z =
          Math.PI / 2;
      box(a * 0.62, 0.78, 1.77, 0.32, 0.18, 0.1, light, truck);
    }
  }
}
