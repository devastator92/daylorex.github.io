import { expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** Abre una sección y falla si hay errores en la consola (incluidas violaciones de la CSP). */
export async function open(page: Page, hash = '#/') {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(hash);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  return errors;
}

export const isMobile = (page: Page) => (page.viewportSize()?.width ?? 1000) < 680;

/** Navega por el menú (barra completa o hamburguesa según el ancho). */
export async function nav(page: Page, label: string) {
  if (isMobile(page)) await page.getByRole('button', { name: 'Abrir menú' }).click();
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: label, exact: true }).click();
}

export async function axe(page: Page, exclude: string[] = []) {
  let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']);
  // Las muestras de color enseñan combinaciones a propósito y no se evalúan.
  for (const sel of ['[data-muestra]', ...exclude]) b = b.exclude(sel);
  const r = await b.analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}
