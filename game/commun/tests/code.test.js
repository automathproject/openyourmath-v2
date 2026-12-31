import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { blocPython, colorerPython, texteEtCode } from "../public/code.js";

const clair = (html) =>
  html.replace(/<[^>]*>/g, "").replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&#39;", "'").replaceAll("&amp;", "&");
const jetons = (code, genre) => [...colorerPython(code).matchAll(new RegExp(`<span class="py-${genre}">(.*?)</span>`, "gs"))].map((m) => clair(m[1]));
const PROGRAMME = `def Binomiale(n, p):
    """Nombre de succès."""
    K = 0
    for i in range(n):          # n tours
        if rand() < p and not False:
            K = K + 1
    return K
print(f"K = {Binomiale(50, 0.2)}", 1e-3, 'l\\'été', x1)`;

test("Python : mots, fonctions, nombres, chaînes et commentaires", () => {
  assert.deepEqual(jetons(PROGRAMME, "mot"), ["def", "for", "in", "if", "and", "not", "return"]);
  assert.deepEqual(jetons(PROGRAMME, "fonction"), ["Binomiale", "range", "rand", "print"]);
  assert.deepEqual(jetons(PROGRAMME, "constante"), ["False"]);
  assert.deepEqual(jetons(PROGRAMME, "nombre"), ["0", "1", "1e-3"]);
  assert.deepEqual(jetons(PROGRAMME, "commentaire"), ["# n tours"]);
  assert.deepEqual(jetons(PROGRAMME, "chaine"), ['"""Nombre de succès."""', 'f"K = {Binomiale(50, 0.2)}"', "'l\\'été'"]);
  // Un # dans une chaîne n’ouvre pas un commentaire, un guillemet dans un commentaire n’ouvre pas une chaîne.
  assert.deepEqual(jetons(`a = "#1"  # l'autre`, "commentaire"), ["# l'autre"]);
  assert.deepEqual(jetons("x[2:.5] = 3.", "nombre"), ["2", ".5", "3."]);
});
test("Python : le texte affiché est exactement le code, sans balise injectée", () => {
  for (const code of [PROGRAMME, "", "a < b > c & d", "<script>alert(1)</script>", '"<img src=x>', "# <b>", "'''ouvert\nsur deux lignes", "`$x$`", "é = 1"]) {
    const html = colorerPython(code);
    assert.equal(clair(html), code);
    assert.doesNotMatch(html.replace(/<span class="py-[a-z]+">|<\/span>/g, ""), /[<>]/);
  }
  assert.match(blocPython("x = 1"), /^<pre class="python" tabindex="0"[^>]*><code>/);
});
test("Phrase et code mêlés : le reste passe par l’affichage fourni", () => {
  assert.equal(texteEtCode("La ligne `a < b` vaut $x$ < 2", (t) => `[${t}]`), '[La ligne ]<code class="python-cite">a &lt; b</code>[ vaut $x$ < 2]');
  assert.match(texteEtCode("`K = 0`"), /^<code class="python">/);
  assert.equal(texteEtCode("a < b"), "a &lt; b");
});
test("Contraste : chaque couleur vaut au moins 7 sur le fond noir", () => {
  const css = readFileSync(new URL("../public/code.css", import.meta.url), "utf8");
  const lum = (hex) => {
    const [r, v, b] = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * v + 0.0722 * b;
  };
  const couleurs = [...css.matchAll(/(?<!-)color: (#[\da-f]{6})/g)].map((m) => m[1]);
  assert.equal(couleurs.length, 7);
  for (const c of couleurs) assert.ok((lum(c) + 0.05) / (lum("#0c0c0c") + 0.05) >= 7, c);
});
