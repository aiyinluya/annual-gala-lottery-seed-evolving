import fs from 'node:fs';
import path from 'node:path';

// 用法: node tools/model/assemble.mjs
const P = 'tools/model/prompts';
const O = 'tools/model/output';
const read = (p) => fs.readFileSync(p, 'utf8');

// 30-store.md = _h30 + CONTRACT + _m30 + 旧 store.js + _f30
const oldStore = read(path.join(process.env.V1_BACKUP || path.join(P, '_v1-store.js')));
fs.writeFileSync(
  path.join(P, '30-store.md'),
  [read(`${P}/_h30.md`), read(`${P}/CONTRACT.md`), read(`${P}/_m30.md`), oldStore, read(`${P}/_f30.md`)].join('\n\n'),
  'utf8'
);
// 31-app.md = _h31 + index + _f31
const indexHtml = read(`${O}/20-index.txt`);
fs.writeFileSync(path.join(P, '31-app.md'), [read(`${P}/_h31.md`), indexHtml, read(`${P}/_f31.md`)].join('\n\n'), 'utf8');
// 32-admin.md = _h32 + index + _f32
fs.writeFileSync(path.join(P, '32-admin.md'), [read(`${P}/_h32.md`), indexHtml, read(`${P}/_f32.md`)].join('\n\n'), 'utf8');
for (const f of ['30-store.md', '31-app.md', '32-admin.md']) {
  console.log(f, fs.statSync(path.join(P, f)).size);
}