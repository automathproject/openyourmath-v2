import { expect, test } from "@playwright/test";

test("le clavier de la question s’ouvre au toucher sans cacher le champ", async ({
  page,
}) => {
  await page.goto("/prototype/questions");
  await expect(page.locator("math-field")).toHaveCount(20);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    ),
  ).toBeLessThanOrEqual(0);

  // Première et dernière questions : rien ne permet de défiler plus bas sous la dernière.
  for (const id of ["inequation", "coffre"]) {
    const champ = page.locator(`#${id} math-field`);
    await champ.tap();
    await expect
      .poll(
        () =>
          champ.evaluate((e) => {
            const clavier = window.mathVirtualKeyboard;
            return (
              clavier.visible &&
              e.getBoundingClientRect().bottom <=
                window.innerHeight - clavier.boundingRect.height
            );
          }),
        { message: id },
      )
      .toBe(true);
    await page.evaluate(() => window.mathVirtualKeyboard.hide());
  }
});

test("un ensemble se saisit entièrement avec les touches à l’écran", async ({
  page,
}) => {
  await page.goto("/prototype/questions");
  await expect(page.locator("math-field")).toHaveCount(20);
  const question = page.locator("#complementaire");
  await question.locator("math-field").tap();
  await expect
    .poll(() => page.evaluate(() => window.mathVirtualKeyboard.visible))
    .toBe(true);
  const touche = (texte) =>
    page
      .locator(".MLK__layer.is-visible .MLK__keycap:visible")
      .filter({ hasText: new RegExp(`^\\s*${texte}\\s*$`) })
      .first();
  for (const t of ["\\{ \\}", "1", ";", "2", ";", "4", ";", "5", ";", "7"])
    await touche(t).tap();
  await question.getByRole("button", { name: "Vérifier" }).click();
  await expect(question.locator(".verdict")).toHaveAttribute(
    "data-statut",
    "juste",
  );
});
