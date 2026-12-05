/* test/balance.js —— 无头模拟，用来验数值手感
 * 用法：node test/balance.js [局数] */
const path = require('path');
const D = require(path.join(__dirname, '..', 'data.js'));
require(path.join(__dirname, '..', 'world.js'));
const EV = require(path.join(__dirname, '..', 'events.js'));
const E = require(path.join(__dirname, '..', 'engine.js'));

const N = Number(process.argv[2] || 3000);

function randomBuild() {
  const keys = D.ATTRS.map((a) => a.key);
  const attrs = { CHR: 0, WIT: 0, CON: 0, BLD: 0 };
  let left = 20;
  while (left > 0) {
    const k = keys[Math.floor(Math.random() * keys.length)];
    if (attrs[k] >= 10) continue;
    attrs[k] += 1; left -= 1;
  }
  const drawn = E.drawTalents(10);
  const talents = drawn.sort(() => Math.random() - 0.5).slice(0, 3);
  return { attrs, talents, root: E.rollRoot(), gender: Math.random() < 0.5 ? 'm' : 'f' };
}

const realmCount = {};
const reasonCount = {};
let ageSum = 0, ageMax = 0, scoreSum = 0, scoreMax = 0;
let crash = 0;
const ageDist = {};
const expEnd = [];
const worldStat = { fac: 0, spouse: 0, lover: 0, friend: 0, enemy: 0, moved: 0, lonely: 0 };
let knownSum = 0;
const facCount = {};
const regionCount = {};
const npcMeet = {};

for (let i = 0; i < N; i++) {
  try {
    const b = randomBuild();
    const s = E.newGame(b);
    let guard = 0;
    while (s.alive && guard++ < 5000) E.step(s);
    if (guard >= 5000) throw new Error('疑似不死循环：' + JSON.stringify({ age: s.age }));
    const end = E.ending(s);
    realmCount[end.realmName] = (realmCount[end.realmName] || 0) + 1;
    const reason = s.death ? s.death.reason : 'none';
    reasonCount[reason] = (reasonCount[reason] || 0) + 1;
    ageSum += s.age; scoreSum += end.score;
    expEnd.push(s.exp);
    ageMax = Math.max(ageMax, s.age); scoreMax = Math.max(scoreMax, end.score);
    if (s.faction) { worldStat.fac++; facCount[s.faction] = (facCount[s.faction] || 0) + 1; }
    if (s.region !== 'zhong') worldStat.moved++;
    regionCount[s.region] = (regionCount[s.region] || 0) + 1;
    let hasF = false, hasE = false, hasWarm = false, hasLover = false, hasSpouse = false;
    for (const id in s.rel) {
      npcMeet[id] = (npcMeet[id] || 0) + 1;
      const st = s.rel[id].stage;
      if (st === 'spouse') { hasSpouse = true; hasWarm = true; worldStat.spouseCount = (worldStat.spouseCount || 0) + 1; }
      if (st === 'lover') { hasLover = true; hasWarm = true; }
      if (st === 'friend') { hasF = true; hasWarm = true; }
      if (st === 'enemy') { hasE = true; hasWarm = true; }
    }
    knownSum += Object.keys(s.rel).length;
    if (hasSpouse) worldStat.spouse++;
    if (hasLover) worldStat.lover++;
    if (hasF) worldStat.friend++;
    if (hasE) worldStat.enemy++;
    if (!hasWarm) worldStat.lonely++;
    const bucket = Math.floor(s.age / 20) * 20;
    ageDist[bucket] = (ageDist[bucket] || 0) + 1;
  } catch (err) {
    crash++;
    if (crash <= 3) console.error('[CRASH]', err.message);
  }
}

const pct = (v) => ((v / N) * 100).toFixed(1) + '%';
console.log('=== 局数', N, ' 崩溃', crash, '===');
console.log('\n[境界分布]');
Object.entries(realmCount).sort((a, b) => D.REALMS.findIndex((r) => r.name === b[0]) - D.REALMS.findIndex((r) => r.name === a[0]))
  .forEach(([k, v]) => console.log('  ' + k.padEnd(6), String(v).padStart(6), pct(v)));
console.log('\n[死因]');
Object.entries(reasonCount).sort((a, b) => b[1] - a[1]).forEach(([k, v]) => console.log('  ' + k.padEnd(6), String(v).padStart(6), pct(v)));
console.log('\n[寿命] 平均', (ageSum / N).toFixed(1), ' 最长', ageMax);
console.log('[岁数分布]');
Object.entries(ageDist).sort((a, b) => a[0] - b[0]).forEach(([k, v]) => {
  console.log('  ' + (k + '-' + (+k + 19)).padEnd(10), '#'.repeat(Math.round((v / N) * 60)), pct(v));
});
console.log('\n[评分] 平均', (scoreSum / N).toFixed(0), ' 最高', scoreMax);

console.log('\n[世界] 终局有宗门', pct(worldStat.fac), ' 死在异乡', pct(worldStat.moved));
console.log('  结为道侣', pct(worldStat.spouse), '（人均', ((worldStat.spouseCount || 0) / N).toFixed(2) + ' 位）', ' 有情愫', pct(worldStat.lover), ' 有莫逆', pct(worldStat.friend), ' 有仇敌', pct(worldStat.enemy));
console.log('  一局下来全无往来', pct(worldStat.lonely), ' 平均结识', (knownSum / N).toFixed(1), '人');
console.log('  宗门分布', Object.entries(facCount).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + pct(v)).join('  '));
console.log('  终局地域', Object.entries(regionCount).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + pct(v)).join('  '));
console.log('  结识人数 平均', (Object.values(npcMeet).reduce((a, b) => a + b, 0) / N).toFixed(2), ' 最多', Math.max(0, ...Object.values(npcMeet)));

expEnd.sort((a, b) => a - b);
const q = (p) => Math.round(expEnd[Math.floor(expEnd.length * p)] || 0);
console.log('\n[终局修为分位] p10', q(0.1), ' p25', q(0.25), ' p50', q(0.5), ' p75', q(0.75), ' p90', q(0.9), ' p99', q(0.99));
