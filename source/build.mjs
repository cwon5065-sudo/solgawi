// source/ -> ../index.html: one file that holds the whole game.   npm install && npm run build
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const out = await build({ entryPoints: [path.join(here, 'main.js')], bundle: true, format: 'esm', minify: true, charset: 'utf8', target: 'es2022', legalComments: 'none', write: false });
const js = out.outputFiles[0].text.replaceAll('</script', '<\\/script');
const page = fs.readFileSync(path.join(here, 'index.html'), 'utf8').replace('<script type="module" src="main.js"></script>', () => `<script type="module">${js}</script>`);
fs.writeFileSync(path.join(here, '../index.html'), page);
console.log(`index.html ${(page.length / 1024).toFixed(0)} KB`);
