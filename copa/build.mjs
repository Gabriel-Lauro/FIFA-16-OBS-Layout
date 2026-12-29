// Junta tudo em app.js, para o index.html abrir com dois cliques (sem servidor). As bandeiras vão embutidas:
// o WebGL não aceita imagem lida direto do disco.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs';
import { TIMES } from './src/logica.js';
const b = Object.fromEntries(TIMES.map(t => [t.arq, 'data:image/png;base64,' + readFileSync(`bandeiras/${t.arq}.png`, 'base64')]));
writeFileSync('src/bandeiras.js', '// gerado por build.mjs\nexport default ' + JSON.stringify(b) + ';\n');
await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', outfile: 'app.js', target: 'es2022', charset: 'utf8' });

// cópias para o site (site/): a cerimônia em /fifa/cerimonia, as regras do sorteio e as bandeiras
for (const d of ['site/public/cerimonia', 'site/public/bandeiras']) mkdirSync(d, { recursive: true });
copyFileSync('app.js', 'site/public/cerimonia/app.js'); copyFileSync('estilo.css', 'site/public/cerimonia/estilo.css');
const html = readFileSync('index.html', 'utf8').replace('<body>', '<body data-api="/fifa/api/sorteio">').replace('href="estilo.css"', 'href="/fifa/cerimonia/estilo.css"').replace('src="app.js"', 'src="/fifa/cerimonia/app.js"');
// fora de public/, porque a página exige a senha do admin
writeFileSync('site/src/lib/cerimonia-html.ts', '// Gerado por ../build.mjs a partir de index.html.\nexport const HTML = ' + JSON.stringify(html) + ';\n');
for (const t of TIMES) copyFileSync(`bandeiras/${t.arq}.png`, `site/public/bandeiras/${t.arq}.png`);
writeFileSync('site/src/lib/logica.js', '// Cópia gerada por ../build.mjs. Edite src/logica.js na pasta de cima.\n' + readFileSync('src/logica.js', 'utf8'));
