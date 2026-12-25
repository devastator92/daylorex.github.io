import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { axe, open } from './helpers';

const DAIKERU = ['#1E4FFF', '#0C1F66', '#111111', '#FF2D2D', '#00F2FE'];
const section = (page: Page) => page.getByRole('region', { name: 'Descargar y exportar' });

async function grab(page: Page, label: string) {
  const dl = page.waitForEvent('download');
  await section(page).getByRole('button', { name: label, exact: true }).click();
  const d = await dl;
  return { name: d.suggestedFilename(), data: readFileSync((await d.path())!) };
}

test('descargas: cada formato con su extensión real y los nombres de los colores', async ({ page }) => {
  const errors = await open(page, '#/');
  const expected: [string, RegExp][] = [
    ['TXT', /^daikeru-cs\.txt$/], ['CSV', /^daikeru-cs\.csv$/], ['JSON', /^daikeru-cs\.json$/],
    ['Tarjeta PNG', /^daikeru-cs-tarjeta\.png$/], ['Krita (.kpl)', /^daikeru-cs\.kpl$/],
    ['CSS', /^daikeru-cs\.css$/], ['SCSS', /^daikeru-cs\.scss$/], ['Tailwind', /^daikeru-cs-tailwind\.css$/], ['Lista de hex', /^daikeru-cs-hex\.txt$/],
  ];
  const files: Record<string, Buffer> = {};
  for (const [label, re] of expected) {
    const f = await grab(page, label);
    expect(f.name).toMatch(re);
    files[label] = f.data;
  }
  const json = JSON.parse(files.JSON.toString('utf8'));
  expect(json.nombre).toBe('Daikeru CS');
  expect(json.colores.map((c: { hex: string }) => c.hex)).toEqual(DAIKERU);
  for (const c of json.colores) expect(c.nombre).toBeTruthy();
  expect(files.TXT.toString('utf8')).toContain('Contraste con blanco');
  expect(files['Lista de hex'].toString('utf8').split('\n')[0]).toMatch(/^#1E4FFF \S/);
  expect(files['Krita (.kpl)'].subarray(30, 38).toString()).toBe('mimetype');
  // La tarjeta crece con la cantidad de colores: 150 + 5 × 124 + 80.
  const dims = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    return [img.naturalWidth, img.naturalHeight];
  }, files['Tarjeta PNG'].toString('base64'));
  expect(dims).toEqual([1400, 850]);
  await expect(section(page)).toContainText('sin perfil ICC');
  expect(errors).toEqual([]);
});

test('compartir: enlace de solo lectura, análisis y guardar una copia', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, '#/');
  await section(page).getByRole('button', { name: 'Crear y copiar enlace' }).click();
  const url = await page.getByLabel('Enlace para compartir').inputValue();
  expect(url).toMatch(/\/Hexencolors\/#\/p\/[A-Za-z0-9_-]+$/);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url);

  // Otro navegador (sin datos): lo abre y guarda una copia.
  const other = await (await page.context().browser()!.newContext()).newPage();
  const errors = await open(other, url.slice(url.indexOf('#')));
  await expect(other.getByRole('heading', { level: 1 })).toHaveText('Daikeru CS');
  await expect(other.getByText('Paleta compartida · solo lectura')).toBeVisible();
  await expect(other.getByRole('list', { name: 'Colores de la paleta compartida' }).getByRole('listitem')).toHaveCount(5);
  await expect(other.getByRole('region', { name: 'Análisis según la teoría' })).toBeVisible();
  await axe(other);
  await other.getByRole('button', { name: 'Guardar una copia' }).click();
  await other.getByRole('dialog').getByLabel('Nombre de la paleta').fill('Copia recibida');
  await other.getByRole('dialog').getByRole('button', { name: 'Guardar' }).click();
  await expect(other).toHaveURL(/#\/$/);
  await expect(other.getByRole('heading', { level: 1 })).toHaveText(/Copia recibida/);
  expect(errors).toEqual([]);

  await other.goto('#/p/no-es-valido');
  await expect(other.getByRole('heading', { level: 1 })).toHaveText('Enlace no válido');
});
