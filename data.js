/* data.js —— 静态数据表：属性、灵根、境界、天赋、结局
 * 无构建、无依赖。浏览器里挂到 window，Node 里可 require。 */
(function (g) {
  'use strict';

  // 可自由加点的属性（对应 lifeRestart 的 CHR/INT/STR/MNY）
  const ATTRS = [
    { key: 'CHR', name: '仙姿', desc: '皮相与气度。影响初遇、道侣、世人待你的态度。' },
    { key: 'WIT', name: '悟性', desc: '参悟功法、突破瓶颈的根本。修炼速度的主要来源。' },
    { key: 'CON', name: '体魄', desc: '筋骨与气血。决定你能挨几刀，也决定寿元长短。' },
    { key: 'BLD', name: '家世', desc: '出身。开局资源、坊市门路，以及某些人愿不愿意看你一眼。' }
  ];

  const STATS = {
    SPR: { name: '道心', max: 100 },
    LIF: { name: '生命', max: 12 },
    EXP: { name: '修为' }
  };

  // 灵根：影响每年自然修炼的修为增速
  const ROOTS = [
    { name: '天灵根', mul: 1.9, w: 4, desc: '千年一遇。灵气自己往你经脉里钻。' },
    { name: '变异灵根', mul: 1.6, w: 8, desc: '属性偏门，修行路子野，但快。' },
    { name: '双灵根', mul: 1.3, w: 22, desc: '资质上佳，宗门最愿意收的那种。' },
    { name: '三灵根', mul: 1.1, w: 34, desc: '中人之姿。走得慢，但路是自己走的。' },
    { name: '杂灵根', mul: 0.9, w: 24, desc: '五行俱全，样样稀松。' },
    { name: '伪灵根', mul: 0.72, w: 8, desc: '俗称废物灵根。逆天改命四个字，你占了个开头。' }
  ];

  // 境界：need = 累计修为门槛。寿元由修为本身决定（见 engine.lifespan），这里只管名分。
  const REALMS = [
    { name: '凡人', need: 0 },
    { name: '练气', need: 30 },
    { name: '筑基', need: 280 },
    { name: '金丹', need: 700 },
    { name: '元婴', need: 1500 },
    { name: '化神', need: 2500 },
    { name: '炼虚', need: 3800 },
    { name: '合体', need: 5600 },
    { name: '大乘', need: 8000 },
    { name: '渡劫', need: 11000 },
    { name: '飞升', need: 16000 }
  ];

  // 天赋：grade 0 凡品 / 1 良品 / 2 珍品 / 3 仙品
  const TALENTS = [
    { id: 't01', name: '剑骨', grade: 3, desc: '生来骨节如剑，握什么都是剑。', eff: { CON: 2, WIT: 1 }, brk: 0.05 },
    { id: 't02', name: '早慧', grade: 2, desc: '三岁认字，五岁能背半部经。', eff: { WIT: 2 } },
    { id: 't03', name: '赤子之心', grade: 3, desc: '心里干净得像一口没落的井。', eff: { SPR: 20 } },
    { id: 't04', name: '家道中落', grade: 0, desc: '曾经也是能坐上席的人家。', eff: { BLD: -2, CON: 1 } },
    { id: 't05', name: '皇族血脉', grade: 3, desc: '龙气未尽，走到哪里都有人跪。', eff: { BLD: 4, CHR: 2 } },
    { id: 't06', name: '药罐子', grade: 0, desc: '从小喝到大的不是奶，是药。', eff: { CON: -2, WIT: 1, LIF: -1 } },
    { id: 't07', name: '山中野人', grade: 0, desc: '十岁前没穿过鞋，跑得比鹿快。', eff: { CON: 3, WIT: -1 } },
    { id: 't08', name: '过目不忘', grade: 1, desc: '看一眼就记住了，包括不该看的。', eff: { WIT: 1 }, expMul: 1.1 },
    { id: 't09', name: '福缘深厚', grade: 3, desc: '走在路上都能踢到宝。', eff: { SPR: 8 }, expMul: 1.15 },
    { id: 't10', name: '天煞孤星', grade: 2, desc: '身边的人一个接一个出事。', eff: { CHR: 2, SPR: -12 } },
    { id: 't11', name: '心比天高', grade: 1, desc: '别人劝你低头，你说山还不够高。', eff: { WIT: 1, SPR: -6 }, brk: 0.03 },
    { id: 't12', name: '命里带煞', grade: 0, desc: '算命的说你活不过二十五。', eff: { LIF: -2, SPR: -4 } },
    { id: 't13', name: '书斋书生', grade: 1, desc: '手无缚鸡之力，脑子里全是字。', eff: { WIT: 2, CON: -1 } },
    { id: 't14', name: '屠户之子', grade: 0, desc: '刀比书熟，血见得比字多。', eff: { CON: 1, BLD: 1 } },
    { id: 't15', name: '灵狐报恩', grade: 2, desc: '小时候救过一只狐狸，它记了很多年。', eff: { SPR: 10, CHR: 1 } },
    { id: 't16', name: '老君遗方', grade: 2, desc: '家里有半页丹方，看不懂，但知道它贵。', eff: { BLD: 1 }, expMul: 1.12 },
    { id: 't17', name: '生于仙门', grade: 3, desc: '你出生那天，宗门敲了九下钟。', eff: { BLD: 3 }, expMul: 1.15 },
    { id: 't18', name: '破相', grade: 0, desc: '脸上那道疤，替你挡过很多麻烦。', eff: { CHR: -2, CON: 1 } },
    { id: 't19', name: '多病西施', grade: 0, desc: '美，但美得没什么力气。', eff: { CHR: 3, CON: -2 } },
    { id: 't20', name: '浪子', grade: 0, desc: '钱花完了，人缘还在。', eff: { SPR: 10, WIT: -1 } },
    { id: 't21', name: '贪吃', grade: 0, desc: '修行再苦，一碗大白饭就能救回来。', eff: { SPR: 6, CON: 1 } },
    { id: 't22', name: '神经大条', grade: 0, desc: '天塌下来先睡一觉。', eff: { SPR: 10 }, brk: -0.04 },
    { id: 't23', name: '一诺千金', grade: 1, desc: '答应过的事，命搭上也要办。', eff: { CHR: 1, SPR: 6 } },
    { id: 't24', name: '与道有缘', grade: 3, desc: '老道说你身上没有怨气。', eff: { WIT: 1, SPR: 5 }, brk: 0.08 },
    { id: 't25', name: '孤僻', grade: 0, desc: '一个人待着的时候，脑子转得最快。', eff: { WIT: 1, SPR: -6 } },
    { id: 't26', name: '匠人之后', grade: 1, desc: '父亲的手艺，你学会了三成。', eff: { BLD: 1, CON: 1, WIT: 1 } }
  ];

  // 结局：按境界档位取，特殊死法优先
  const ENDINGS = {
    heimu: { title: '心魔噬体', tone: 'bad', body: '道心碎尽的第七天，你在洞府里听见了自己的笑声。那声音不像你的，可没人再分得清。' },
    heavy: { title: '伤重不治', tone: 'bad', body: '血从指缝里流尽了。你最后想的是：早知道那一步不该走。' },
    old: { title: '寿元耗尽', tone: 'neutral', body: '灯芯熬到最后还是会黑。你走的时候很安静，像一片叶子落回土里。' },
    trib: { title: '殒于天劫', tone: 'bad', body: '第九道雷落下时，你笑了。那笑没能撑完，但天记得。' },
    realms: [
      { title: '凡人一世', tone: 'neutral', body: '你没有踏上仙途，也活成了一个完整的人。村口的槐树是你种的，如今比屋檐高。' },
      { title: '练气期散修', tone: 'neutral', body: '练气九层，终究没能筑基。你把功法传给了邻村一个孩子，说：别像我。' },
      { title: '筑基修士', tone: 'good', body: '筑基既成，寿数过百。你见过三代人出生，也送过他们走。' },
      { title: '金丹真人', tone: 'good', body: '金丹在丹田里转，像一颗小小的太阳。你终于有资格被人称作「真人」。' },
      { title: '元婴老祖', tone: 'great', body: '元婴出窍的那一夜，你第一次看清自己这副皮囊有多旧、又有多舍不得。' },
      { title: '化神大能', tone: 'great', body: '凡人看你的眼神像看一座山。山不说话，你也很少说了。' },
      { title: '炼虚真君', tone: 'great', body: '你已经能撬动天地一点点。可惜能改的东西，比你想象的少。' },
      { title: '合体尊者', tone: 'great', body: '一身修为与天地同频。你走在人群里，没人会多看你一眼。' },
      { title: '大乘期大能', tone: 'great', body: '这世上已没有几样东西能伤到你了。剩下的那几样，你都不想要。' },
      { title: '渡劫期老祖', tone: 'great', body: '你在雷云下站了七天七夜。雷没劈死你，倒是把你劈明白了。' },
      { title: '白日飞升', tone: 'legend', body: '天门开的时候，你回头看了一眼。人间很好，但你该走了。' }
    ]
  };

  const GRADE_NAME = ['凡品', '良品', '珍品', '仙品'];

  const DATA = { ATTRS, STATS, ROOTS, REALMS, TALENTS, ENDINGS, GRADE_NAME };
  g.DATA = DATA;
  if (typeof module !== 'undefined') module.exports = DATA;
})(typeof window !== 'undefined' ? window : globalThis);
