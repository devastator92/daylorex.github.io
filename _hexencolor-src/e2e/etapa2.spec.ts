import { expect, test } from '@playwright/test';
import { axe, isMobile, nav, open } from './helpers';

const AVISO = 'Aviso: guarda y exporta tu paleta para no perderla. Se guarda solo en este navegador: si borras sus datos, usas modo incógnito o cambias de equipo, se pierde.';
const SECTIONS = ['Paleta', 'Guardadas', 'Generar', 'Importar', 'Desde imagen', 'Mezclador', 'Rampas', 'Comparar', 'Degradados', 'Gradientes de malla', 'Fondos de paleta', 'Contrastes'];

test('primera visita: Daikeru CS, aviso visible y sin errores de consola', async ({ page }) => {
  const errors = await open(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Daikeru CS');
  await expect(page.getByLabel('Aviso sobre el guardado')).toContainText(AVISO);
  await expect(page.getByRole('button', { name: 'Exportar paleta' })).toBeVisible();
  for (const [i, hex] of ['1E4FFF', '0C1F66', '111111', 'FF2D2D', '00F2FE'].entries())
    await expect(page.getByLabel(`Hex del color ${i + 1}`, { exact: true })).toHaveValue(hex);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Daikeru CS');
  expect(errors).toEqual([]);
});

test('las 12 secciones, Atrás y Adelante, y el logo vuelve a Paleta', async ({ page }) => {
  await open(page);
  if (isMobile(page)) await page.getByRole('button', { name: 'Abrir menú' }).click();
  await expect(page.getByRole('navigation', { name: 'Secciones' }).getByRole('link')).toHaveText(SECTIONS);
  if (isMobile(page)) await page.keyboard.press('Escape');
  await nav(page, 'Mezclador');
  await expect(page).toHaveURL(/#\/mezclador$/);
  await nav(page, 'Contrastes');
  await expect(page).toHaveURL(/#\/contrastes$/);
  await page.goBack();
  await expect(page).toHaveURL(/#\/mezclador$/);
  await page.goForward();
  await expect(page).toHaveURL(/#\/contrastes$/);
  // Fuera de Paleta: franja compacta con selector, Deshacer y Rehacer.
  await expect(page.getByRole('region', { name: 'Paleta activa' })).toBeVisible();
  await expect(page.getByLabel('Aviso sobre el guardado')).toHaveCount(0);
  await page.getByRole('link', { name: /DAYLOREX|HexenColor/ }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Daikeru CS');
});

test('menú de celular: se cierra al elegir, al tocar afuera y con Escape', async ({ page }) => {
  test.skip(!isMobile(page), 'solo bajo 680 px');
  await open(page);
  const btn = page.getByRole('button', { name: 'Abrir menú' });
  await btn.click();
  await expect(page.locator('#menu-movil')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#menu-movil')).toHaveCount(0);
  await expect(btn).toBeFocused();
  await btn.click();
  await page.mouse.click(180, 760);
  await expect(page.locator('#menu-movil')).toHaveCount(0);
  await btn.click();
  await page.getByRole('link', { name: 'Rampas', exact: true }).click();
  await expect(page.locator('#menu-movil')).toHaveCount(0);
  await expect(page.locator('header')).toContainText('Rampas');
});

test('Nueva, sin guardar, preguntar antes de perderla y Guardar paleta', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Nueva' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Paleta nueva');
  await expect(page.getByText('Sin guardar').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Exportar paleta' })).toHaveCount(0);
  await page.getByLabel('Agregar colores').fill('#123456 abcdef');
  await page.getByRole('button', { name: 'Agregar', exact: true }).click();
  await expect(page.getByLabel('Hex del color 1', { exact: true })).toHaveValue('123456');
  // Sobrevive a una recarga y no aparece en Guardadas.
  await page.reload();
  await expect(page.getByLabel('Hex del color 2', { exact: true })).toHaveValue('ABCDEF');
  await nav(page, 'Guardadas');
  await expect(page.getByRole('list', { name: 'Paletas guardadas' }).getByRole('listitem')).toHaveCount(1);
  await nav(page, 'Paleta');
  await page.getByRole('button', { name: 'Nueva' }).click();
  const dlg = page.getByRole('dialog', { name: 'Tienes una paleta sin guardar' });
  await expect(dlg).toBeVisible();
  await dlg.getByRole('button', { name: 'Guardar primero' }).click();
  const name = page.getByRole('dialog', { name: 'Guardar paleta' });
  await name.getByRole('button', { name: 'Guardar' }).click();
  await expect(name.getByText('Este campo es obligatorio.')).toBeVisible();
  await name.getByLabel('Nombre de la paleta').fill('Prueba e2e');
  await name.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Paleta nueva');
  await nav(page, 'Guardadas');
  await expect(page.getByRole('heading', { name: 'Prueba e2e' })).toBeVisible();
});

test('una paleta de 20 colores sigue ahí al recargar', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Nueva' }).click();
  const hexes = Array.from({ length: 20 }, (_, i) => (0x102030 + i * 0x070b05).toString(16).toUpperCase().padStart(6, '0'));
  await page.getByLabel('Agregar colores').fill(hexes.map((h) => '#' + h).join(' '));
  await page.getByLabel('Agregar colores').press('Enter');
  await page.getByRole('button', { name: 'Guardar paleta' }).click();
  await page.getByLabel('Nombre de la paleta').fill('Veinte');
  await page.getByLabel('Nombre de la paleta').press('Enter');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Veinte');
  await expect(page.getByLabel(/^Hex del color \d+$/)).toHaveCount(20);
  for (const [i, h] of hexes.entries()) await expect(page.getByLabel(`Hex del color ${i + 1}`, { exact: true })).toHaveValue(h);
});

test('deshacer, rehacer, ordenar y bloquear', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Por tono' }).click();
  await expect(page.getByLabel('Hex del color 1', { exact: true })).toHaveValue('111111');
  await page.getByRole('button', { name: 'Deshacer' }).first().click();
  await expect(page.getByLabel('Hex del color 1', { exact: true })).toHaveValue('1E4FFF');
  await page.getByRole('button', { name: 'Rehacer' }).first().click();
  await expect(page.getByLabel('Hex del color 1', { exact: true })).toHaveValue('111111');
  await page.getByRole('button', { name: 'Bloquear #FF2D2D' }).click();
  await page.getByRole('button', { name: 'Invertir' }).click();
  await expect(page.getByRole('button', { name: 'Desbloquear #FF2D2D' })).toBeVisible();
});

test('el campo hex: # fijo, solo dígitos hex y pegar con o sin #', async ({ page }) => {
  await open(page);
  const f = page.getByLabel('Hex del color 1', { exact: true });
  await f.fill('zz12gg34ab');
  await expect(f).toHaveValue('1234AB');
  await f.press('Enter');
  await f.blur();
  await expect(page.getByRole('button', { name: /Color 1, #1234AB/ })).toBeVisible();
});

test('tema: Oscuro persiste al recargar y Sistema sigue al sistema', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await open(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'claro');
  if (isMobile(page)) await page.getByRole('button', { name: 'Abrir menú' }).click();
  await page.getByRole('radio', { name: 'Oscuro' }).check({ force: true });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'oscuro');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'oscuro');
  expect(await page.evaluate(() => localStorage.getItem('hexencolor:tema'))).toBe('oscuro');
  if (isMobile(page)) await page.getByRole('button', { name: 'Abrir menú' }).click();
  await page.getByRole('radio', { name: 'Sistema' }).check({ force: true });
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'oscuro');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'claro');
});

test('respaldo: descargar y restaurar sin duplicar', async ({ page }) => {
  await open(page, '#/guardadas');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Descargar todas mis paletas' }).click()]);
  const path = await dl.path();
  await page.locator('input[type=file]').setInputFiles(path);
  await expect(page.getByRole('status')).toContainText('Restauradas 0 paletas');
  await expect(page.getByRole('list', { name: 'Paletas guardadas' }).getByRole('listitem')).toHaveCount(1);
});

for (const scheme of ['light', 'dark'] as const) {
  test(`accesibilidad axe en cada sección, tema ${scheme === 'light' ? 'claro' : 'oscuro'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page);
    for (const hash of ['#/', '#/guardadas', '#/generar', '#/importar', '#/desde-imagen', '#/mezclador', '#/rampas', '#/comparar', '#/degradados', '#/mallas', '#/fondos', '#/contrastes', '#/privacidad', '#/creditos']) {
      await page.goto(hash);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await axe(page);
    }
  });
}
