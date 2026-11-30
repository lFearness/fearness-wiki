// Extrai, SEM redigitar, os textos e tabelas de dados dos arquivos legados.
// Uso: node tools/extract-data.mjs   (lê legacy/index.html e legacy/mobile.html)
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const read = f => fs.readFileSync(path.join(root, 'legacy', f), 'utf8');

// i aponta para ( [ ou {; devolve o índice do fechamento, respeitando strings.
function matchEnd(s, i) {
  let depth = 0, q = null;
  for (let k = i; k < s.length; k++) {
    const c = s[k];
    if (q) { if (c === '\\') { k++; continue; } if (c === q) q = null; continue; }
    if (c === "'" || c === '"' || c === '`') { q = c; continue; }
    if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) { depth--; if (depth === 0) return k; }
  }
  throw Error('sem fechamento em ' + i);
}

function grabConst(s, name) {
  const m = new RegExp('(?:^|\\n)\\s*const ' + name + '\\s*=\\s*').exec(s);
  if (!m) return undefined;
  const st = m.index + m[0].length;
  if ('[{'.includes(s[st])) return s.slice(st, matchEnd(s, st) + 1);
  return s.slice(st, s.indexOf(';\n', st));
}

function grabQuads(s) {
  const out = {};
  const re = /(?:^|\n)quads\('([^']+)',/g;
  let m;
  while ((m = re.exec(s))) {
    const st = m.index + m[0].length;
    out[m[1]] = s.slice(st, matchEnd(s, st) + 1);
  }
  return out;
}

// KV/KP/KR são expressões regulares de destaque; ficam como nomes simbólicos.
const ctx = vm.createContext({ KV: 'KV', KP: 'KP', KR: 'KR' });
const ev = code => vm.runInContext('(' + code + ')', ctx);

const NAMES = ['tabs', 'C', 'EP', 'ER', 'EV', 'EVR', 'EH', 'EHR', 'KW', 'BV', 'ST_CAPS', 'ST_ZOOM',
  'SEAL_VIDEOS', 'COMBINED_URLS', 'ST_MAP', 'TRANSITION_MAPS', 'imageSizes', 'mediaGroups',
  'mainBodies', 'exposedMedia', 'interactionMedia', 'SS', 'SN'];

function pack(file) {
  const s = read(file), o = {};
  for (const n of NAMES) {
    const code = grabConst(s, n);
    if (code !== undefined) { try { o[n] = ev(code); } catch (e) { o[n] = { __error: String(e) }; } }
  }
  o.quads = Object.fromEntries(Object.entries(grabQuads(s)).map(([k, v]) => [k, ev(v)]));
  o.consts = Object.fromEntries(['ST_END', 'ST_RES'].map(n => [n, grabConst(s, n)]));
  return o;
}

const D = pack('index.html'), M = pack('mobile.html');
const out = path.join(root, 'src', 'systems', 'data');
fs.mkdirSync(out, { recursive: true });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const report = {};
for (const k of new Set([...Object.keys(D), ...Object.keys(M)])) {
  report[k] = D[k] === undefined ? 'só mobile' : M[k] === undefined ? 'só desktop' : same(D[k], M[k]) ? 'igual' : 'DIFERENTE';
}
const qr = {};
for (const k of new Set([...Object.keys(D.quads), ...Object.keys(M.quads)])) {
  qr[k] = !D.quads[k] ? 'só mobile' : !M.quads[k] ? 'só desktop' : same(D.quads[k], M.quads[k]) ? 'igual' : 'DIFERENTE';
}
report.quads_detalhe = qr;
fs.writeFileSync(path.join(root, 'tools', 'extract-report.json'), JSON.stringify(report, null, 1));
fs.writeFileSync(path.join(out, '_desktop.raw.json'), JSON.stringify(D));
fs.writeFileSync(path.join(out, '_mobile.raw.json'), JSON.stringify(M));
console.log(JSON.stringify(report, null, 1));
