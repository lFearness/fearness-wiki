// Verificação do pacote estático antes da publicação. Não modifica a saída.
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { assetManifest, assetRevision } from './asset-revision.mjs';
const root = resolve(import.meta.dirname, '..');
const dist = resolve(root, 'dist');
const assets = resolve(root, 'public/assets');
const index = readFileSync(resolve(dist, 'index.html'), 'utf8');
const worker = readFileSync(resolve(dist, 'sw.js'), 'utf8');
const sourceWorker = readFileSync(resolve(root, 'public/sw.js'), 'utf8');
assert(!index.includes('/src/main.jsx'), 'index.html ainda aponta ao código-fonte React');
const scripts = [...index.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)].map(m=>m[1]);
assert(scripts.length > 0, 'Nenhum bundle JS encontrado');
for (const file of scripts) {
  assert(file.startsWith('./'), `Bundle deve usar caminho relativo: ${file}`);
  assert(existsSync(resolve(dist, file)) && statSync(resolve(dist, file)).isFile(), `Bundle ausente: ${file}`);
}
for (const m of index.matchAll(/<link\b[^>]*\bhref=["']([^"']+)["'][^>]*>/gi)) {
  const href=m[1];
  if (href.startsWith('./')) assert(existsSync(resolve(dist, href.split(/[?#]/)[0])), `Recurso HTML ausente: ${href}`);
  else assert(!href.startsWith('/'), `Recurso absoluto incompatível com subpasta: ${href}`);
}
const expected = {...assetManifest(assets),...assetManifest(resolve(root,'public/modular-v15'),'modular-v15')};
const actual = {...assetManifest(resolve(dist, 'assets')),...assetManifest(resolve(dist,'modular-v15'),'modular-v15')};
assert(Object.keys(expected).length > 0, 'Nenhuma mídia de origem');
assert.deepEqual(actual, expected, 'Mídias no dist ausentes, adicionais ou alteradas');
assert(!worker.includes('__FEARNESS_ASSET_REVISION__') && !worker.includes('/*__ASSET_MANIFEST__*/{}'), 'Cache não foi versionado');
const revision = assetRevision(resolve(root,'public'), sourceWorker);
assert(worker.includes(`const REVISION='${revision}'`), 'Revisão do Service Worker não corresponde à origem');
const match=worker.match(/const MANIFEST=(\{[^\n]*\});/);
assert(match, 'Manifesto de mídias ausente');
assert.deepEqual(JSON.parse(match[1]), expected, 'Manifesto do cache não corresponde aos arquivos publicados');
assert(existsSync(resolve(dist,'mobile.html')), 'Redirecionamento mobile legado ausente');
assert(!existsSync(resolve(dist,'src')) && !existsSync(resolve(dist,'node_modules')), 'Código-fonte ou dependências presentes no pacote estático');
console.log(`Produção validada: ${Object.keys(actual).length} mídias, ${scripts.length} bundle(s) JS, cache ${revision}.`);
