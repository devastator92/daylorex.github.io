// Revisa la carpeta publicada después de compilar. Sale con código 1 si algo no cumple.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL('../../Hexencolors/', import.meta.url));
const problems = [];
const files = [];

(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    // Jekyll no publica nombres que empiezan con "_" o ".".
    if (/^[_.]/.test(name)) problems.push(`Nombre no publicable: ${relative(OUT, full)}`);
    // El .gitignore de la raíz del repositorio ignora estos patrones.
    if (/\.(xml|log|bak|lib|obj|pyc)$/i.test(name) || /^(bin|build|debug.*|release.*)$/i.test(name))
      problems.push(`Lo ignoraría el .gitignore de la raíz: ${relative(OUT, full)}`);
    if (statSync(full).isDirectory()) walk(full);
    else files.push(full);
  }
})(OUT);

const html = readFileSync(join(OUT, 'index.html'), 'utf8');
if (!html.includes('http-equiv="Content-Security-Policy"')) problems.push('index.html no trae la CSP.');
if (!html.includes('/Hexencolors/')) problems.push('index.html no usa la base /Hexencolors/.');
for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  if (/^(https?:)?\/\//.test(m[1])) problems.push(`index.html pide un recurso externo: ${m[1]}`);
}
for (const f of files.filter((f) => f.endsWith('.css'))) {
  for (const m of readFileSync(f, 'utf8').matchAll(/url\(\s*['"]?([^'")]+)/g)) {
    if (/^(https?:)?\/\//.test(m[1])) problems.push(`${relative(OUT, f)} pide un recurso externo: ${m[1]}`);
  }
}

if (problems.length) {
  console.error('check-dist: problemas encontrados\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log(`check-dist: OK (${files.length} archivos en Hexencolors/)`);
