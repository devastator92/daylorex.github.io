import { familyEs } from './names';
import { ramp, type RampStep } from './ramp';

const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Rampas con un nombre de variable único por color, tomado de su familia en español (azul, azul-2…). */
export function namedRamps(hexes: string[]): { key: string; hex: string; steps: RampStep[] }[] {
  const seen = new Map<string, number>();
  return hexes.map((hex) => {
    const base = slug(familyEs(hex)) || 'color';
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return { key: n === 1 ? base : `${base}-${n}`, hex, steps: ramp(hex) };
  });
}

export function rampsToCss(ramps: ReturnType<typeof namedRamps>): string {
  const lines = ramps.flatMap((r) => r.steps.map((s) => `  --${r.key}-${s.step}: ${s.hex};${s.original ? ' /* original */' : ''}`));
  return `:root {\n${lines.join('\n')}\n}\n`;
}

/** Tailwind 4 (@theme) y, como comentario, el objeto para tailwind.config de la versión 3. */
export function rampsToTailwind(ramps: ReturnType<typeof namedRamps>): string {
  const theme = ramps.flatMap((r) => r.steps.map((s) => `  --color-${r.key}-${s.step}: ${s.hex};`));
  const v3 = ramps
    .map((r) => `      '${r.key}': {\n${r.steps.map((s) => `        ${s.step}: '${s.hex}',`).join('\n')}\n      },`)
    .join('\n');
  return `/* Tailwind CSS 4 */\n@theme {\n${theme.join('\n')}\n}\n\n/* Tailwind CSS 3: tailwind.config.js\nmodule.exports = {\n  theme: {\n    extend: {\n      colors: {\n${v3}\n      },\n    },\n  },\n};\n*/\n`;
}
