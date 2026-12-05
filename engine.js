/* engine.js —— 规则引擎
 * 纯逻辑，不碰 DOM。浏览器与 Node 都能跑（test/balance.js 会用到）。 */
(function (g) {
  'use strict';

  const D = g.DATA;
  const EV = g.EVENTS;

  // 每个境界至少到这个岁数才可能成，免得十一二岁的练气修士满地跑
  const REALM_MIN_AGE = [0, 14, 19, 26, 34, 50, 75, 115, 165, 225, 400];

  const LABELS = { CHR: '仙姿', WIT: '悟性', CON: '体魄', BLD: '家世', SPR: '道心', LIF: '生命', EXP: '修为', REP: '声望', RES: '资源' };
  const POOL_MUL = { d: 1, c: 0.55, h: 0.5, r: 0.42 };
  const LIF_MAX = 10;

  // 按主角性别替换称谓：文本里写 {b1} 这类占位
  const GFIX = {
    m: { b1: '师兄', b2: '师弟', b3: '兄弟', b4: '少年', b5: '公子', b6: '他' },
    f: { b1: '师姐', b2: '师妹', b3: '姐妹', b4: '少女', b5: '姑娘', b6: '她' }
  };
  function fixG(s, text) {
    const m = GFIX[s.gender] || GFIX.f;
    return text.replace(/\{b1\}/g, m.b1).replace(/\{b2\}/g, m.b2).replace(/\{b3\}/g, m.b3)
      .replace(/\{b4\}/g, m.b4).replace(/\{b5\}/g, m.b5).replace(/\{b6\}/g, m.b6);
  }

  const rnd = () => Math.random();
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const pickWeighted = (list, wf) => {
    let total = 0;
    for (const it of list) total += Math.max(0, wf(it));
    if (total <= 0) return list[Math.floor(rnd() * list.length)] || null;
    let x = rnd() * total;
    for (const it of list) {
      x -= Math.max(0, wf(it));
      if (x <= 0) return it;
    }
    return list[list.length - 1];
  };

  /* ---------------- 开局 ---------------- */
  function rollRoot() {
    return pickWeighted(D.ROOTS, (r) => r.w);
  }

  function drawTalents(n) {
    const gradeW = [56, 28, 12, 4];
    const pool = D.TALENTS.slice();
    const out = [];
    while (out.length < n && pool.length) {
      const t = pickWeighted(pool, (x) => gradeW[x.grade] || 1);
      out.push(t);
      pool.splice(pool.indexOf(t), 1);
    }
    return out;
  }

  function newGame(opt) {
    const attrs = { CHR: 0, WIT: 0, CON: 0, BLD: 0 };
    for (const a of D.ATTRS) attrs[a.key] = Math.max(0, opt.attrs[a.key] | 0);

    let spr = 50;
    let lif = 10;
    let expMul = 1;
    let brk = 0;

    for (const t of opt.talents || []) {
      const e = t.eff || {};
      for (const k in e) {
        if (k === 'SPR') spr += e[k];
        else if (k === 'LIF') lif += e[k];
        else if (k in attrs) attrs[k] += e[k];
      }
      expMul *= t.expMul || 1;
      brk += t.brk || 0;
    }
    for (const k in attrs) attrs[k] = Math.max(0, attrs[k]);

    return {
      root: opt.root,
      talents: (opt.talents || []).slice(),
      attrs,
      spr: clamp(spr, 0, 100),
      lif: clamp(lif, 1, LIF_MAX),
      lifMax: LIF_MAX,
      exp: 0,
      realm: 0,
      awake: false,          // 引气入体之前，练不了
      visited: {},           // 到过哪些洲
      justMoved: false,
      expMul,
      brk,
      lifePenalty: 0,
      ageMul: 0.85 + rnd() * 0.4,
      age: 0,
      gender: opt.gender || 'f',
      region: opt.region || pickRegion(),
      homeRegion: null,
      faction: null,
      rank: 0,
      rep: 0,
      res: 0,
      wrel: {},
      rel: {},
      flags: [],
      seen: [],
      recent: [],
      chronicle: [],
      log: [],
      alive: true,
      death: null
    };
  }

  // 寿元 = 底子 + 修为换来的年数（开方：越往上越换不动），所以修为停滞就会被岁月追上
  const REGION_WEIGHTS = { zhong: 34, dong: 18, nan: 16, xi: 16, bei: 16 };
  function pickRegion() {
    let total = 0;
    for (const k in REGION_WEIGHTS) total += REGION_WEIGHTS[k];
    let r = rnd() * total;
    for (const k in REGION_WEIGHTS) {
      r -= REGION_WEIGHTS[k];
      if (r <= 0) return k;
    }
    return 'zhong';
  }

  function lifespan(s) {
    const base = 50 + s.attrs.CON * 2 + 2.2 * Math.sqrt(s.exp) + s.realm * 4;
    return Math.max(30, Math.round(base * (s.ageMul || 1) - (s.lifePenalty || 0)));
  }

  function breakChance(s) {
    const rootBonus = (s.root.mul - 1) * 0.3;
    return clamp(0.2 + s.attrs.WIT * 0.035 + s.spr * 0.002 + rootBonus + s.brk, 0.05, 0.95);
  }

  function expPerYear(s) {
    return Math.max(1, Math.round((1 + s.attrs.WIT * 0.45 + s.attrs.CON * 0.1) * s.root.mul * s.expMul));
  }

  /* ---------------- 阵营：跟谁亲、跟谁疏 ---------------- */
  function alignMul(s, id) {
    const n = D.NPCS[id];
    if (!n) return 1;
    const their = D.alignOf ? D.alignOf(n.faction) : 'neutral';
    const mine = s.faction ? (D.alignOf ? D.alignOf(s.faction) : 'neutral') : 'none';
    if (mine === 'none') return their === 'neutral' ? 1.0 : 0.9;      // 散修两头都不亲，但也不结死怨
    if (mine === 'neutral') return their === 'neutral' ? 1.15 : 0.95;
    if (mine === their) return 1.2;                                    // 同道中人
    if ((mine === 'good' && their === 'evil') || (mine === 'evil' && their === 'good')) return 0.4;
    return 0.85;
  }

  /* ---------------- 事件抽取 ---------------- */
  // 关系门槛：e.stage 关系等级白名单，e.aff 好感区间，e.first 要求尚未相遇
  function relOk(s, id, e) {
    const r = s.rel[id];
    if (e.first) return !r;
    if (!r) return false;
    if (e.stage && e.stage.indexOf(r.stage) < 0) return false;
    if (e.aff && (r.aff < e.aff[0] || r.aff > e.aff[1])) return false;
    return true;
  }

  function candidates(s, e) {
    const out = [];
    for (const id in s.rel) {
      const n = D.NPCS[id];
      if (!n) continue;
      if (e.npcg && n.gender !== e.npcg) continue;
      // 情感类：男主不与男npc相恋；女主可与其他女子相恋
      if (e.rom && s.gender === 'm' && n.gender === 'm') continue;
      if (e.npcf && n.faction !== e.npcf) continue;
      if (relOk(s, id, e)) out.push(id);
    }
    return out;
  }

  function eligible(s, e) {
    if (e.a && (s.age < e.a[0] || s.age > e.a[1])) return false;
    if (e.r && (s.realm < e.r[0] || s.realm > e.r[1])) return false;
    if (e.g && e.g !== s.gender) return false;
    if (e.rg && e.rg.indexOf(s.region) < 0) return false;
    if (e.fc === 'any') { if (!s.faction) return false; }
    else if (e.fc && s.faction !== e.fc) return false;
    if (e.nofac && s.faction) return false;
    if (e.at) {
      for (const k in e.at) {
        const v = s.attrs[k];
        if (v == null) return false;
        if (v < e.at[k][0] || v > e.at[k][1]) return false;
      }
    }
    if (e.npc === '*') {
      if (!candidates(s, e).length) return false;
    } else if (e.npc) {
      const n = D.NPCS[e.npc];
      if (!n) return false;
      if (!relOk(s, e.npc, e)) return false;
      if (!s.rel[e.npc] && n.region !== s.region) return false;
    }
    // 未引气入体：练不了功，也进不了境界池
    if (e.awaken) { if (s.awake) return false; }
    else if (!s.awake) {
      if (e.pool === 'r') return false;
      if (e.eff && (e.eff.EXP || e.eff.REP || e.eff.RES)) return false;
      if (e.fc || e.rep || e.rk != null) return false;
      if (e.npc && e.stage && e.stage.some((st) => st !== 'know')) return false;
    }
    // 已经有道侣的人，不再结第二次
    if (e.single && Object.keys(s.rel).some((k) => s.rel[k].stage === 'spouse')) return false;
    // 出门在外，门里的事轮不到你
    if (s.faction && e.fc && !e.travel) {
      const f = D.FACTIONS[s.faction];
      if (f && f.region !== s.region) return false;
    }
    if (s.recent.indexOf(e.id) >= 0) return false;
    if (e.nf && e.nf.some((f) => s.flags.indexOf(f) >= 0)) return false;
    if (e.f && !e.f.every((f) => s.flags.indexOf(f) >= 0)) return false;
    if (e.rep && ((s.rep || 0) < e.rep[0] || (s.rep || 0) > e.rep[1])) return false;
    if (e.rk != null && s.rank >= e.rk) return false;
    if (e.p != null && rnd() > e.p) return false;
    return true;
  }

  function drawEvent(s) {
    // 孤家寡人救偏：一个人独行太久，就更容易撞上别人
    const lonely = !Object.keys(s.rel).some((k) => ['friend', 'lover', 'spouse'].indexOf(s.rel[k].stage) >= 0);
    const pool = EV.filter((e) => eligible(s, e) && e.pool !== 'h');
    const ct = pool.map((e) => {
      let w = (e.w || 10) * (POOL_MUL[e.pool] || 1);
      if (lonely) {
        if (e.first) w *= 3.6;
        else if (e.npc) w *= 1.7;
      }
      if (e.awaken) w *= 0.5;
      if (s.justMoved) {
        if (e.rg && e.rg.indexOf(s.region) >= 0) w *= 2.4;
      }
      return { e, w };
    });
    const chosen = pickWeighted(ct, (x) => x.w);
    // 道心越弱，越容易被心魔缠住
    if (s.spr < 35) {
      const hm = EV.filter((e) => e.pool === 'h' && eligible(s, e));
      const pull = (35 - s.spr) / 35; // 0 ~ 1
      if (hm.length && rnd() < pull * 0.55) {
        const pick = hm[Math.floor(rnd() * hm.length)];
        return pick;
      }
    }
    return chosen ? chosen.e : null;
  }

  const FILLERS = [
    '这一年没什么大事。你照旧打坐、吃饭、看云。',
    '一年过去。修行不快不慢，人也没瘦没胖。',
    '山里的雪下了又化。你数着自己的呼吸过了四季。',
    '这一年你把同一段功法念了三千遍，念到麻木。',
    '无事。你在窗下坐了一年，什么也没想。',
    '这一年你睡得很多，梦里比醒着热闹。'
  ];

  // 还没引气入体的时候，日子是另一副样子
  const MORTAL_FILLERS = [
    '这一年你在田里帮工，日出下地，日落回家，手上磨出了新的茧。',
    '你替镇上的人跑腿送信，走坏了三双鞋，攒下几十个铜板。',
    '你跟着货郎走了一年。他教你认秤，也教你别跟人讲价讲太狠。',
    '这一年你什么也没做成。春天种下的东西，秋天被雨泡烂了。',
    '你在庙里帮着扫地，管一日两顿饭。夜里听和尚念经，听不太懂。',
    '你长高了半头，肩膀也宽了。爹说你这副身板，能扛两石米了。'
  ];

  function chipsOf(eff) {
    const out = [];
    for (const k in eff) {
      if (!eff[k]) continue;
      out.push({ label: LABELS[k] || k, value: eff[k] });
    }
    return out;
  }

  function applyEff(s, eff) {
    for (const k in eff) {
      const v = eff[k];
      if (!v) continue;
      if (k === 'SPR') {
        // 道心快到顶时，再多的际遇也填不进多少了
        const d = v > 0 && s.spr > 85 ? Math.round(v * 0.35) : v;
        s.spr = clamp(s.spr + d, 0, 100);
      }
      else if (k === 'LIF') s.lif = clamp(s.lif + v, 0, s.lifMax);
      else if (k === 'EXP') s.exp = Math.max(0, s.exp + v);
      else if (k === 'REP') s.rep = clamp((s.rep || 0) + v, 0, 200);
      else if (k === 'RES') s.res = clamp((s.res || 0) + v, 0, 9999);
      else if (k in s.attrs) s.attrs[k] = clamp(s.attrs[k] + v, 0, 20);
    }
  }

  function pushLog(s, item) {
    item.age = s.age;
    s.log.push(item);
    return item;
  }

  /* ---------------- 行动：迁居 / 拜入 / 离宗 / 好感 / 关系 ---------------- */
  function npcName(id) {
    return (D.NPCS[id] && D.NPCS[id].name) || '某人';
  }

  function applyAct(s, e, npcId) {
    const chips = [];
    for (const a of e.act || []) {
      if (a.t === 'goto') {
        // 出外游历不改门籍：宗门还在，只是人不在山里
        const first = !s.visited[a.region];
        s.region = a.region;
        s.justMoved = true;
        chips.push({ label: first ? '初至' : '重返', value: D.REGIONS[a.region].name, text: true });
        if (s.faction) chips.push({ label: '门籍', value: `仍在${D.FACTIONS[s.faction].name}`, text: true });
      } else if (a.t === 'join') {
        s.faction = a.faction;
        s.rank = 0;
        s.homeRegion = s.region;
        chips.push({ label: '拜入', value: D.FACTIONS[a.faction].name, text: true });
        if (!s.awake) {
          s.awake = true;
          chips.push({ label: '引气', value: '入门', text: true });
        }
      } else if (a.t === 'leave') {
        if (s.faction) {
          chips.push({ label: '脱离', value: D.FACTIONS[s.faction].name, text: true });
          s.faction = null;
          s.rank = 0;
        }
      } else if (a.t === 'rank') {
        s.rank = clamp(s.rank + a.v, 0, 4);
        const f = D.FACTIONS[s.faction];
        chips.push({ label: '身份', value: f ? f.ranks[s.rank] : '—', text: true });
      } else {
        const id = a.npc === '@' ? npcId : a.npc;
        if (!id) continue;
        if (!s.rel[id]) s.rel[id] = { aff: 0, stage: 'none' };
        const r = s.rel[id];
        if (a.t === 'aff') {
          const mul = alignMul(s, id);
          const dv = a.v > 0 ? a.v * mul : a.v * (2 - mul);
          r.aff = clamp(r.aff + Math.round(dv * 10) / 10, -100, 100);
          if (r.stage === 'none' && r.aff > 0) r.stage = 'know';
          chips.push({ label: npcName(id), value: `好感 ${a.v > 0 ? '+' : ''}${a.v}`, text: true });
        } else if (a.t === 'stage') {
          if (a.stage === 'spouse') {
            // 已经有了道侣，再结一位，旧的要吃味
            for (const k2 in s.rel) {
              if (k2 === id) continue;
              if (D.NPCS[k2] && D.NPCS[k2].tol) continue;   // 不在意的人，不闹
              const o = s.rel[k2];
              if (o.stage !== 'spouse') continue;
              o.aff = clamp(o.aff - (18 + rnd() * 14), -100, 100);
              if (o.aff < 45) o.stage = 'lover';
              chips.push({ label: npcName(k2), value: o.stage === 'lover' ? '心生间隙' : '不快', text: true });
            }
            if (Object.keys(s.rel).some((k2) => k2 !== id && s.rel[k2].stage === 'spouse')) {
              s.spr = clamp(s.spr - 3, 0, 100);
              chips.push({ label: '道心', value: -3 });
            }
          }
          r.stage = a.stage;
          chips.push({ label: npcName(id), value: D.REL_STAGE[a.stage], text: true });
        }
      }
    }
    return chips;
  }


  /* ---------------- 江湖也在自己转：NPC 之间互相结识、结仇、成亲 ---------------- */
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const RUMOR = {
    know: (a, b) => pick([
      `听说${a}与${b}在一场法会上照过面，算是认识了。`,
      `听说${a}与${b}同席喝过一回酒，散场时互相留了名字。`,
      `听说${a}替${b}垫过一笔灵石，两人就此有了来往。`,
      `听说${a}在渡口撞见${b}，两人为了同一条船争了半天，最后同船走的。`
    ]),
    friend: (a, b) => pick([
      `听说${a}与${b}成了至交。两人同进同出，谁也不服谁，可谁也离不开谁。`,
      `听说${a}赌输了一场，欠${b}一条命。${b}说不用还，${a}记了很多年。`,
      `听说${a}与${b}结伴闯了一处秘境，出来时两个人都少了一半行李，多了一条命。`
    ]),
    enemy: (a, b) => pick([
      `听说${a}与${b}结了死仇，见面就要动手，中间人劝都劝不开。`,
      `听说${a}在高台上输给${b}一招，回去之后把那招练了十年，练成了也没再找${b}。`,
      `听说${b}夺了${a}的东西，${a}追了三个洲，追到也没要回来。`
    ]),
    lover: (a, b) => pick([
      `听说${a}与${b}走得很近。坊间说法很多，没人敢当真。`,
      `听说${a}每逢十五都去${b}那边，一次没落下。`,
      `听说${b}替${a}挡过一击，之后两人的关系就说不清了。`
    ]),
    spouse: (a, b) => pick([
      `听说${a}与${b}结成了道侣，办了三日流水席，五洲都有人去。`,
      `听说${a}与${b}在雪山上拜了天地，贺客只来了三桌，酒是好酒。`
    ]),
    betray: (a, b) => pick([
      `听说${a}与${b}翻了脸。当年同生共死的情分，说断就断了。`,
      `听说${b}在背后捅了${a}一刀，为的是一卷功法。${a}没死，仇结下了。`
    ]),
    makeup: (a, b) => pick([
      `听说${a}与${b}和解了。两人坐在路边喝了一壶酒，谁也没提当年的事。`,
      `听说${b}登门给${a}赔了罪，${a}什么也没说，把门让开了。`
    ])
  };

  /* 只是江湖上的一件小事，不动关系 */
  const FLAVOR = [
    (a, b) => `听说${a}与${b}在拍卖会上抢同一件东西，价钱抬到没人敢接。`,
    (a, b) => `听说${a}去了${b}的地界，被人挡在山门外，站了半宿就走了。`,
    (a, b) => `听说${a}替${b}说过一句话，那话传出去，损了${a}自己不少名声。`,
    (a, b) => `听说${a}与${b}在一处荒山里撞见同一头妖兽，最后谁也没动手，各自退了。`,
    (a, b) => `听说${b}病了一场，${a}送过药，没留名字。`,
    (a, b) => `听说${a}在酒桌上提起${b}，语气不太客气，被人传了出去。`,
    (a, b) => `听说${a}与${b}的名字被写进同一份通缉令，两人都不认。`,
    (a, b) => `听说${a}收了${b}一个晚辈做徒弟，这辈分算起来有点乱。`,
    (a, b) => `听说${a}与${b}同一天在同一座城里渡劫，天雷劈错了地方。`,
    (a, b) => `听说${a}托人给${b}送过一封信，信里只有一个字。`
  ];

  function simWorld(s) {
    if (rnd() > 0.72) return null;
    const ids = Object.keys(D.NPCS || {});
    if (ids.length < 2) return null;
    const keys = Object.keys(s.wrel);
    let a, b;
    if (keys.length && rnd() < 0.62) {
      // 多数时候推进已有的两两关系，江湖才有下文
      const w0 = s.wrel[keys[Math.floor(rnd() * keys.length)]];
      a = w0.a; b = w0.b;
    } else {
      a = ids[Math.floor(rnd() * ids.length)];
      b = ids[Math.floor(rnd() * ids.length)];
    }
    if (a === b) return null;
    if (D.isKin && D.isKin(a, b)) return null;           // 亲族之间不恋不婚
    const A = D.NPCS[a], B = D.NPCS[b];
    // 能遇见的前提：同洲，或者有一方是走动的（散修、商队、海盗、行脚僧）
    if (A.region !== B.region && !A.roam && !B.roam) return null;

    const key = a < b ? a + '|' + b : b + '|' + a;
    let w = s.wrel[key];
    if (!w) w = s.wrel[key] = { a, b, aff: 0, stage: 'none' };
    const prev = w.stage;

    const aa = D.alignOf ? D.alignOf(A.faction) : 'neutral';
    const ab = D.alignOf ? D.alignOf(B.faction) : 'neutral';
    const clash = (aa === 'good' && ab === 'evil') || (aa === 'evil' && ab === 'good');
    const same = aa === ab;

    if (w.stage === 'none' || w.stage === 'know') {
      // 正邪之间天生不对付，同阵营的更容易交好
      let d;
      if (clash) d = -10 - rnd() * 14;
      else if (same) d = 5 + rnd() * 10;
      else d = rnd() * 9 - 2;
      w.aff += d;
      if (w.stage === 'none' && w.aff > 4) w.stage = 'know';
      if (w.aff > 45) w.stage = 'friend';
      else if (w.aff < -45) w.stage = 'enemy';
    } else if (w.stage === 'friend') {
      w.aff += 3 + rnd() * 6;
      if (w.aff > 70 && rnd() < 0.08) w.stage = 'lover';
      else if (rnd() < 0.015) w.stage = 'enemy';
    } else if (w.stage === 'lover') {
      if (rnd() < 0.09) w.stage = 'spouse';
    } else if (w.stage === 'enemy') {
      if (rnd() < 0.06) { w.stage = 'know'; w.aff = -10; }
    }

    if (w.stage === prev) {
      // 关系没变，江湖上也可能有件小事
      if (rnd() > 0.3) return null;
      const ft = fixG(s, pick(FLAVOR)(A.name, B.name));
      s.chronicle.push({ age: s.age, text: ft, stage: 'flavor' });
      if (s.chronicle.length > 240) s.chronicle.shift();
      return null;
    }
    const known = s.rel[a] || s.rel[b];
    let rk = w.stage;
    if (w.stage === 'know' && prev === 'enemy') rk = 'makeup';
    if (w.stage === 'enemy' && prev === 'friend') rk = 'betray';
    let text = fixG(s, RUMOR[rk](A.name, B.name));

    // 不管认不认识，江湖上先记一笔
    // 「照过面」这种事太琐碎，只偶尔记一笔
    if (w.stage !== 'know' || rnd() < 0.35) {
      s.chronicle.push({ age: s.age, text, stage: w.stage });
      if (s.chronicle.length > 240) s.chronicle.shift();
    }
    if (w.stage === 'know' && prev === 'none') return null;   // 只是照过面，不值得进你的日记

    // 你道侣的仇人，也会记恨你
    const spouseOf = (x, y) => s.rel[x] && s.rel[x].stage === 'spouse' ? y : null;
    let foe = spouseOf(a, b) || spouseOf(b, a);
    if (foe && w.stage === 'enemy' && !s.rel[foe]) {
      s.rel[foe] = { aff: -40, stage: 'enemy' };
      const nm = (s.rel[foe === b ? a : b] || {});
      text = (text ? text + ' ' : '') + `${D.NPCS[foe].name}连带着把你记恨上了——在你道侣的仇人眼里，你也是仇人。`;
    }
    if (!text) return null;
    // 江湖传闻是江湖的事，不占你这一年；只有直接冲着你来的，才写进你的日记
    if (foe) return pushLog(s, { kind: 'rumor', text, chips: [] });
    return null;
  }

  /* ---------------- 关系自然演化：没人特意来找你，日子也在往前走 ---------------- */
  function driftRel(s, out) {
    const ids = Object.keys(s.rel);
    if (!ids.length) return;
    // 认识的人越多，一年里能顾上的也越多（否则关系网一大就全凉了）
    const n = Math.max(1, Math.min(ids.length, Math.round(ids.length * 0.09) + (rnd() < 0.5 ? 0 : 1)));
    for (let k = 0; k < n; k++) {
      const id = ids[Math.floor(rnd() * ids.length)];
      const r = s.rel[id];
      if (!r) continue;
      const nm = npcName(id);
      const am = alignMul(s, id);
      if (r.stage === 'friend') {
        r.aff = clamp(r.aff + (0.5 + rnd() * 1.5) * am, -100, 100);
        // 日久生情：男主不与男性 NPC 相恋
        const nf = D.NPCS[id];
        const romOk = !(nf && nf.gender === 'm' && s.gender === 'm');
        if (romOk && r.aff >= 52 && rnd() < 0.18) {
          r.stage = 'lover';
          out.push(pushLog(s, {
            kind: 'event',
            text: `你和${nm}之间那层纸，某天不知怎么就薄了。谁也没说破，只是之后见面，都不太敢看对方。`,
            chips: [{ label: nm, value: D.REL_STAGE.lover, text: true }]
          }));
          continue;
        }
      } else if (r.stage === 'lover') {
        r.aff = clamp(r.aff + (0.8 + rnd() * 1.8) * am, -100, 100);
        if (r.aff >= 80 && rnd() < 0.12) {
          const others = Object.keys(s.rel).filter((k) => k !== id && s.rel[k].stage === 'spouse');
          r.stage = 'spouse';
          for (const k2 of others) {
            if (D.NPCS[k2] && D.NPCS[k2].tol) continue;
            const o = s.rel[k2];
            o.aff = clamp(o.aff - (14 + rnd() * 12), -100, 100);
            if (o.aff < 45) o.stage = 'lover';
          }
          out.push(pushLog(s, {
            kind: 'event',
            text: `你把${nm}带回了洞府，摆了两桌酒，算是把这件事定了。` + (others.length ? `${npcName(others[0])}那天没来。` : ''),
            chips: [{ label: nm, value: D.REL_STAGE.spouse, text: true }]
          }));
          continue;
        }
      } else if (r.stage === 'enemy') {
        r.aff = clamp(r.aff - 0.5 - rnd() * 1.6, -100, 100);
      } else if (r.stage === 'know') {
        r.aff = clamp(r.aff + (0.25 + rnd() * 1.0) * am, -100, 100);
        if (r.aff >= 32 && rnd() < 0.12) {
          r.stage = 'friend';
          out.push(pushLog(s, {
            kind: 'event',
            text: `你和${nm}来往久了，不知不觉就成了能托付性命的朋友。`,
            chips: [{ label: nm, value: D.REL_STAGE.friend, text: true }]
          }));
        }
      }
    }
  }

  /* ---------------- 几位道侣之间的那点事 ---------------- */
  function jealousy(s, out) {
    const all = Object.keys(s.rel).filter((k) => s.rel[k].stage === 'spouse');
    if (all.length < 2) return;
    // 有的人根本不在意你是不是还有别人
    const spouses = all.filter((k) => !(D.NPCS[k] && D.NPCS[k].tol));
    if (!spouses.length) return;
    if (rnd() > 0.06 + 0.03 * (all.length - 2)) return;
    const victim = spouses[Math.floor(rnd() * spouses.length)];
    const other = spouses.find((k) => k !== victim);
    const r = s.rel[victim];
    r.aff = clamp(r.aff - (8 + rnd() * 12), -100, 100);
    const nm = npcName(victim), on = npcName(other);
    const sex = D.NPCS[victim] && D.NPCS[victim].gender === 'm' ? '他' : '她';
    let text = `${nm}听说了你和${on}的事。${sex}没有闹，只是那天之后，话少了。`;
    if (r.aff < 40 && rnd() < 0.45) {
      r.stage = 'lover';
      text = `${nm}把当年结契的信物还给了你，一句话没说。你们还是道侣的名义，只是不再同住一处。`;
    }
    s.spr = clamp(s.spr - 2, 0, 100);
    out.push(pushLog(s, { kind: 'event', text, chips: [{ label: nm, value: '好感下降', text: true }] }));
  }

  /* ---------------- 主循环：过一年 ---------------- */
  function step(s) {
    if (!s.alive) return [];
    const out = [];
    s.age += 1;

    // 1. 自然修炼（引气入体之后才算修行）
    if (s.awake) {
      const ramp = clamp((s.age - 4) / 10, 0, 1);
      s.exp += Math.round(expPerYear(s) * ramp);
    }

    // 2. 宗门俸禄：在门里，声望与资源随年积累（散修靠际遇）
    if (s.faction) {
      s.rep = clamp((s.rep || 0) + 1 + s.rank, 0, 200);
      s.res = clamp((s.res || 0) + 2 + s.rank * 2, 0, 9999);
    }

    // 3. 突破判定
    const next = D.REALMS[s.realm + 1];
    if (next && s.exp >= next.need && s.age >= (REALM_MIN_AGE[s.realm + 1] || 8)) {
      let p = breakChance(s);
      let pill = false;
      if ((s.res || 0) >= 40) {
        s.res -= 40;
        p = Math.min(0.97, p + 0.06);
        pill = true;
      }
      if (rnd() < p) {
        s.realm += 1;
        s.spr = clamp(s.spr + 3, 0, 100);
        out.push(pushLog(s, {
          kind: 'break',
          text: `修为到了。你闭关九日，破开「${next.name}」瓶颈，一身经脉如洗。`,
          chips: [{ label: '境界', value: next.name, text: true }].concat(pill ? [{ label: '资源', value: -40 }] : [])
        }));
        if (next.name === '飞升') {
          s.alive = false;
          s.death = { reason: 'ascend', span: lifespan(s) };
          return out;
        }
      } else {
        const loss = Math.round(next.need * 0.18);
        const scar = 4 + s.realm * 2;
        s.exp = Math.max(0, s.exp - loss);
        s.spr = clamp(s.spr - 4, 0, 100);
        s.lifePenalty = (s.lifePenalty || 0) + scar;
        if (s.realm === 9) {
          s.alive = false;
          s.death = { reason: 'trib', span: lifespan(s) };
          out.push(pushLog(s, { kind: 'death', text: '第九道劫雷落下。你的道行、你的名字，都留在了那片焦土里。', chips: [] }));
          return out;
        }
        out.push(pushLog(s, {
          kind: 'fail',
          text: `你冲了一回「${next.name}」的关，气血逆冲，退了下来。经脉里留了道伤，寿元又损了几分。`,
          chips: [{ label: '修为', value: -loss }, { label: '道心', value: -3 }, { label: '寿元', value: -scar }].concat(pill ? [{ label: '资源', value: -40 }] : [])
        }));
      }
    } else if (next && s.exp >= next.need * 0.55 && rnd() < 0.12) {
      out.push(pushLog(s, {
        kind: 'minor',
        text: `你觉得「${next.name}」的门就在不远处了，看不见，但摸得到。`,
        chips: []
      }));
    }

    // 4. 事件
    const ev = drawEvent(s);
    const eff = ev ? ev.eff || {} : {};
    if (ev) {
      let npcId = null;
      if (ev.npc === '*') {
        const list = candidates(s, ev);
        npcId = list.length ? list[Math.floor(rnd() * list.length)] : null;
      } else if (ev.npc) {
        npcId = ev.npc;
      }
      applyEff(s, eff);
      const chips = chipsOf(eff).concat(applyAct(s, ev, npcId));
      if (ev.awaken && !s.awake) {
        s.awake = true;
        chips.push({ label: '引气', value: '入体', text: true });
      }
      if (ev.set) for (const f of ev.set) if (s.flags.indexOf(f) < 0) s.flags.push(f);
      s.seen.push(ev.id);
      s.recent.push(ev.id);
      if (s.recent.length > 4) s.recent.shift();
      let text = npcId ? ev.t.replace(/\{npcs?\}/g, npcName(npcId)) : ev.t;
      text = fixG(s, text).replace(/\{sect\}/g, s.faction && D.FACTIONS[s.faction] ? D.FACTIONS[s.faction].name : '宗门');
      out.push(pushLog(s, { kind: 'event', text, chips, pool: ev.pool }));
    } else {
      const FL = s.awake ? FILLERS : MORTAL_FILLERS;
      out.push(pushLog(s, { kind: 'event', text: FL[Math.floor(rnd() * FL.length)], chips: [] }));
    }

    s.visited[s.region] = true;
    s.justMoved = false;

    // 4.5 关系自然演化
    driftRel(s, out);
    jealousy(s, out);

    // 5. 别人的江湖
    const rumor = simWorld(s);
    if (rumor) out.push(rumor);

    // 6. 静养：道心尚在，伤势每年能养回一点；道心将溃，则一年不如一年
    if (s.lif < s.lifMax && s.spr >= 20) s.lif = Math.min(s.lifMax, s.lif + 1);
    if (s.spr < 30) s.spr = clamp(s.spr - 1, 0, 100);
    if (s.age % 5 === 0) s.spr = clamp(s.spr - 1, 0, 100);

    // 6. 收束：各年状态
    if (s.spr <= 0) {
      s.alive = false;
      s.death = { reason: 'heimu', span: lifespan(s) };
      out.push(pushLog(s, { kind: 'death', text: '道心碎尽。你在洞府里笑了很久，笑到没有声音。', chips: [] }));
      return out;
    }
    if (s.lif <= 0) {
      s.alive = false;
      s.death = { reason: 'heavy', span: lifespan(s) };
      out.push(pushLog(s, { kind: 'death', text: '这一身伤到底没能养回来。你死在了一个没有人知道的清晨。', chips: [] }));
      return out;
    }
    if (s.age >= lifespan(s)) {
      s.alive = false;
      s.death = { reason: 'old', span: lifespan(s) };
      out.push(pushLog(s, { kind: 'death', text: '灯芯熬到了尽头。你走的时候很安静，像一片叶子落回土里。', chips: [] }));
      return out;
    }
    return out;
  }

  /* ---------------- 结局 ---------------- */
  function ending(s) {
    const E = D.ENDINGS;
    let e;
    const r = s.death ? s.death.reason : 'old';
    if (r === 'heimu') e = E.heimu;
    else if (r === 'heavy') e = E.heavy;
    else if (r === 'trib') e = E.trib;
    else if (r === 'ascend') e = E.realms[D.REALMS.length - 1];
    else e = E.realms[clamp(s.realm, 0, E.realms.length - 1)];

    const score = s.realm * 120 + s.age * 3 + Math.round(s.spr) + s.flags.length * 15 + Math.round((s.rep || 0) * 1.2);
    const spouse = Object.keys(s.rel).find((id) => s.rel[id].stage === 'spouse');
    const loving = Object.keys(s.rel).find((id) => s.rel[id].stage === 'lover');
    return {
      title: e.title,
      tone: e.tone,
      body: e.body,
      score,
      realmName: D.REALMS[s.realm].name,
      age: s.age,
      lifespan: (s.death && s.death.span) || lifespan(s),
      regionName: D.REGIONS[s.region].name,
      factionName: s.faction ? D.FACTIONS[s.faction].name : null,
      rankName: s.faction ? D.FACTIONS[s.faction].ranks[s.rank] : null,
      spouseName: spouse ? D.NPCS[spouse].name : null,
      loverName: !spouse && loving ? D.NPCS[loving].name : null,
      friends: Object.keys(s.rel).filter((id) => s.rel[id].stage === 'friend').length,
      enemies: Object.keys(s.rel).filter((id) => s.rel[id].stage === 'enemy').length
    };
  }

  /* ---------------- 只读查询，给界面用 ---------------- */
  function knownNPCs(s) {
    return Object.keys(s.rel).map((id) => ({
      id,
      name: npcName(id),
      title: D.NPCS[id] ? D.NPCS[id].title : '',
      gender: D.NPCS[id] ? D.NPCS[id].gender : 'f',
      aff: s.rel[id].aff,
      stage: s.rel[id].stage,
      stageName: D.REL_STAGE[s.rel[id].stage] || '陌路'
    })).sort((a, b) => b.aff - a.aff);
  }

  const API = {
    LABELS, rnd, clamp, rollRoot, drawTalents, newGame, lifespan, simWorld, pickRegion, REALM_MIN_AGE,
    breakChance, expPerYear, step, ending, POOL_MUL,
    npcName, knownNPCs, chronicle: (s) => s.chronicle.slice().reverse(), regionOf: (s) => D.REGIONS[s.region], factionOf: (s) => (s.faction ? D.FACTIONS[s.faction] : null)
  };
  g.Engine = API;
  if (typeof module !== 'undefined') module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
