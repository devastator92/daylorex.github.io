import { expect, test } from '@playwright/test';
import { axe, open } from './helpers';

const setHex = async (page: import('@playwright/test').Page, label: string, hex: string) => {
  const f = page.getByLabel(label, { exact: true });
  await f.fill(hex);
  await f.blur();
};

test('contrastes: relación, criterios, intercambiar y ajustar a AA/AAA', async ({ page }) => {
  const errors = await open(page, '#/contrastes');
  await setHex(page, 'Hex del texto', '777777');
  await setHex(page, 'Hex del fondo', 'FFFFFF');
  await expect(page.getByText('4.47:1')).toBeVisible();
  const res = page.getByRole('table', { name: 'Resultado según WCAG 2' });
  await expect(res.getByRole('row', { name: /Texto normal, AA/ }).first()).toContainText('No pasa');
  await expect(res.getByRole('row', { name: /Texto grande, AA 3:1/ })).toContainText('Pasa');
  await expect(res.getByRole('row', { name: /Íconos y bordes/ })).toContainText('Pasa');

  await page.getByRole('button', { name: 'Ajustar texto a AA', exact: true }).click();
  await expect(page.getByText(/Texto ajustado a AA: de #777777 a #7\w{5}/)).toBeVisible();
  const aa = await page.getByLabel('Hex del texto', { exact: true }).inputValue();
  expect(aa).toMatch(/^7[0-6][0-9A-F]{4}$/); // apenas más oscuro, mismo gris
  await expect(page.getByText(/^4\.5\d:1$/)).toBeVisible();

  await page.getByRole('button', { name: 'Ajustar texto a AAA', exact: true }).click();
  await expect(page.getByText(/^7\.\d\d:1$/)).toBeVisible();

  await page.getByRole('button', { name: 'Intercambiar' }).click();
  await expect(page.getByLabel('Hex del fondo', { exact: true })).not.toHaveValue('FFFFFF');
  await expect(page.getByLabel('Hex del texto', { exact: true })).toHaveValue('FFFFFF');

  // Imposible: rojo puro sobre gris medio a AAA.
  await setHex(page, 'Hex del texto', 'FF0000');
  await setHex(page, 'Hex del fondo', '808080');
  await page.getByRole('button', { name: 'Ajustar texto a AAA', exact: true }).click();
  await expect(page.getByText(/No es posible llegar a AAA/)).toBeVisible();
  await axe(page);
  expect(errors).toEqual([]);
});

test('contrastes: tabla de combinaciones y ayuda de WCAG 2', async ({ page }) => {
  await open(page, '#/contrastes');
  const table = page.getByRole('region', { name: 'Tabla de combinaciones' });
  await expect(table.getByRole('button')).toHaveCount(20); // 5 colores: 5 × 4
  await table.getByRole('button', { name: /^Texto #00F2FE sobre #111111/ }).click();
  await expect(page.getByLabel('Hex del texto', { exact: true })).toHaveValue('00F2FE');
  await expect(page.getByLabel('Hex del fondo', { exact: true })).toHaveValue('111111');
  await page.getByRole('button', { name: '¿Qué es WCAG 2?' }).first().click();
  const d = page.getByRole('dialog', { name: 'Qué mide WCAG 2' });
  await expect(d).toContainText('24 px');
  await expect(d).toContainText('AAA');
  await axe(page);
  await page.keyboard.press('Escape');
  await expect(d).toBeHidden();
});
