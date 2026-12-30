import { expect, test } from "@playwright/test";

// Réponses tapées au clavier, touche par touche : ce que MathLive en fait est
// aussi important que ce que le moteur en comprend.
const T = "Tab";
const D = "ArrowRight";
// Sans « reste », traité à part, ni « coffre », qui a plusieurs étapes.
const REPONSES = {
  inequation: [["]-1;-1/2", D, "[union]2;+oo["]],
  complementaire: [["{7;5;4;2;1}"]],
  "equation-complexe": [["{5-2i;6-3i}"]],
  factorisation: [["(X^2+1)(X^2+sqrt3", D, "X+1)(X^2-Xsqrt3", D, "+1)"]],
  "equation-matricielle": [["7", T, "3", T, "-2", T, "2", T, "1", T, "2"]],
  "exemple-matrices": [
    ["0", T, "1", T, "0", T, "0"],
    ["1", T, "0", T, "0", T, "0"],
  ],
  plan: [["z=7-3x-3y"]],
  intersection: [["-9", T, "14", T, "7"]],
  distance: [["8/sqrt6"]],
  limite: [["exp(1/e)"]],
  primitive: [["1/sqrt5", D, D, "ln((2x+1-sqrt5", D, ")/(2x+1+sqrt5", D, "))"]],
  "derivee-nieme": [["2^n", D, "e^sqrt3", D, "x", D, "sin(x+npi/6)"]],
  "equation-differentielle": [
    ["e^-x/2", D, D, "(Acos(x)+Bsin(x)-x/8", D, "cos(x))"],
  ],
  sommes: [["n2^n-1"], ["(2^n+1", D, "-1)/(n+1)"]],
  ampoules: [["67/91"]],
  poisson: [["0,713"]],
};

async function ouvrir(page) {
  const erreurs = [];
  page.on("pageerror", (err) => erreurs.push(err.message));
  await page.goto("/prototype/questions");
  await expect(page.locator("math-field")).toHaveCount(20);
  return erreurs;
}

async function taper(page, champ, touches) {
  await champ.focus();
  await page.evaluate(
    () =>
      new Promise((fin) =>
        requestAnimationFrame(() => requestAnimationFrame(fin)),
      ),
  );
  for (const t of touches) {
    if (t === T || t === D) await page.keyboard.press(t);
    else await page.keyboard.type(t);
  }
}

const verifier = (question) =>
  question.getByRole("button", { name: "Vérifier" }).click();

test("chaque question accepte une réponse tapée au clavier", async ({
  page,
}) => {
  test.setTimeout(60_000);
  const erreurs = await ouvrir(page);
  for (const [id, champs] of Object.entries(REPONSES)) {
    const question = page.locator(`#${id}`);
    for (const [k, touches] of champs.entries())
      await taper(page, question.locator("math-field").nth(k), touches);
    await verifier(question);
    await expect(question.locator(".verdict").last(), id).toHaveAttribute(
      "data-statut",
      "juste",
    );
    await expect(question.locator(".corrige"), id).toBeVisible();
  }
  await expect(page.locator(".bilan")).toHaveText(
    `${Object.keys(REPONSES).length} réussies sur 18`,
  );
  expect(erreurs).toEqual([]);
});

test("un exposant à deux chiffres mal placé est signalé, pas compté faux", async ({
  page,
}) => {
  await ouvrir(page);
  const question = page.locator("#reste");
  const champ = question.locator("math-field");
  await taper(page, champ, ["(2^50-1)X+2-2^50"]);
  await verifier(question);
  await expect(question.locator(".verdict")).toHaveAttribute(
    "data-statut",
    "illisible",
  );
  await expect(question.locator(".verdict")).toContainText("exposant");
  await champ.evaluate((e) => {
    e.value = "(2^{50}-1)X+2-2^{50}";
    e.dispatchEvent(new Event("input"));
  });
  await verifier(question);
  await expect(question.locator(".verdict")).toHaveAttribute(
    "data-statut",
    "juste",
  );
});

test("le verdict distingue une erreur, une forme à reprendre et un oubli", async ({
  page,
}) => {
  await ouvrir(page);
  const question = page.locator("#ampoules");
  const champ = question.locator("math-field");
  const essayer = async (touches, statut, texte) => {
    await champ.evaluate((e) => {
      e.value = "";
    });
    await taper(page, champ, touches);
    await page.keyboard.press("Enter");
    await expect(question.locator(".verdict")).toContainText(texte);
    await expect(question.locator(".verdict")).toHaveAttribute(
      "data-statut",
      statut,
    );
  };
  await essayer(["335/"], "illisible", "cases vides");
  await essayer(["335/455"], "forme", "se simplifie");
  await essayer(["24/91"], "faux", "événement contraire");
  await expect(
    question.getByRole("button", { name: "Voir la réponse" }),
  ).toHaveCount(0);
  await essayer(["1/2"], "faux", "pas la bonne réponse");
  await question.getByRole("button", { name: "Voir la réponse" }).click();
  await expect(question.locator(".corrige")).toContainText("67");
  await question.getByRole("button", { name: "Recommencer" }).click();
  await expect(question.locator(".corrige")).toHaveCount(0);
});

test("l’énigme n’ouvre une étape qu’après la précédente", async ({ page }) => {
  await ouvrir(page);
  const question = page.locator("#coffre");
  for (const [k, touches] of [["12;5"], ["20/3"], ["80"]].entries()) {
    await expect(question.locator(".etape")).toHaveCount(k + 1);
    await taper(page, question.locator("math-field").nth(k), touches);
    await verifier(question);
    await expect(question.locator(".corrige")).toHaveCount(k + 1);
  }
  await expect(question.locator(".corrige").last()).toContainText(
    "coffre s’ouvre",
  );
});

test("le serveur ne livre ni réponse attendue ni étape à l’avance", async ({
  page,
  request,
}) => {
  const html = await (await page.goto("/prototype/questions")).text();
  for (const secret of ["67}{91", "pieges", "attendu", "serrure", "corrige:"])
    expect(html, secret).not.toContain(secret);
  const envoyer = (data) => request.post("/api/prototype/reponse", { data });
  expect(
    (
      await envoyer({
        question: "coffre",
        reponses: [{ cotes: "1;2" }, { somme: "\\frac{20}{3}" }],
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await envoyer({
        question: "coffre",
        reponses: [{ cotes: "1;2" }, {}],
        corrige: true,
      })
    ).status(),
  ).toBe(400);
  expect(
    (await envoyer({ question: "inconnue", reponses: [{}] })).status(),
  ).toBe(404);
  expect((await envoyer({ question: "plan", reponses: "x" })).status()).toBe(
    400,
  );
});
