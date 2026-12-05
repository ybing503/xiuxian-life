/* build/verify_assets.js —— 校验 assets 是否齐、体积是否合理
 * 用法：node build/verify_assets.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.dirname(__dirname);
const list = JSON.parse(fs.readFileSync(path.join(__dirname, 'art_prompts.json'), 'utf8'));

let ok = 0, miss = [], big = [], total = 0;
const seen = new Set();

for (const it of list) {
  const webp = path.join(ROOT, it.out.replace(/\.png$/, '.webp'));
  if (!fs.existsSync(webp)) { miss.push(it.out); continue; }
  const sz = fs.statSync(webp).size;
  total += sz;
  if (sz > 400 * 1024) big.push(`${it.out} ${(sz / 1024).toFixed(0)}KB`);
  ok++;
  seen.add(it.id);
}

const byKind = {};
for (const it of list) byKind[it.kind] = (byKind[it.kind] || 0) + 1;

console.log('按类别：', byKind);
console.log(`已就绪 ${ok}/${list.length}，合计 ${(total / 1048576).toFixed(1)}MB`);
if (miss.length) {
  console.log(`\n缺 ${miss.length} 张：`);
  miss.forEach((m) => console.log('  -', m));
}
if (big.length) {
  console.log(`\n偏大 ${big.length} 张：`);
  big.forEach((b) => console.log('  -', b));
}
process.exit(miss.length ? 1 : 0);
