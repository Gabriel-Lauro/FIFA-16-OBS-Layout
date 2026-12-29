// Gera a cerimônia que o site usa. Rode aqui dentro depois de mexer em src/, index.html ou estilo.css.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs';
import { TIMES } from './src/logica.js';
process.chdir(import.meta.dirname);
// as bandeiras vão embutidas no app.js
const b = Object.fromEntries(TIMES.map(t => [t.arq, 'data:image/png;base64,' + readFileSync(`../public/bandeiras/${t.arq}.png`, 'base64')]));
writeFileSync('src/bandeiras.js', '// gerado por build.mjs\nexport default ' + JSON.stringify(b) + ';\n');
mkdirSync('../public/cerimonia', { recursive: true });
await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', outfile: '../public/cerimonia/app.js', target: 'es2022', charset: 'utf8', tsconfigRaw: '{}' });
copyFileSync('estilo.css', '../public/cerimonia/estilo.css');

const html = readFileSync('index.html', 'utf8').replace('<body>', '<body data-api="/fifa/api/sorteio">').replace('href="estilo.css"', 'href="/fifa/cerimonia/estilo.css"').replace('src="app.js"', 'src="/fifa/cerimonia/app.js"');
// fora de public/, porque a página exige a senha do admin
writeFileSync('../src/lib/cerimonia-html.ts', '// Gerado por cerimonia/build.mjs a partir de cerimonia/index.html.\nexport const HTML = ' + JSON.stringify(html) + ';\n');
writeFileSync('../src/lib/logica.js', '// Cópia gerada por cerimonia/build.mjs. Edite cerimonia/src/logica.js.\n' + readFileSync('src/logica.js', 'utf8'));
