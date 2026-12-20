export function quarters({ assemble, box, ink, light, sign }) {
  assemble("quarters", () => {
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * 7.4;
      box(x, 1.6, -10, 7.15, 3.2, 3.3, 0x694951);
      box(x, 3.28, -10, 7.47, 0.22, 3.5, ink);
      for (let k = 0; k < 6; k++)
        box(
          x + (k - 2.5) * 1.14,
          1.38,
          -8.32,
          0.79,
          0.83,
          0.07,
          k % 3 === 0 ? light : 0x1a324a,
        );
      sign(
        "Compagnie " + ["un", "deux", "trois"][j],
        x,
        2.56,
        -8.29,
        4.02,
        0.6,
        "#d7e1d7",
        "#1b2b3c",
      );
    }
  });
}
