import fs from 'node:fs';

const staticHtml = fs.readFileSync('tools/model/output/20-index.txt', 'utf8');
const staticClasses = new Set();
for (const m of staticHtml.matchAll(/class="([^"]+)"/g)) {
  m[1].split(/\s+/).forEach((c) => c && staticClasses.add(c));
}
for (const m of staticHtml.matchAll(/class='([^']+)'/g)) {
  m[1].split(/\s+/).forEach((c) => c && staticClasses.add(c));
}

function dynamic(file) {
  const src = fs.readFileSync(file, 'utf8');
  const found = new Map();
  const add = (name, how) => {
    if (!name || staticClasses.has(name) || !/^[a-zA-Z][\w-]*$/.test(name)) return;
    if (!found.has(name)) found.set(name, how);
  };
  // classList.add('a', 'b')
  for (const m of src.matchAll(/classList\.add\(([^)]*)\)/g)) {
    for (const s of m[1].matchAll(/['"]([^'"]+)['"]/g)) {
      s[1].split(/\s+/).forEach((c) => add(c, 'classList.add'));
    }
  }
  // classList.toggle/remove with single literal
  // className = '...' / .className += ' x'
  for (const m of src.matchAll(/\.className\s*=\s*['"]([^'"]+)['"]/g)) {
    m[1].split(/\s+/).forEach((c) => add(c, 'className'));
  }
  for (const m of src.matchAll(/\.className\s*(\+)?=\s*['"]([^'"]+)['"]/g)) {
    m[2].split(/\s+/).forEach((c) => add(c, 'className'));
  }
  // class="..." in template strings
  for (const m of src.matchAll(/class=\\?["']([^"'`<>]+)\\?["']/g)) {
    m[1].split(/\s+/).forEach((c) => add(c, 'markup'));
  }
  for (const m of src.matchAll(/class=\\?["']([^"'`<>]+?)\\?["']/g)) {
    m[1].split(/\s+/).forEach((c) => add(c, 'markup'));
  }
  // setAttribute('class', '...')
  for (const m of src.matchAll(/setAttribute\(\s*['"]class['"]\s*,\s*([^)]*)\)/g)) {
    for (const s of m[1].matchAll(/['"]([^'"]+)['"]/g)) s[1].split(/\s+/).forEach((c) => add(c, 'setAttribute'));
  }
  // querySelector('.x') / closest('.x') / matches('.x')
  for (const m of src.matchAll(/(?:querySelector(?:All)?|closest|matches)\(\s*['"]([^'"]+)['"]/g)) {
    for (const s of m[1].matchAll(/\.([a-zA-Z][\w-]*)/g)) add(s[1], 'selector');
  }
  return found;
}

const a = dynamic('assets/app.js');
const b = dynamic('assets/admin.js');
const fmt = (m) => [...m.entries()].map(([k, v]) => `${k}(${v})`).join(' ');
console.log('### app.js dynamic classes (' + a.size + '):');
console.log(fmt(a));
console.log('\n### admin.js dynamic classes (' + b.size + '):');
console.log(fmt(b));
console.log('\n### static classes (' + staticClasses.size + '):');
console.log([...staticClasses].sort().join(' '));
