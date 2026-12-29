import fs from 'node:fs';

const html = fs.readFileSync('index.html', 'utf8');
const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
const store = fs.readFileSync('assets/store.js', 'utf8');
const storeApi = new Set([...store.matchAll(/^\s{4}(\w+):\s*\1,?$/gm)].map((m) => m[1]));
const app = fs.readFileSync('assets/app.js', 'utf8');
const admin = fs.readFileSync('assets/admin.js', 'utf8');

function checkIds(name, src) {
  const used = new Set();
  for (const m of src.matchAll(/getElementById\(\s*['"]([^'"]+)['"]\s*\)/g)) used.add(m[1]);
  for (const m of src.matchAll(/\$\(\s*['"]([^'"]+)['"]\s*\)/g)) used.add(m[1]);
  // byId('x') style helpers
  for (const m of src.matchAll(/byId\(\s*['"]([^'"]+)['"]\s*\)/g)) used.add(m[1]);
  const missing = [...used].filter((id) => !ids.has(id));
  console.log(name, 'ids referenced:', used.size, 'missing:', missing.length ? missing.join(', ') : 'none');
}

function checkStore(name, src) {
  const used = new Set();
  for (const m of src.matchAll(/Store\.(\w+)/g)) used.add(m[1]);
  const missing = [...used].filter((k) => !storeApi.has(k) && !['getState', 'subscribe'].includes(k));
  console.log(name, 'Store API used:', [...used].join(','), '\n  missing in store exports:', missing.length ? missing.join(', ') : 'none');
}

checkIds('app.js', app);
checkIds('admin.js', admin);
checkStore('app.js', app);
checkStore('admin.js', admin);
console.log('store exports:', [...storeApi].join(','));