import fs from 'node:fs';
for (const name of ['01-plan', '02-review']) {
  const raw = fs.readFileSync(`tools/model/output/${name}.txt`, 'utf8').trim()
    .replace(/^```[a-zA-Z]*\s*/, '').replace(/\s*```$/, '');
  const obj = JSON.parse(raw);
  fs.writeFileSync(`tools/model/output/${name}.json`, JSON.stringify(obj, null, 2) + '\n', 'utf8');
  console.log(name, 'ok', Object.keys(obj).join(','));
}
