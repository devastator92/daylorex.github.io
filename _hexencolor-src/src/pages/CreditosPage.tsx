import cnl from '../../node_modules/color-name-list/LICENSE?raw';
import spectral from '../../node_modules/spectral.js/LICENSE?raw';
import react from '../../node_modules/react/LICENSE?raw';
import idb from '../../node_modules/idb/LICENSE?raw';
import fflate from '../../node_modules/fflate/LICENSE?raw';
import manrope from '../../node_modules/@fontsource-variable/manrope/LICENSE?raw';
import jbmono from '../../node_modules/@fontsource-variable/jetbrains-mono/LICENSE?raw';

const CREDITS = [
  { name: 'color-name-list', use: 'nombres de colores', license: 'MIT', text: cnl },
  { name: 'spectral.js', use: 'mezcla de pintura (Kubelka-Munk)', license: 'MIT', text: spectral },
  { name: 'React', use: 'interfaz', license: 'MIT', text: react },
  { name: 'idb', use: 'acceso a IndexedDB', license: 'ISC', text: idb },
  { name: 'fflate', use: 'archivos ZIP (.kpl de Krita)', license: 'MIT', text: fflate },
  { name: 'Manrope', use: 'tipografía', license: 'SIL Open Font License 1.1', text: manrope },
  { name: 'JetBrains Mono', use: 'tipografía de los valores', license: 'SIL Open Font License 1.1', text: jbmono },
];

export function CreditosPage() {
  return (
    <article className="flex max-w-3xl flex-col gap-4">
      <h1 tabIndex={-1} className="text-2xl font-extrabold tracking-tight">Créditos y licencias</h1>
      <p>HexenColor usa estas obras de terceros. Agradecemos a sus autores.</p>
      {CREDITS.map((c) => (
        <details key={c.name} className="card p-4">
          <summary className="cursor-pointer font-semibold">
            {c.name} · {c.use} · {c.license}
          </summary>
          <pre className="mono mt-3 max-h-80 overflow-auto text-xs whitespace-pre-wrap">{c.text}</pre>
        </details>
      ))}
    </article>
  );
}
