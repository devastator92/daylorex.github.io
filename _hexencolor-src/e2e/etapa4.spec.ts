import { expect, test, type Page } from '@playwright/test';
import { open } from './helpers';

const setHex = async (page: Page, n: number, hex: string) => {
  const f = page.getByLabel(`Hex del color ${n} de la mezcla`);
  await f.fill(hex);
  await f.blur();
};
const result = (page: Page) => page.getByRole('region', { name: 'Resultado' });

test('mezcla RGB de #FF2D2D y #FFBF00 en partes iguales: #FF7617', async ({ page }) => {
  const errors = await open(page, '#/mezclador');
  await expect(page.getByRole('radio', { name: 'RGB' })).toBeChecked();
  await setHex(page, 1, 'FF2D2D');
  await setHex(page, 2, 'FFBF00');
  await expect(result(page).getByText('#FF7617', { exact: true })).toBeVisible();
  await expect(result(page).getByRole('button', { name: /^HSL.*25°, 100\s%, 55\s%/ })).toBeVisible();
  await expect(result(page).getByRole('button', { name: /^CMYK.*0\s%, 54\s%, 91\s%, 0\s%/ })).toBeVisible();
  // Pasos intermedios con dos colores.
  await expect(page.getByRole('list', { name: 'Pasos intermedios' }).getByRole('listitem')).toHaveCount(9);
  expect(errors).toEqual([]);
});

test('mezcla Pintura de #002185 y #FCD200 en partes iguales: #3D933E', async ({ page }) => {
  await open(page, '#/mezclador');
  await setHex(page, 1, '002185');
  await setHex(page, 2, 'FCD200');
  await page.getByText('Pintura', { exact: true }).click();
  await expect(result(page).getByText('#3D933E', { exact: true })).toBeVisible();
});

test('cantidades de 0 a 100 y tres colores', async ({ page }) => {
  await open(page, '#/mezclador');
  await setHex(page, 1, 'FF0000');
  await setHex(page, 2, '0000FF');
  const second = page.getByRole('list', { name: 'Colores de la mezcla' }).getByRole('listitem').nth(1).getByRole('slider');
  await second.fill('0');
  await expect(result(page).getByText('#FF0000', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Agregar color' }).click();
  await expect(page.getByRole('list', { name: 'Colores de la mezcla' }).getByRole('listitem')).toHaveCount(3);
  await expect(page.getByRole('heading', { name: 'Pasos intermedios' })).toHaveCount(0);
});

test('"Información del color" abre Paleta con el resultado sin agregarlo', async ({ page }) => {
  await open(page, '#/mezclador');
  await setHex(page, 1, 'FF2D2D');
  await setHex(page, 2, 'FFBF00');
  await result(page).getByRole('button', { name: 'Información del color' }).click();
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.getByLabel('Hex del color en foco')).toHaveValue('FF7617');
  await expect(page.getByText('Vista previa: este color todavía no está en la paleta.')).toBeVisible();
  await expect(page.getByLabel(/^Hex del color \d+$/)).toHaveCount(5);
});

test('rampas: diez escalones, original marcado, CSS y guardar como paleta', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, '#/rampas');
  const rojo = page.getByRole('list', { name: 'Rampa de #FF2D2D' });
  await expect(rojo.getByRole('button')).toHaveCount(10);
  await expect(rojo.getByRole('button', { name: /#FF2D2D, original/ })).toHaveCount(1);
  await page.getByRole('button', { name: 'Copiar CSS' }).click();
  const css = await page.evaluate(() => navigator.clipboard.readText());
  expect(css).toContain(':root {');
  expect(css).toMatch(/--rojo-\d+: #FF2D2D; \/\* original \*\//);
  await page.getByRole('button', { name: 'Copiar Tailwind' }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('@theme {');
  await page.getByRole('button', { name: 'Guardar como paleta', exact: true }).first().click();
  await page.goto('#/guardadas');
  await expect(page.getByRole('heading', { name: 'Daikeru CS · rampas' })).toBeVisible();
  await expect(page.getByText(/^50 colores/)).toBeVisible();
});

test('comparar dos paletas y una versión del historial', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Duplicar' }).click();
  await page.getByRole('button', { name: 'Quitar #111111' }).click();
  await page.goto('#/comparar');
  await page.getByLabel('Paleta B').selectOption({ label: 'Daikeru CS' });
  await expect(page.getByRole('heading', { name: /^Solo en B/ })).toContainText('(1)');
  await expect(page.getByRole('region', { name: 'Color más parecido' })).toBeVisible();
  await page.getByText('Una versión de su historial').click();
  await expect(page.getByRole('combobox', { name: /^Versión/ })).toBeEnabled();
  await expect(page.getByRole('heading', { name: /^Solo en B/ })).toContainText('(1)');
});
