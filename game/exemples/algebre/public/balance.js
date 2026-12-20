// Le décalage des plateaux illustre le signe de l’écart, pas sa valeur.
export function balance({ a, b, c }, tilt = 0) {
  function block(x, label, box = false) {
    return `<g transform="translate(${x},-38)">
      <rect width="36" height="36" rx="7" fill="${box ? "#ffc963" : "#11685e"}"/>
      <text x="18" y="24" fill="${box ? "#20333b" : "white"}">${label}</text>
    </g>`;
  }
  function pan(x, y, blocks) {
    return `<g transform="translate(${x},${y})">
      <path d="M-70 0 H70 L58 10 H-58Z" fill="#20333b"/>
      <path d="M0 10 V42" stroke="#20333b" stroke-width="5"/>
      ${blocks}</g>`;
  }
  const dy = tilt * 18;
  const boxes = Array.from({ length: a }, (_, n) =>
    block(40 * (n - a / 2) - 18, "x", true),
  ).join("");
  return `<svg viewBox="0 0 360 175" role="img" aria-label="À gauche, ${a} boîtes et ${b} kg. À droite, ${c} kg.">
  <ellipse cx="180" cy="158" rx="113" ry="6" fill="#dae4dd"/>
  <path d="M152 155 L180 96 L208 155Z" fill="#11685e"/>
  <path d="M147 155 H213 M84 ${104 + dy} L276 ${104 - dy}" stroke="#20333b" stroke-width="8" stroke-linecap="round"/>
  <circle cx="180" cy="104" r="9" stroke="#20333b" stroke-width="4" fill="#ffc963"/>
  ${pan(84, 62 + dy, boxes + block(20 * a - 18, b))}
  ${pan(276, 62 - dy, block(-18, c))}
  </svg>`;
}
