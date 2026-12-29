// Exercice complet dans deux contextes Chromium indépendants, sur une base éphémère.
import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { join } from "node:path";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const child = spawn(
  process.execPath,
  [join(import.meta.dirname, "../server.js")],
  {
    env: { ...process.env, HOST: "127.0.0.1", PORT: "0", GAME_DB: ":memory:" },
  },
);
let browser;
try {
  const url =
    String((await once(child.stdout, "data"))[0]).trim() +
    "/enquete-statistique/";
  browser = await chromium.launch();
  const teacher = await browser.newPage(),
    student = await browser.newPage();
  const errors = [];
  for (const page of [teacher, student]) {
    page.setDefaultTimeout(7500);
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(url);
  }
  const act = (page, name) =>
    page
      .locator('[data-act="' + name + '"]')
      .first()
      .click();
  const result = (page, action) =>
    page
      .waitForResponse(
        (r) =>
          r.url() === url + "api" &&
          r.request().postDataJSON().action === action,
      )
      .then((r) => r.json());
  await act(teacher, "teacher");
  const ready = result(teacher, "create");
  await act(teacher, "create");
  const { code, token } = await ready;
  await act(teacher, "start");
  for (const i of [2, 3]) {
    await act(teacher, "toggle:" + i);
    await teacher.waitForSelector('[data-act="toggle:' + i + '"].on');
  }
  await act(student, "join");
  await student.fill("[data-form=join] [name=code]", code);
  await student.fill("[data-form=join] [name=name]", "Élève témoin");
  await student.click("[data-form=join] button[type=submit]");
  // En 3D, les lieux sont rangés dans le menu fermé de la scène.
  await student.waitForSelector('[data-post="3"]:enabled', { state: "attached" });
  const state = async () =>
    (
      await teacher.request.post(url + "api", {
        data: { code, token, action: "state" },
      })
    ).json();
  for (const i of [3, 2, 1]) {
    // Le rechargement du troisième dossier réinitialise la vue de la base.
    await student.waitForSelector(".patrol");
    if (!(await student.locator(".guided").count())) await student.click(".switchView");
    await student.click('[data-post="' + i + '"]');
    await act(student, "case:" + i);
    // La fiche est dans l’onglet Fiche, à côté du porte-documents (D18, D19).
    await act(student, "view:analyse");
    if (i === 2) {
      // « Tout ouvrir sans explorer » donne la liste des mesures ; la réserve
      // ouvre alors la fiche.
      await act(student, "docs:2");
      await act(student, "buy");
      await student.getByText("30 mesures sur 40").waitFor();
    }
    const { answer } = (await state()).players[0].cases[i - 1];
    await student.fill(
      "[name=method]",
      ["", "khi deux indépendance", "Student", "khi deux adéquation"][i],
    );
    await student.click("[data-form=method] button[type=submit]");
    for (const [k, v] of Object.entries(answer.numbers))
      await student.fill('[name="' + k + '"]', String(v).replace(".", ","));
    for (const [k, v] of Object.entries(answer.choices))
      await student.selectOption('[name="' + k + '"]', v);
    if (i === 3) {
      await student.fill("[name=df]", "4");
      await student.click("[data-form=verdict] button[type=submit]");
      await student.waitForSelector("select:disabled");
      await student.reload();
      await student.waitForSelector("select:disabled");
      await student.fill("[name=df]", "5");
    }
    // Le serveur impose trois secondes entre deux envois, reprise comprise.
    await new Promise((resolve) => setTimeout(resolve, 3050));
    const sent = result(student, "verdict");
    await student.click("[data-form=verdict] button[type=submit]");
    const response = await sent;
    assert.equal(response.cases?.[i - 1].result.correct, true, response.error);
    await student.waitForSelector(".stamp");
    // Le graphique s'affiche d'abord ; les réponses sont à côté (décision D27).
    assert(await student.locator(".report .chart").isVisible());
    if (i === 3) {
      await act(student, "replay:3");
      await student.getByText(/Sur 1\s000 journées simulées/).waitFor();
      assert(await student.locator(".replay svg path.ref").count());
    }
    await act(student, "report:answers");
    assert(await student.locator(".report .report-answers table").first().isVisible());
    assert(await student.locator(".report .chart").isHidden());
    await act(student, "report:chart");
    if (i === 3) {
      assert.equal(response.cases[2].result.delta, 75);
      await act(student, "exam:3");
      await student.locator(".exam-option").first().click();
      await student.click("[data-form=exam] button[type=submit]");
      await student.waitForSelector(".exam-feedback");
      await act(student, "dismiss");
    }
    await act(student, "hub");
  }
  await teacher.reload();
  await teacher.getByText("Élève témoin").first().waitFor();
  const download = teacher.waitForEvent("download");
  await act(teacher, "export");
  const csv = await readFile(await (await download).path(), "utf8");
  for (const label of [
    "Élève témoin",
    "Signalement",
    "Borne basse",
    "Facteur explicatif",
  ])
    assert(csv.includes(label), label);
  assert(!csv.includes("undefined"));
  await teacher.locator('[data-act^="manage:"]').first().click();
  await act(teacher, "solution:2");
  await teacher
    .getByText("Moyenne réelle du lot", { exact: false })
    .first()
    .waitFor();
  const solo = await browser.newPage();
  solo.setDefaultTimeout(7500);
  solo.on("pageerror", (e) => errors.push(e.message));
  await solo.goto(url);
  await act(solo, "solo");
  await solo.click(".switchView");
  await solo.click('[data-post="1"]');
  await act(solo, "case:1");
  await act(solo, "view:analyse");
  await solo.fill("[name=method]", "khi deux indépendance");
  await solo.click("[data-form=method] button[type=submit]");
  await solo.fill("[name=x]", "7,23");
  await solo.reload();
  await solo.waitForSelector("[name=x]");
  assert.equal(await solo.inputValue("[name=x]"), "7,23");
  assert.deepEqual(errors, []);
  console.log(
    "Trois verdicts, reprise après rechargement, achat et export enseignant vérifiés.",
  );
} finally {
  child.kill();
  await browser?.close();
}
