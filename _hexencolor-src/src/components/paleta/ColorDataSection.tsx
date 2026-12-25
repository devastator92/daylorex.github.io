import { channelBases, proportions } from '../../lib/color/convert';
import { valuesOf } from '../../lib/format';
import { copy } from '../Toast';
import { Section, useFocusColor } from './common';

function Bars({ title, parts }: { title: string; parts: { label: string; value: number; color: string }[] }) {
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-sm font-semibold">{title}</figcaption>
      <div className="flex h-6 overflow-hidden rounded-md border border-line" aria-hidden="true">
        {parts.map((p) => (
          <span key={p.label} style={{ width: `${p.value * 100}%`, background: p.color }} />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 text-sm">
        {parts.map((p) => (
          <li key={p.label}>
            <span className="inline-block size-3 rounded-sm border border-line align-middle" style={{ background: p.color }} /> {p.label}: <span className="mono">{Math.round(p.value * 100)} %</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

/** 2. Datos del color: tabla de espacios, base numérica por canal y proporciones. */
export function ColorDataSection() {
  const { hex } = useFocusColor();
  if (!hex) return null;
  const v = valuesOf(hex);
  const rows: [string, string][] = [
    ['RGB', v.rgb],
    ['HSL', v.hsl],
    ['HSV', v.hsv],
    ['CMYK (aprox.)', v.cmyk],
    ['XYZ', v.xyz],
    ['Yxy', v.yxy],
    ['Hunter Lab', v.hunter],
    ['CIE-Lab', v.lab],
    ['CIE-LCH', v.lch],
    ['Web seguro', v.webSafe],
    ['Temperatura aprox.', v.temp],
  ];
  const bases = channelBases(hex);
  const prop = proportions(hex);

  return (
    <Section id="datos" title="Datos del color" intro="Espacios de color con iluminante D65 y observador de 2°. Toca un valor para copiarlo.">
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Tabla de espacios de color">
        <table className="w-full text-sm">
          <caption className="sr-only">Valores de {hex} en cada espacio de color</caption>
          <tbody>
            {rows.map(([k, val]) => (
              <tr key={k} className="border-b border-line last:border-0">
                <th scope="row" className="py-1.5 pr-4 text-left font-semibold whitespace-nowrap">{k}</th>
                <td className="py-1.5">
                  <button type="button" className="mono rounded px-1 text-left hover:bg-surface-2" onClick={() => copy(val.replace(/\u00a0/g, ' '), `${k} ${val}`)}>{val}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Tabla de base numérica">
        <table className="w-full text-sm">
          <caption className="mb-2 text-left font-semibold">Base numérica por canal</caption>
          <thead>
            <tr className="border-b border-line text-left">
              <th scope="col" className="py-1.5 pr-4">Canal</th>
              <th scope="col" className="py-1.5 pr-4">Binario</th>
              <th scope="col" className="py-1.5 pr-4">Octal</th>
              <th scope="col" className="py-1.5 pr-4">Decimal</th>
              <th scope="col" className="py-1.5">Hexadecimal</th>
            </tr>
          </thead>
          <tbody className="mono">
            {bases.map((b) => (
              <tr key={b.channel} className="border-b border-line last:border-0">
                <th scope="row" className="py-1.5 pr-4 text-left font-sans">{b.channel}</th>
                <td className="py-1.5 pr-4">{b.bin}</td>
                <td className="py-1.5 pr-4">{b.oct}</td>
                <td className="py-1.5 pr-4">{b.dec}</td>
                <td className="py-1.5">{b.hex}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Bars
          title="Proporciones en RGB"
          parts={[
            { label: 'Rojo', value: prop.rgb.r, color: '#FF0000' },
            { label: 'Verde', value: prop.rgb.g, color: '#00C000' },
            { label: 'Azul', value: prop.rgb.b, color: '#0040FF' },
          ]}
        />
        <Bars
          title="Proporciones en CMYK"
          parts={[
            { label: 'Cian', value: prop.cmyk.c, color: '#00B7EB' },
            { label: 'Magenta', value: prop.cmyk.m, color: '#E5007E' },
            { label: 'Amarillo', value: prop.cmyk.y, color: '#FFE600' },
            { label: 'Negro', value: prop.cmyk.k, color: '#1A1A1A' },
          ]}
        />
      </div>
    </Section>
  );
}
