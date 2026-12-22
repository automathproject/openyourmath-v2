import test from "node:test";
import assert from "node:assert/strict";
import { calculer } from "../public/calcul.js";

test("Calculs acceptés dans une réponse", () => {
  const cas = {
    "0,4": 0.4, "12.5": 12.5, "-3": -3, "50 000": 50000, "1 000 000": 1e6, ",5": 0.5,
    "10*ln(12)": 10 * Math.log(12), "10ln(12)": 10 * Math.log(12), "10 × LN( 0,6/0,05 )": 10 * Math.log(12),
    "2+3*4": 14, "(2+3)*4": 20, "8/4/2": 1, "7-2-1": 4, "2^3^2": 512, "-2^2": -4, "2^-1": 0.5,
    "2π": 2 * Math.PI, "2/π": 2 / Math.PI, "3(4+1)": 15, "racine(16)": 4, "√(2)^2": 2, "e^(-1)": Math.exp(-1), "exp(−1)": Math.exp(-1),
    "arctan(1)*4": Math.PI, "tan(π/4)": Math.tan(Math.PI / 4), "20×4÷0,5^2": 320, "3--2": 5,
  };
  for (const [texte, x] of Object.entries(cas))
    assert(Math.abs(calculer(texte) - x) < 1e-9 * Math.max(1, Math.abs(x)), texte + " → " + calculer(texte));
});
test("Calculs refusés, avec un message pour le joueur", () => {
  const cas = {
    "": /Saisissez/, "10*": /incomplet/, "ln(12": /parenthèse fermante/, "ln 12": /parenthèses/, "1/0": /pas de valeur/, "ln(-1)": /pas de valeur/,
    "10 12": /mal écrit/, "1,2,3": /mal écrit/, ")": /mal écrit/, "2)": /mal écrit/, "log(10)": /ln, exp/, "constructor(1)": /reconnu/, "tostring": /reconnu/,
    "alert(1)": /reconnu/, "3$": /Signe non reconnu/, "9^9^9": /pas de valeur/,
  };
  for (const [texte, message] of Object.entries(cas))
    assert.throws(() => calculer(texte), message, texte);
  assert.throws(() => calculer("(".repeat(60)));
});
