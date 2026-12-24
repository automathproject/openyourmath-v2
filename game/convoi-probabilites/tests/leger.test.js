import assert from "node:assert/strict";
import test from "node:test";
import { surveiller } from "../public/vue3d.js";

// Joue n images espacées de ecart ms ; cout : temps de dessin mesuré.
function jouer(ecart, cout, n = 400) {
  let t = 0, mesures = 0, allege = 0;
  const image = surveiller(() => (mesures++, cout), () => allege++, () => t);
  for (let k = 0; k < n; k++) {
    t += typeof ecart === "function" ? ecart(k) : ecart;
    image();
  }
  return { mesures, allege };
}

test("un appareil trop lent passe une seule fois en mode allégé", () => {
  assert.deepEqual(jouer(90, 80), { mesures: 1, allege: 1 });
});
test("un appareil rapide n’est jamais mesuré, même après un accroc", () => {
  assert.deepEqual(jouer((k) => (k % 20 ? 50 : 300), 5), { mesures: 0, allege: 0 });
});
test("un onglet ralenti par le navigateur garde la scène complète", () => {
  assert.deepEqual(jouer(110, 5), { mesures: 4, allege: 0 });
  assert.deepEqual(jouer(1000, 5), { mesures: 0, allege: 0 });
});
