/* 关系专项检查：node test/relcheck.js [局数] [性别 m|f|both]
 * 关注三件事：
 *   1. 情愫 / 道侣的密度
 *   2. 「性别没问题、好感已经很高，却一直停在莫逆」的比例（卡住率）
 *   3. 宽容道侣占全部道侣的比例
 */
require('../data.js');
require('../world.js');
require('../events.js');
const E = require('../engine.js');
const D = globalThis.DATA;

const N = parseInt(process.argv[2] || '300', 10);
const G = process.argv[3] || 'both';
const genders = G === 'both' ? ['m', 'f'] : [G];

function stats(g) {
  let lover = 0, spouse = 0, anySpouse = 0, friend = 0, stuck = 0, tolSpouse = 0;
  const breakAt = {};
  for (let i = 0; i < N; i++) {
    const s = E.newGame({
      attrs: { CHR: 8, WIT: 6, CON: 5, BLD: 5 },
      talents: [],
      root: D.ROOTS[2],
      gender: g
    });
    let n = 0;
    while (s.alive && n++ < 400) E.step(s);

    let has = false;
    for (const id in s.rel) {
      const r = s.rel[id];
      const npc = D.NPCS[id];
      if (r.stage === 'lover') lover++;
      if (r.stage === 'spouse') { spouse++; has = true; if (npc.tol) tolSpouse++; }
      if (r.stage === 'friend') {
        friend++;
        // 性别条件满足、好感也不低，却还是莫逆
        const romOk = !(npc.gender === 'm' && s.gender === 'm');
        if (romOk && r.aff >= 55) {
          stuck++;
          const b = Math.floor(r.aff / 10) * 10;
          breakAt[b] = (breakAt[b] || 0) + 1;
        }
      }
    }
    if (has) anySpouse++;
  }
  return {
    lover: (lover / N).toFixed(2),
    spouse: (spouse / N).toFixed(2),
    anySpouse: ((anySpouse / N) * 100).toFixed(0) + '%',
    friend: (friend / N).toFixed(2),
    stuck: ((stuck / N)).toFixed(2),
    stuckRate: friend ? ((stuck / friend) * 100).toFixed(0) + '%' : '—',
    tolShare: spouse ? ((tolSpouse / spouse) * 100).toFixed(0) + '%' : '—',
    dur: Object.entries(breakAt).sort((a, b) => a[0] - b[0]).map(([k, v]) => k + ':' + v).join(' ')
  };
}

for (const g of genders) {
  const r = stats(g);
  console.log(`[${g}] 情愫 ${r.lover}  道侣 ${r.spouse}（有 ${r.anySpouse}）  莫逆 ${r.friend}`);
  console.log(`     卡住的莫逆 ${r.stuck}/局（占莫逆 ${r.stuckRate}）  好感分布 ${r.dur}`);
  console.log(`     宽容道侣占比 ${r.tolShare}`);
}
