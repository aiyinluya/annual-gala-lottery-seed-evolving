import fs from 'node:fs';
import path from 'node:path';

// 用法: node tools/model/normalize.mjs 01-plan 02-review 10-concept ...
const names = process.argv.slice(2);
if (!names.length) {
  console.error('用法: node tools/model/normalize.mjs <name> [name...]');
  process.exit(1);
}
const dir = 'tools/model/output';
for (const name of names) {
  const src = path.join(dir, `${name}.txt`);
  const raw = fs.readFileSync(src, 'utf8').trim()
    .replace(/^```[a-zA-Z]*\s*/, '').replace(/\s*```$/, '');
  const obj = JSON.parse(raw);
  fs.writeFileSync(path.join(dir, `${name}.json`), JSON.stringify(obj, null, 2) + '\n', 'utf8');
  console.log(name, 'ok', Object.keys(obj).join(','));
}