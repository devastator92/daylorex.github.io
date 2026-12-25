import { expect, test, type Page } from '@playwright/test';
import { axe, open } from './helpers';

const DAIKERU = ['#1E4FFF', '#0C1F66', '#111111', '#FF2D2D', '#00F2FE'];

/** PNG hecho en el navegador: franjas de Daikeru CS y un cuadro cian de ~0,2 % del área. */
async function testPng(page: Page) {
  const b64 = await page.evaluate((hexes) => {
    const c = document.createElement('canvas');
    c.width = 500;
    c.height = 400;
    const x = c.getContext('2d')!;
    const widths = [200, 130, 100, 70];
    let left = 0;
    hexes.slice(0, 4).forEach((h, i) => {
      x.fillStyle = h;
      x.fillRect(left, 0, widths[i], 400);
      left += widths[i];
    });
    x.fillStyle = hexes[4];
    x.fillRect(300, 180, 20, 20); // 400 px de 200 000 = 0,2 %
    return c.toDataURL('image/png').split(',')[1];
  }, DAIKERU);
  return Buffer.from(b64, 'base64');
}

test('desde imagen: los 5 hex exactos, con el acento de 0,2 %, y cuentagotas', async ({ page }) => {
  const errors = await open(page, '#/desde-imagen');
  await page.locator('input[type=file]').setInputFiles({ name: 'daikeru.png', mimeType: 'image/png', buffer: await testPng(page) });
  const list = page.getByRole('list', { name: 'Colores extraídos' });
  await page.getByLabel('Cantidad').fill('5');
  await expect(list.getByRole('listitem')).toHaveCount(5);
  for (const h of DAIKERU) await expect(list.getByText(h, { exact: true })).toBeVisible();
  await expect(list.getByRole('listitem').last()).toContainText('0,2');

  // Cuentagotas con teclado: el centro (250, 200) cae en la franja #0C1F66.
  const img = page.getByRole('img', { name: /Imagen daikeru\.png/ });
  await img.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Tomado: #0C1F66')).toBeVisible();
  // Con el mouse sobre el acento cian.
  const box = (await img.boundingBox())!;
  await page.mouse.click(box.x + (310 / 500) * box.width, box.y + (190 / 400) * box.height);
  await expect(page.getByText('Tomado: #00F2FE')).toBeVisible();
  await axe(page);
  expect(errors).toEqual([]);
});

test('importar: JSON de prueba con vista previa y guardado con nombres', async ({ page }) => {
  const errors = await open(page, '#/importar');
  const json = { nombre: 'Prueba importada', colores: [{ hex: '#FF2D2D', nombre: 'Rojo vivo' }, { hex: '#00F2FE', nombre: 'Cian' }] };
  await page.locator('input[type=file]').setInputFiles({ name: 'prueba.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(json)) });
  const prev = page.getByRole('region', { name: 'Vista previa' });
  await expect(prev.getByLabel('Nombre de la paleta')).toHaveValue('Prueba importada');
  await expect(prev.getByText('Rojo vivo')).toBeVisible();
  await axe(page);
  await prev.getByRole('button', { name: 'Guardar en Guardadas' }).click();
  await expect(page.getByText(/Guardada «Prueba importada»/)).toBeVisible();
  await page.goto('#/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Prueba importada/);
  await expect(page.getByLabel(/^Hex del color \d+$/)).toHaveCount(2);
  expect(errors).toEqual([]);
});

test('importar: texto pegado y errores claros', async ({ page }) => {
  await open(page, '#/importar');
  const box = page.getByLabel(/O pega el contenido/);
  await box.fill('hola');
  await page.getByRole('button', { name: 'Leer texto pegado' }).click();
  await expect(page.getByRole('alert')).toContainText('No encontré colores');
  await box.fill('3a2b3b\n2d4a54\n0c7475\nbc4a9b\neb8d9c\nffd8ba');
  await page.getByRole('button', { name: 'Leer texto pegado' }).click();
  const items = page.getByRole('list', { name: 'Colores a importar' }).getByRole('listitem');
  await expect(items).toHaveCount(6);
  await expect(items.first()).toContainText('#3A2B3B');
  await expect(items.last()).toContainText('#FFD8BA');
});

test('Lospec en dos pasos: valida el nombre y abre solo su JSON', async ({ page }) => {
  await open(page, '#/importar');
  const field = page.getByLabel('Enlace de Lospec');
  await field.fill('https://lospec.com/palette-list?tag=gameboy');
  await page.getByRole('button', { name: 'Revisar enlace' }).click();
  await expect(page.getByText(/es de una lista/)).toBeVisible();
  await field.fill('https://lospec.com/palette-list/cybergum6');
  await page.getByRole('button', { name: 'Revisar enlace' }).click();
  const a = page.getByRole('link', { name: 'Abrir cybergum6.json en Lospec' });
  await expect(a).toHaveAttribute('href', 'https://lospec.com/palette-list/cybergum6.json');
  await expect(a).toHaveAttribute('target', '_blank');
  await expect(a).toHaveAttribute('rel', /noopener/);
  await axe(page);
});
