import { expect, test, type Page } from '@playwright/test';
import { axe, open } from './helpers';

/** Compara el PNG descargado con la vista previa en una cuadrícula de puntos relativos. */
async function pngMatchesPreview(page: Page, w: number, h: number) {
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar PNG' }).click();
  const d = await dl;
  expect(d.suggestedFilename()).toMatch(new RegExp(`-${w}x${h}\\.png$`));
  const b64 = (await import('node:fs')).readFileSync((await d.path())!).toString('base64');
  const diff = await page.evaluate(async (b64) => {
    // La CSP no deja usar fetch con data:, pero sí imágenes data:.
    const bmp = new Image();
    bmp.src = `data:image/png;base64,${b64}`;
    await bmp.decode();
    const big = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d')!;
    big.drawImage(bmp, 0, 0);
    const prev = document.querySelector<HTMLCanvasElement>('[data-lienzo] canvas')!;
    const small = prev.getContext('2d')!;
    let worst = 0;
    for (const fx of [0.05, 0.25, 0.5, 0.75, 0.95]) for (const fy of [0.05, 0.3, 0.5, 0.7, 0.95]) {
      const a = big.getImageData(Math.floor(fx * bmp.width), Math.floor(fy * bmp.height), 1, 1).data;
      const b = small.getImageData(Math.floor(fx * prev.width), Math.floor(fy * prev.height), 1, 1).data;
      worst = Math.max(worst, ...[0, 1, 2].map((i) => Math.abs(a[i] - b[i])));
    }
    return { worst, size: [bmp.width, bmp.height] };
  }, b64);
  expect(diff.size).toEqual([w, h]);
  expect(diff.worst).toBeLessThanOrEqual(6);
}

test('degradado: CSS, tipos, paradas, PNG igual a la vista previa y se guarda solo', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = await open(page, '#/degradados');
  await page.getByRole('button', { name: 'Usar colores de la paleta' }).click();
  await expect(page.getByRole('list', { name: 'Paradas del degradado' }).getByRole('listitem')).toHaveCount(5);
  await expect(page.getByLabel('CSS del degradado')).toContainText('linear-gradient(90deg in oklab, #1E4FFF 0%');
  await page.getByText('Cónico', { exact: true }).click();
  await page.getByText('RGB', { exact: true }).click();
  await expect(page.getByLabel('CSS del degradado')).toContainText('conic-gradient(from 90deg at 50% 50%, #1E4FFF 0%');
  await page.getByRole('button', { name: 'Copiar CSS' }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^background: conic-gradient/);
  await page.getByRole('button', { name: 'Agregar parada' }).click();
  await expect(page.getByRole('list', { name: 'Paradas del degradado' }).getByRole('listitem')).toHaveCount(6);
  await page.getByLabel('Tamaño del PNG').selectOption('cel');
  await pngMatchesPreview(page, 1179, 2556);
  await axe(page);
  await page.waitForTimeout(400);
  await page.reload();
  await expect(page.getByRole('list', { name: 'Paradas del degradado' }).getByRole('listitem')).toHaveCount(6);
  await expect(page.getByLabel('CSS del degradado')).toContainText('conic-gradient');
  expect(errors).toEqual([]);
});

test('malla: arrastrar con mouse, mover con teclado, CSS y PNG', async ({ page }) => {
  const errors = await open(page, '#/mallas');
  const pts = page.getByRole('list', { name: 'Puntos de la malla' }).getByRole('button');
  await expect(pts.first()).toBeVisible();
  const lienzo = (await page.locator('[data-lienzo]').boundingBox())!;
  const p1 = (await pts.first().boundingBox())!;
  await page.mouse.move(p1.x + p1.width / 2, p1.y + p1.height / 2);
  await page.mouse.down();
  await page.mouse.move(lienzo.x + lienzo.width * 0.1, lienzo.y + lienzo.height * 0.2, { steps: 5 });
  await page.mouse.up();
  await expect(pts.first()).toHaveAccessibleName(/en 10 % horizontal y 20 % vertical/);
  await pts.first().focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Shift+ArrowDown');
  await expect(pts.first()).toHaveAccessibleName(/en 11 % horizontal y 25 % vertical/);
  await expect(page.getByLabel('CSS de la malla')).toContainText('at 11% 25%');
  await page.getByRole('button', { name: 'Agregar punto' }).click();
  await expect(pts).toHaveCount(5);
  await page.getByLabel('Tamaño del PNG').selectOption('ultra');
  await pngMatchesPreview(page, 3440, 1440);
  await axe(page);
  expect(errors).toEqual([]);
});

test('fondos: cada estilo se dibuja y el PNG coincide', async ({ page }) => {
  const errors = await open(page, '#/fondos');
  for (const s of ['Filas', 'Cuadrícula', 'Círculos', 'Aurora', 'Degradado', 'Ondas', 'Hexágonos', 'Rayas', 'Columnas']) {
    await page.getByText(s, { exact: true }).click();
    await expect(page.getByRole('img', { name: `Vista previa del fondo ${s.toLowerCase()}` })).toBeVisible();
  }
  await expect(page.getByLabel('Mostrar nombre')).toBeChecked();
  await page.getByText('Ondas', { exact: true }).click();
  await page.getByText('Marcadas', { exact: true }).click();
  await pngMatchesPreview(page, 1920, 1080);
  await page.getByText('Columnas', { exact: true }).click();
  await page.getByLabel('Tamaño del PNG').selectOption('qhd');
  await pngMatchesPreview(page, 2560, 1440);
  await axe(page);
  expect(errors).toEqual([]);
});
