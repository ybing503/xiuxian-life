/* ui.js —— 界面层 */
(function () {
  'use strict';
  const D = window.DATA;
  const E = window.Engine;
  const $ = (id) => document.getElementById(id);

  const ATTR_KEYS = D.ATTRS.map((a) => a.key);

  /* ---------------- 美术资源路径 ---------------- */
  // 全部素材在 assets/ 下，按 id 取图；缺图时静默隐藏，不留破图框。
  const ART = {
    portrait: (id) => `assets/portrait/${id}.webp`,
    faction: (id) => `assets/faction/${id}.webp`,
    region: (id) => `assets/region/${id}.webp`,
    realm: (n) => `assets/realm/${Math.max(0, Math.min(n, D.REALMS.length - 1))}.webp`,
    root: (n) => `assets/root/${n}.webp`,
    ending: (tone) => `assets/ending/${tone}.webp`
  };

  function setImg(el, src) {
    if (!el) return;
    if (el.getAttribute('src') === src) return;
    el.onerror = () => { el.classList.add('no-art'); };
    el.onload = () => { el.classList.remove('no-art'); };
    el.classList.remove('no-art');
    el.setAttribute('src', src);
  }

  function rootIndex(name) {
    return Math.max(0, D.ROOTS.findIndex((r) => r.name === name));
  }

  const TOTAL_PTS = 20;
  const MAX_ATTR = 10;
  const STORE = 'xxlife.v1';

  const S = {
    gender: 'f',
    root: null,
    drawn: [],
    picked: [],
    attrs: { CHR: 0, WIT: 0, CON: 0, BLD: 0 },
    pts: TOTAL_PTS,
    rerolled: false,
    game: null,
    auto: null
  };

  /* ---------------- 存档：最高纪录 ---------------- */
  function loadBest() {
    try { return JSON.parse(localStorage.getItem(STORE)) || { age: 0, realm: '—', runs: 0 }; }
    catch (e) { return { age: 0, realm: '—', runs: 0 }; }
  }
  function saveBest(b) {
    try { localStorage.setItem(STORE, JSON.stringify(b)); } catch (e) { /* 无痕模式忽略 */ }
  }
  function renderBest() {
    const b = loadBest();
    $('best').textContent = b.runs ? `最高寿数 ${b.age} 岁 · ${b.realm} · 第 ${b.runs} 世` : '尚未入世';
  }

  /* ---------------- 开局：身世 ---------------- */
  function renderGender() {
    $('genderRow').innerHTML = D.GENDERS.map((g) =>
      `<button class="gbtn ${S.gender === g.key ? 'on' : ''}" data-g="${g.key}">${g.name}</button>`
    ).join('') + '<span class="g-hint">性别会影响百合宗的门槛，以及某些人对你的态度。</span>';
  }

  /* ---------------- 开局：灵根 ---------------- */
  function renderRoot() {
    const r = S.root;
    $('rootBox').innerHTML =
      `<span class="root-name">${r.name}</span>
       <span class="root-mul">修行速度 ×${r.mul.toFixed(2)}</span>
       <span class="root-desc">${r.desc}</span>`;
    setImg($('rootIcon'), ART.root(rootIndex(r.name)));
  }

  /* ---------------- 开局：天赋 ---------------- */
  function effChips(t) {
    const out = [];
    for (const k in t.eff || {}) {
      const v = t.eff[k];
      const label = E.LABELS[k] || k;
      out.push(`<span class="${v < 0 ? 'neg' : ''}">${v > 0 ? '+' : ''}${v} ${label}</span>`);
    }
    if (t.expMul && t.expMul !== 1) {
      const p = Math.round((t.expMul - 1) * 100);
      out.push(`<span class="${p < 0 ? 'neg' : ''}">修行 ${p > 0 ? '+' : ''}${p}%</span>`);
    }
    if (t.brk) {
      const p = Math.round(t.brk * 100);
      out.push(`<span class="${p < 0 ? 'neg' : ''}">破境 ${p > 0 ? '+' : ''}${p}%</span>`);
    }
    return out.join('');
  }

  function renderTalents() {
    $('talentGrid').innerHTML = S.drawn.map((t, i) => {
      const on = S.picked.indexOf(t) >= 0;
      const idx = on ? String(S.picked.indexOf(t) + 1) : '';
      return `<div class="tcard ${on ? 'on' : ''}" data-grade="${t.grade}" data-i="${i}" data-idx="${idx}">
        <div class="tg">${D.GRADE_NAME[t.grade]}</div>
        <div class="tn">${t.name}</div>
        <div class="td">${t.desc}</div>
        <div class="teff">${effChips(t)}</div>
      </div>`;
    }).join('');
  }

  function toggleTalent(i) {
    const t = S.drawn[i];
    const at = S.picked.indexOf(t);
    if (at >= 0) S.picked.splice(at, 1);
    else if (S.picked.length < 3) S.picked.push(t);
    renderTalents();
    refreshStart();
  }

  /* ---------------- 开局：加点 ---------------- */
  function renderAttrs() {
    $('attrList').innerHTML = D.ATTRS.map((a) => {
      const v = S.attrs[a.key];
      return `<div class="attr-row">
        <div class="attr-name">${a.name}</div>
        <div>
          <div class="attr-desc">${a.desc}</div>
          <div class="mini-bar"><i style="width:${(v / MAX_ATTR) * 100}%"></i></div>
        </div>
        <div class="attr-ctl">
          <button data-act="minus" data-k="${a.key}" ${v <= 0 ? 'disabled' : ''}>−</button>
          <span class="attr-val">${v}</span>
          <button data-act="plus" data-k="${a.key}" ${v >= MAX_ATTR || S.pts <= 0 ? 'disabled' : ''}>+</button>
        </div>
      </div>`;
    }).join('');
    $('ptsLeft').textContent = S.pts;
  }

  function randomizeAttrs() {
    // 把没分配的点随机撒开，剩几点就撒几点
    const keys = D.ATTRS.map((a) => a.key);
    let guard = 0;
    while (S.pts > 0 && guard++ < 500) {
      const k = keys[Math.floor(Math.random() * keys.length)];
      if (S.attrs[k] >= MAX_ATTR) {
        if (keys.every((x) => S.attrs[x] >= MAX_ATTR)) break;
        continue;
      }
      S.attrs[k]++;
      S.pts--;
    }
    renderAttrs();
    refreshStart();
  }

  function changeAttr(k, delta) {
    const v = S.attrs[k];
    if (delta > 0) {
      if (S.pts <= 0 || v >= MAX_ATTR) return;
      S.attrs[k]++; S.pts--;
    } else {
      if (v <= 0) return;
      S.attrs[k]--; S.pts++;
    }
    renderAttrs();
    refreshStart();
  }

  function refreshStart() {
    const ok = S.picked.length === 3 && S.pts === 0;
    const btn = $('startBtn');
    btn.disabled = !ok;
    btn.textContent = S.picked.length < 3
      ? `还需择 ${3 - S.picked.length} 枚命牌`
      : (S.pts > 0 ? `还有 ${S.pts} 点未分配` : '开始这一世');
  }

  const BIRTH_PLACE = {
    zhong: '的一座小城，城外就是官道',
    dong: '的一处渔村，屋后就是海',
    nan: '的一座竹寨，四面都是瘴林',
    xi: '的一处绿洲，往东三百里全是沙',
    bei: '的一座雪村，一年有半年在雪里'
  };

  /* ---------------- 开始 ---------------- */
  function startGame() {
    S.game = E.newGame({ attrs: S.attrs, talents: S.picked, root: S.root, gender: S.gender });
    $('log').innerHTML = '';
    show('screen-play');
    renderHUD();
    const gname = (D.GENDERS.find((g) => g.key === S.gender) || {}).name || '';
    appendEntries([{ age: 0, kind: 'event', text: `你出生在${D.REGIONS[S.game.region].name}${BIRTH_PLACE[S.game.region]}。${gname}子，灵根：${S.root.name}，天赋：${S.picked.map((t) => t.name).join('、')}。`, chips: [] }]);
  }

  function show(id) {
    document.querySelectorAll('.screen').forEach((el) => el.classList.toggle('active', el.id === id));
    document.body.classList.toggle('playing', id === 'screen-play');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  /* ---------------- HUD ---------------- */
  function renderHUD() {
    const s = S.game;
    $('hudAge').textContent = s.age;
    $('hudRealm').textContent = s.awake ? D.REALMS[s.realm].name : '凡人';
    $('hudRealm').classList.toggle('mortal', !s.awake);
    $('hudGender').textContent = s.gender === 'm' ? '男' : '女';
    $('hudSpan').textContent = E.lifespan(s) + ' 岁';

    const pips = [];
    for (let i = 0; i < s.lifMax; i++) pips.push(`<i class="${i < s.lif ? '' : 'off'}"></i>`);
    $('hudPips').innerHTML = pips.join('');

    const next = D.REALMS[Math.min(s.realm + 1, D.REALMS.length - 1)];
    const cur = D.REALMS[s.realm].need;
    const pct = next.need > cur ? Math.min(100, ((s.exp - cur) / (next.need - cur)) * 100) : 100;
    $('barExp').style.width = (s.awake ? pct : 0) + '%';
    $('hudExp').textContent = !s.awake
      ? '未引气'
      : (s.realm >= D.REALMS.length - 1 ? '—' : `${Math.max(0, s.exp)} / ${next.need}`);

    $('barSpr').style.width = s.spr + '%';
    $('hudSpr').textContent = Math.round(s.spr);

    $('hudAttrs').innerHTML = D.ATTRS.map((a) => `${a.name} <b>${s.attrs[a.key]}</b>`).join('');

    const reg = D.REGIONS[s.region];
    const fac = s.faction ? D.FACTIONS[s.faction] : null;

    // 背景：随所在大陆换，缓慢淡入
    setImg($('regionBgImg'), ART.region(s.region));
    document.getElementById('screen-play').dataset.region = s.region;

    // 境界徽记
    setImg($('hudRealmBadge'), ART.realm(s.awake ? s.realm : 0));

    // 宗门印记
    if (fac) {
      $('hudSeal').hidden = false;
      $('hudSeal').dataset.kind = fac.kind;
      setImg($('hudSeal'), ART.faction(fac.id));
    } else {
      $('hudSeal').hidden = true;
    }

    $('hudPlace').innerHTML = `<b>${reg.name}</b>` + (fac
      ? ` <span class="fac" data-kind="${fac.kind}">${fac.name} · ${fac.ranks[s.rank]}</span>`
      : ' <span class="fac none">散修</span>')
      + (fac ? ` <span class="meta">声望 ${Math.round(s.rep || 0)}</span> <span class="meta">资源 ${Math.round(s.res || 0)}</span>` : '');

    const all = E.knownNPCs(s);
    const known = all.slice(0, 5);
    $('hudRel').innerHTML = known.map((n) =>
      `<span class="rel" data-stage="${n.stage}" data-npc="${n.id}">${n.name}<i>${n.stageName}</i></span>`
    ).join('')
      + (all.length > 5 ? `<span class="rel more" data-act="roster">+${all.length - 5} 人</span>` : '')
      + (all.length ? '' : '<span class="rel none">尚无往来</span>');
  }

  /* ---------------- 日志 ---------------- */
  const NPC_LIST = Object.keys(D.NPCS).map((id) => ({ id, name: D.NPCS[id].name }))
    .sort((a, b) => b.name.length - a.name.length);

  // 把正文里出现的人物名包成可点的小标签
  function linkNPC(text) {
    let out = text;
    for (const n of NPC_LIST) {
      if (out.indexOf(n.name) >= 0) {
        out = out.split(n.name).join(`<span class="npc-link" data-npc="${n.id}">${n.name}</span>`);
      }
    }
    return out;
  }

  function openNpc(id) {
    const n = D.NPCS[id];
    if (!n) return;
    const s = S.game;
    const rel = s && s.rel[id];
    const fac = n.faction ? D.FACTIONS[n.faction] : null;
    const reg = D.REGIONS[n.region];
    $('npcName').textContent = n.name;
    $('npcGender').textContent = n.gender === 'm' ? '男' : '女';
    setImg($('npcPortrait'), ART.portrait(id));
    if (fac) {
      $('npcSeal').hidden = false;
      $('npcSeal').dataset.kind = fac.kind;
      setImg($('npcSeal'), ART.faction(fac.id));
    } else {
      $('npcSeal').hidden = true;
    }
    $('npcTitle').textContent = `${n.title} · ${fac ? fac.name : '散修'}`;
    $('npcDesc').textContent = n.desc || '';
    const kin = (n.kin || []).map((k) => D.NPCS[k]
      ? `<span class="npc-link" data-npc="${k}">${D.NPCS[k].name}</span>`
      : '').filter(Boolean).join('、');
    $('npcMeta').innerHTML =
      `<span>出身 · ${reg.name}</span>` +
      `<span>势力 · ${fac ? fac.name + '（' + fac.kind + '）' : '散修'}</span>` +
      (kin ? `<span>亲族 · ${kin}</span>` : '');
    const sameMale = n.gender === 'm' && s && s.gender === 'm';
    $('npcRel').innerHTML = rel
      ? `<span class="rel" data-stage="${rel.stage}">与你的关系 · ${D.REL_STAGE[rel.stage]}（好感 ${Math.round(rel.aff)}）</span>` +
        (sameMale && (rel.stage === 'friend' || rel.stage === 'know')
          ? '<span class="dim" style="margin-left:8px">同为男子，这份交情止于知己。</span>' : '')
      : '<span class="dim">你还不认识这个人。</span>';
    $('npcModal').hidden = false;
  }

  function closeNpc() { $('npcModal').hidden = true; }

  const STAGE_ORDER = { spouse: 0, lover: 1, friend: 2, know: 3, enemy: 4 };
  function openRoster() {
    const s = S.game;
    if (!s) return;
    const list = E.knownNPCs(s).sort((a, b) =>
      (STAGE_ORDER[a.stage] ?? 9) - (STAGE_ORDER[b.stage] ?? 9) || b.aff - a.aff);
    $('rosterList').innerHTML = list.length ? list.map((n) =>
      `<div class="roster-row" data-npc="${n.id}">
         <img class="roster-face" loading="lazy" src="${ART.portrait(n.id)}" alt="" onerror="this.classList.add('no-art')" />
         <span class="rn">${n.name}</span>
         <span class="rt">${n.title}</span>
         <span class="rel" data-stage="${n.stage}">${n.stageName}</span>
         <span class="raff ${n.aff < 0 ? 'neg' : ''}">${Math.round(n.aff)}</span>
       </div>`).join('') : '<div class="dim">这一世你还没认识什么人。</div>';
    $('rosterCount').textContent = list.length;
    $('rosterModal').hidden = false;
  }
  function closeRoster() { $('rosterModal').hidden = true; }

  function openChronicle() {
    const s = S.game;
    if (!s) return;
    const list = E.chronicle(s);
    $('chronList').innerHTML = list.length ? list.map((c) =>
      `<div class="chron-row" data-stage="${c.stage}"><span class="ca">${c.age} 岁</span><span class="ct">${linkNPC(c.text)}</span></div>`
    ).join('') : '<div class="dim">这些年江湖上很安静。</div>';
    $('chronCount').textContent = list.length;
    $('chronModal').hidden = false;
  }
  function closeChronicle() { $('chronModal').hidden = true; }

  /* ---------------- 人物图谱 ---------------- */
  const GAL = { region: 'all', byFaction: false };

  function galleryList() {
    const ids = Object.keys(D.NPCS);
    const list = GAL.region === 'all' ? ids : ids.filter((id) => D.NPCS[id].region === GAL.region);
    if (GAL.byFaction) {
      const order = Object.keys(D.FACTIONS);
      list.sort((a, b) => {
        const fa = D.NPCS[a].faction, fb = D.NPCS[b].faction;
        return (fa ? order.indexOf(fa) : 99) - (fb ? order.indexOf(fb) : 99);
      });
    }
    return list;
  }

  function renderGallery() {
    const s = S.game;
    $('galleryTabs').innerHTML =
      `<button class="gtab ${GAL.region === 'all' ? 'on' : ''}" data-reg="all">五洲</button>` +
      Object.keys(D.REGIONS).map((k) =>
        `<button class="gtab ${GAL.region === k ? 'on' : ''}" data-reg="${k}">${D.REGIONS[k].short}</button>`
      ).join('') +
      `<button class="gtab sort ${GAL.byFaction ? 'on' : ''}" data-sort="1">按宗门</button>`;

    const list = galleryList();
    $('galleryCount').textContent = list.length;
    $('galleryGrid').innerHTML = list.map((id) => {
      const n = D.NPCS[id];
      const fac = n.faction ? D.FACTIONS[n.faction] : null;
      const rel = s && s.rel[id];
      return `<div class="gal-cell" data-npc="${id}" title="${n.name} · ${n.title}">
        <img loading="lazy" src="${ART.portrait(id)}" alt="" onerror="this.classList.add('no-art')" />
        <span class="gal-name">${n.name}</span>
        ${fac ? `<span class="gal-fac" data-kind="${fac.kind}">${fac.kind}</span>` : '<span class="gal-fac none">散修</span>'}
        ${rel ? `<span class="rel gal-rel" data-stage="${rel.stage}">${D.REL_STAGE[rel.stage]}</span>` : ''}
      </div>`;
    }).join('');
  }

  function openGallery() {
    renderGallery();
    $('galleryModal').hidden = false;
  }
  function closeGallery() { $('galleryModal').hidden = true; }

  function entryHTML(e) {
    const chips = (e.chips || []).filter((c) => c.value !== 0 && c.value !== '' && c.value != null).map((c) => {
      if (c.text) return `<span class="chip mono">${c.label}·${c.value}</span>`;
      const v = c.value;
      return `<span class="chip ${v < 0 ? 'neg' : ''}">${c.label} ${v > 0 ? '+' : ''}${v}</span>`;
    }).join('');
    return `<div class="entry kind-${e.kind || 'event'}">
      <div class="et">${e.age} 岁</div>
      <div><div class="ex">${linkNPC(e.text)}</div>${chips ? `<div class="chips">${chips}</div>` : ''}</div>
    </div>`;
  }

  function appendEntries(list) {
    const box = $('log');
    box.insertAdjacentHTML('beforeend', list.map(entryHTML).join(''));
    box.scrollTop = box.scrollHeight;
  }

  /* ---------------- 过一年 ---------------- */
  function nextYear() {
    if (!S.game || !S.game.alive) return;
    const out = E.step(S.game);
    appendEntries(out);
    renderHUD();
    if (!S.game.alive) endGame();
  }

  function endGame() {
    stopAuto();
    const s = S.game;
    const end = E.ending(s);

    $('endingCard').dataset.tone = end.tone || 'neutral';
    setImg($('endArt'), ART.ending(['bad', 'neutral', 'good', 'great', 'legend'].indexOf(end.tone) >= 0 ? end.tone : 'neutral'));
    setImg($('endRealmBadge'), ART.realm(s.realm));
    $('endTitle').textContent = end.title;
    $('endSub').textContent = `${end.realmName} · 享年 ${end.age} 岁（寿元上限 ${end.lifespan}）`;
    $('endBody').textContent = end.body;
    $('endStats').innerHTML = `
      <div><span class="k">寿数</span><span class="v">${end.age}<small>岁</small></span></div>
      <div><span class="k">境界</span><span class="v" style="font-size:18px;letter-spacing:2px">${end.realmName}</span></div>
      <div><span class="k">一生评分</span><span class="v">${end.score}</span></div>
      <div><span class="k">声望</span><span class="v">${Math.round(s.rep || 0)}</span></div>
      <div><span class="k">道心</span><span class="v">${Math.round(s.spr)}</span></div>
      <div><span class="k">所在</span><span class="v" style="font-size:16px">${end.regionName}</span></div>
      <div><span class="k">宗门</span><span class="v" style="font-size:16px">${end.factionName ? end.factionName + ' · ' + end.rankName : '散修'}</span></div>
      ${end.spouseName ? `<div><span class="k">道侣</span><span class="v" style="font-size:16px">${end.spouseName}</span></div>` : ''}
      ${!end.spouseName && end.loverName ? `<div><span class="k">心上人</span><span class="v" style="font-size:16px">${end.loverName}</span></div>` : ''}
      ${end.friends || end.enemies ? `<div><span class="k">人脉</span><span class="v" style="font-size:16px">莫逆 ${end.friends} · 仇敌 ${end.enemies}</span></div>` : ''}`;

    $('logReview').innerHTML = $('log').innerHTML;
    $('logReview').scrollTop = 0;

    const b = loadBest();
    b.runs += 1;
    if (end.age > b.age) { b.age = end.age; b.realm = end.realmName; }
    saveBest(b);
    renderBest();

    show('screen-end');
  }

  /* ---------------- 自动播放 ---------------- */
  function startAuto() {
    if (S.auto) return;
    $('autoBtn').classList.add('on');
    $('autoBtn').textContent = '停止';
    S.auto = setInterval(() => {
      if (!S.game || !S.game.alive) return stopAuto();
      nextYear();
    }, 200);
  }
  function stopAuto() {
    if (S.auto) clearInterval(S.auto);
    S.auto = null;
    $('autoBtn').classList.remove('on');
    $('autoBtn').textContent = '自动';
  }

  /* ---------------- 重开 ---------------- */
  function resetStart() {
    S.root = E.rollRoot();
    S.drawn = E.drawTalents(10);
    S.picked = [];
    S.attrs = { CHR: 0, WIT: 0, CON: 0, BLD: 0 };
    S.pts = TOTAL_PTS;
    S.rerolled = false;
    $('rerollRoot').disabled = false;
    $('rerollRoot').textContent = '逆天改命（一次机会）';
    renderGender();
    renderRoot();
    renderTalents();
    renderAttrs();
    refreshStart();
    show('screen-start');
  }

  /* ---------------- 绑定 ---------------- */
  function bind() {
    $('talentGrid').addEventListener('click', (ev) => {
      const card = ev.target.closest('.tcard');
      if (card) toggleTalent(Number(card.dataset.i));
    });
    $('attrList').addEventListener('click', (ev) => {
      const b = ev.target.closest('button[data-act]');
      if (!b) return;
      changeAttr(b.dataset.k, b.dataset.act === 'plus' ? 1 : -1);
    });
    $('genderRow').addEventListener('click', (ev) => {
      const b = ev.target.closest('.gbtn');
      if (!b) return;
      S.gender = b.dataset.g;
      renderGender();
    });
    $('rerollRoot').addEventListener('click', () => {
      if (S.rerolled) return;
      S.rerolled = true;
      S.root = E.rollRoot();
      renderRoot();
      $('rerollRoot').disabled = true;
      $('rerollRoot').textContent = '命已定，不可再改';
    });
    $('startBtn').addEventListener('click', () => {
      if (!$('startBtn').disabled) startGame();
    });
    $('randAttr').addEventListener('click', randomizeAttrs);
    $('npcClose').addEventListener('click', closeNpc);
    $('rosterClose').addEventListener('click', closeRoster);
    $('chronClose').addEventListener('click', closeChronicle);
    $('chronBtn').addEventListener('click', openChronicle);
    $('galleryBtn').addEventListener('click', openGallery);
    $('galleryClose').addEventListener('click', closeGallery);
    $('galleryTabs').addEventListener('click', (ev) => {
      const t = ev.target.closest('.gtab');
      if (!t) return;
      if (t.dataset.sort) GAL.byFaction = !GAL.byFaction;
      else GAL.region = t.dataset.reg;
      renderGallery();
    });
    $('galleryGrid').addEventListener('click', (ev) => {
      const cell = ev.target.closest('[data-npc]');
      if (cell) openNpc(cell.dataset.npc);
    });
    $('galleryModal').addEventListener('click', (ev) => {
      if (ev.target.id === 'galleryModal') closeGallery();
    });
    $('chronModal').addEventListener('click', (ev) => {
      if (ev.target.id === 'chronModal') closeChronicle();
      const l = ev.target.closest('.npc-link');
      if (l) openNpc(l.dataset.npc);
    });
    $('npcModal').addEventListener('click', (ev) => {
      if (ev.target.id === 'npcModal') closeNpc();
      const link = ev.target.closest('.npc-link');
      if (link) openNpc(link.dataset.npc);
    });
    $('rosterModal').addEventListener('click', (ev) => {
      if (ev.target.id === 'rosterModal') closeRoster();
      const row = ev.target.closest('[data-npc]');
      if (row) openNpc(row.dataset.npc);
    });
    $('hudRel').addEventListener('click', (ev) => {
      if (ev.target.closest('[data-act="roster"]')) { openRoster(); return; }
      const chip = ev.target.closest('.rel[data-npc]');
      if (chip) openNpc(chip.dataset.npc);
    });
    $('log').addEventListener('click', (ev) => {
      const link = ev.target.closest('.npc-link');
      if (link) openNpc(link.dataset.npc);
    });
    $('logReview').addEventListener('click', (ev) => {
      const link = ev.target.closest('.npc-link');
      if (link) openNpc(link.dataset.npc);
    });
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        if (!$('npcModal').hidden) closeNpc();
        if (!$('rosterModal').hidden) closeRoster();
        if (!$('chronModal').hidden) closeChronicle();
        if (!$('galleryModal').hidden) closeGallery();
      }
    });
    $('nextBtn').addEventListener('click', nextYear);
    $('autoBtn').addEventListener('click', () => (S.auto ? stopAuto() : startAuto()));
    $('againBtn').addEventListener('click', resetStart);

    document.addEventListener('keydown', (ev) => {
      if (ev.code !== 'Space') return;
      if ($('screen-play').classList.contains('active')) {
        ev.preventDefault();
        nextYear();
      } else if ($('screen-end').classList.contains('active')) {
        ev.preventDefault();
        resetStart();
      }
    });
  }

  renderBest();
  resetStart();
  bind();
})();
