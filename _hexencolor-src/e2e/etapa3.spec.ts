import { expect, test, type Page } from '@playwright/test';
import { open } from './helpers';

const info = (page: Page) => page.getByRole('region', { name: 'Información del color' });
const selectColor = (page: Page, hex: string) => page.getByRole('button', { name: new RegExp(`^Color \\d+, ${hex}`) }).click();

test('información del color de #FF2D2D, con nombre y valores copiables', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = await open(page);
  await selectColor(page, '#FF2D2D');
  const s = info(page);
  await expect(s.getByLabel('Hex del color en foco')).toHaveValue('FF2D2D');
  await expect(s.getByRole('button', { name: /^RGB.*255,\ 45,\ 45.*Copiar$/ })).toBeVisible();
  await expect(s.getByRole('button', { name: /^HSL.*0°,\ 100\s%,\ 59\s%.*Copiar$/ })).toBeVisible();
  await expect(s.getByRole('button', { name: /^CMYK.*0\s%,\ 82\s%,\ 82\s%,\ 0\s%.*Copiar$/ })).toBeVisible();
  await expect(s.getByRole('button', { name: /^Web\ seguro.*\#FF3333.*Copiar$/ })).toBeVisible();
  await expect(s.getByText(/nombre (exacto|aproximado)/)).toBeVisible({ timeout: 15000 });
  await s.getByRole('button', { name: /^RGB.*255,\ 45,\ 45.*Copiar$/ }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('255, 45, 45');
  // Complementaria HSL en la rueda digital.
  await expect(page.getByRole('list', { name: /^Complementaria: #FF2D2D, #2DFFFF$/ })).toBeVisible();
  // Datos del color: todas las filas.
  const datos = page.getByRole('region', { name: 'Datos del color' });
  for (const k of ['RGB', 'HSL', 'HSV', 'CMYK (aprox.)', 'XYZ', 'Yxy', 'Hunter Lab', 'CIE-Lab', 'CIE-LCH', 'Web seguro', 'Temperatura aprox.'])
    await expect(datos.getByRole('rowheader', { name: k, exact: true })).toBeVisible();
  await expect(datos.getByRole('row', { name: /^G 00101101 55 45 2D$/ })).toBeVisible();
  for (const t of ['Matices', 'Cómo se lee y se percibe', 'Análisis según la teoría', 'Paleta en uso', 'Descargar y exportar'])
    await expect(page.getByRole('region', { name: t })).toBeVisible();
  expect(errors).toEqual([]);
});

test('negro puro: temperatura sin dato', async ({ page }) => {
  await open(page);
  await page.getByLabel('Agregar colores').fill('#000000');
  await page.getByRole('button', { name: 'Agregar', exact: true }).click();
  await expect(info(page).getByRole('button', { name: /^Temperatura.*Sin\ dato.*Copiar$/ })).toBeVisible();
});

test('rosa cromática: se abre al tocar el campo, sigue al teclado y al hex, y se cierra', async ({ page }) => {
  await open(page);
  const field = page.getByLabel('Agregar colores');
  await field.click();
  const rose = page.getByRole('group', { name: 'Rosa cromática' });
  await expect(rose).toBeVisible();
  const wheel = rose.getByRole('slider', { name: 'Tono y saturación' });
  await wheel.focus();
  await page.keyboard.press('ArrowRight'); // tono 5°
  await expect(field).toHaveValue(/^#[0-9A-F]{6}$/);
  await expect(wheel).toHaveAttribute('aria-valuenow', '5');
  await expect(rose.getByText(/· (exacto|aproximado) ·/)).toBeVisible({ timeout: 15000 });
  // Al escribir un hex, el puntero va a ese color (#00FF00 = 120°).
  await field.fill('#00FF00');
  await expect(wheel).toHaveAttribute('aria-valuenow', '120');
  // Sigue abierta después de agregar.
  await field.press('Enter');
  await expect(rose).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(rose).toHaveCount(0);
  await field.click();
  await expect(rose).toBeVisible();
  await rose.getByRole('button', { name: 'Cerrar rueda' }).click();
  await expect(rose).toHaveCount(0);
  await expect(field).toBeFocused();
  await field.click();
  await page.getByRole('heading', { level: 1 }).click();
  await expect(rose).toHaveCount(0);
});

test('Color aleatorio: llena el campo y muestra el cuadro, sin abrir la rueda ni cambiar la paleta', async ({ page }) => {
  await open(page);
  const before = await page.getByLabel(/^Hex del color \d+$/).count();
  await page.getByRole('button', { name: 'Color aleatorio' }).click();
  const value = await page.getByLabel('Agregar colores').inputValue();
  expect(value).toMatch(/^#[0-9A-F]{6}$/);
  await expect(page.getByRole('button', { name: `Copiar ${value}` })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Rosa cromática' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Color aleatorio' }).click();
  expect(await page.getByLabel('Agregar colores').inputValue()).not.toBe(value);
  expect(await page.getByLabel(/^Hex del color \d+$/).count()).toBe(before);
});

test('color al azar en el panel: vista previa con su información, y agregarlo si se quiere', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Ver un color al azar' }).click();
  await expect(page.getByText('Vista previa: este color todavía no está en la paleta.')).toBeVisible();
  await expect(page.getByLabel(/^Hex del color \d+$/)).toHaveCount(5);
  await page.getByRole('button', { name: 'Agregar a la paleta', exact: true }).first().click();
  await expect(page.getByLabel(/^Hex del color \d+$/)).toHaveCount(6);
});

test('selector propio: hex primero y seleccionado, y edición con un solo paso de deshacer', async ({ page }) => {
  await open(page);
  await selectColor(page, '#1E4FFF');
  await page.getByRole('button', { name: 'Editar con selector' }).click();
  const panel = page.getByRole('group', { name: 'Selector de color' });
  const hex = panel.getByLabel('Hex');
  await expect(hex).toBeFocused();
  expect(await hex.evaluate((el: HTMLInputElement) => [el.selectionStart, el.selectionEnd])).toEqual([0, 6]);
  const area = panel.getByRole('slider', { name: 'Saturación y brillo' });
  await area.focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowDown');
  await expect(page.getByLabel('Hex del color 1', { exact: true })).not.toHaveValue('1E4FFF');
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await page.getByRole('button', { name: 'Deshacer' }).first().click();
  await expect(page.getByLabel('Hex del color 1', { exact: true })).toHaveValue('1E4FFF');
});

test('en blanco se ocultan las secciones que necesitan colores', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Nueva' }).click();
  await expect(page.getByRole('region', { name: 'Información del color' })).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Paleta en uso' })).toHaveCount(0);
  await expect(page.getByText('Esta paleta está en blanco.')).toBeVisible();
});
