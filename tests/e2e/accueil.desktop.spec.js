import { test, expect } from '@playwright/test';

test("la page d'accueil ne bascule qu'à partir de trois caractères", async ({ page }) => {
  await page.goto('/');
  const champ = page.locator('.landing-input-wrap input');
  await expect(champ).toBeVisible();
  // Le champ prend le focus au montage : l'attendre garantit que le composant
  // est hydraté, sinon les premières frappes partent dans le vide.
  await expect(champ).toBeFocused();
  await champ.click();

  // Frappes réelles, une par une : `fill` et `pressSequentially` reposent sur
  // un focus que l'action `use:focusInput` du champ leur dispute.
  // Une seule lettre ramenait les 8000 exercices et faisait disparaître le
  // hero avant que le premier mot soit écrit.
  await page.keyboard.press('s');
  await page.keyboard.press('u');
  await page.waitForTimeout(800);
  await expect(page.locator('.landing-hero')).toBeVisible();
  await expect(champ).toHaveValue('su');

  await page.keyboard.press('i');
  await expect(page.locator('.results-grid')).toBeVisible();
  await expect(page.locator('.landing-hero')).toHaveCount(0);
  await expect(page).toHaveURL(/q=sui/);
});

test('les classes et les programmes passent par Parcourir', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Parcourir par classe ou par programme' }).click();
  await expect(page).toHaveURL(/\/browse$/);
});

test('un lien qui porte un filtre ouvre toujours la recherche filtrée', async ({ page }) => {
  // On ne vérifie ici que les filtres, pas les résultats : /api/search est limité
  // à 30 requêtes par minute et par IP, et la suite entière s'en approche déjà.
  await page.route('**/api/search*', route => route.abort());
  await page.goto('/?filiere=PCSI');
  await expect(page.locator('.active-filters')).toContainText('Filière : PCSI');
  await expect(page.locator('.landing-hero')).toHaveCount(0);
});

test('un clic sur une carte du carrousel ouvre l’exercice, sans filtre implicite', async ({ page }) => {
  await page.goto('/');
  const carte = page.locator('.random-carousel__item .result-card').first();
  await expect(carte).toBeVisible();
  const href = await carte.locator('.result-title-link').getAttribute('href');
  // Le survol arrête le défilement automatique, qui déplacerait la carte sous le curseur.
  await carte.hover();
  await carte.locator('.result-preview').click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
});

test('la page d’accueil annonce qu’aucun compte n’est nécessaire', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.landing-subtitle')).toContainText('libres et sans compte');
});

test('le nombre d’exercices de l’accueil est compté jusqu’au vrai total', async ({ page }) => {
  await page.goto('/');
  // Le total lu par les lecteurs d'écran est le nombre final, rendu par le serveur.
  const total = (await page.locator('.landing-subtitle .sr-only').textContent()).trim();
  expect(total).toMatch(/^\d[\d\s ]*$/);
  await expect(page.locator('.landing-subtitle .count')).toHaveText(total);
});

test('sans animation demandée, le nombre est affiché d’emblée', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const total = (await page.locator('.landing-subtitle .sr-only').textContent()).trim();
  await expect(page.locator('.landing-subtitle .count')).toBeVisible();
  // Pas de comptage : le premier nombre visible est déjà le total.
  expect((await page.locator('.landing-subtitle .count').textContent()).trim()).toBe(total);
});

test('le chemin de l’accueil mène à la partie de Parcourir qu’il annonce', async ({ page }) => {
  await page.goto('/');
  const etapes = page.locator('.browse-path .crumb');
  await expect(etapes).toHaveCount(3);
  for (const [index, cle] of ['level', 'module', 'chapter'].entries()) {
    await expect(etapes.nth(index)).toHaveAttribute('href', new RegExp(`^/browse\\?.*${cle}=`));
  }
  const derniere = etapes.nth(2);
  await expect(derniere).toBeVisible();
  const annonce = (await derniere.locator('.crumb-count').textContent()).replace(/\D/g, '');
  await derniere.click();
  await expect(page).toHaveURL(/\/browse\?level=.+&module=.+&chapter=.+/);
  await expect(page.locator('.result-count strong')).toHaveText(annonce);
});

for (const largeur of [768, 700, 660]) {
  test(`l’en-tête tient en largeur à ${largeur} px`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 900 });
    await page.goto('/');
    const debordement = await page.locator('.app-header').evaluate(el => el.scrollWidth - el.clientWidth);
    expect(debordement).toBeLessThanOrEqual(0);
    // « À propos » ne se replie plus sur deux lignes.
    const hauteur = await page.locator('.about-link').evaluate(el => el.getBoundingClientRect().height);
    expect(hauteur).toBeLessThanOrEqual(40);
  });
}
