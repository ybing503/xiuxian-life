/* world.js —— 世界观：五块大陆、各州宗门势力、可结缘的人物与他们的亲族
 * 这些是「地图层」，和 data.js 的「数值层」分开，改剧情不用碰平衡。
 * 加载顺序：data.js → world.js → events.js → engine.js
 */
(function (g) {
  'use strict';

  const GENDERS = [
    { key: 'm', name: '男' },
    { key: 'f', name: '女' }
  ];

  /* ---------------- 五块大陆 ---------------- */
  const REGIONS = {
    zhong: {
      name: '钧天中州', short: '中州',
      desc: '天下之中，灵脉最厚。正道林立，皇朝垂拱，凡人与修士同住一座城。',
      color: '#d8b46a'
    },
    dong: {
      name: '沧澜东洲', short: '东洲',
      desc: '万里海疆，岛屿像撒开的碎玉。剑修与散修在这里比邻而居，谁也不服谁。',
      color: '#7fb6d1'
    },
    nan: {
      name: '赤炎南疆', short: '南疆',
      desc: '瘴气终年不散，毒虫肥得像猫。魔道三宗在此分食地火，规矩只有一条：别信人。',
      color: '#c8553d'
    },
    xi: {
      name: '玄冥西漠', short: '西漠',
      desc: '黄沙埋过九座古城。佛门的钟声和白骨道的风铃声，隔着一道沙梁互相听着。',
      color: '#b9a06a'
    },
    bei: {
      name: '太虚北荒', short: '北荒',
      desc: '千里冰原，万妖之疆。古族的骨头冻在冰里，偶尔翻个身，就是一场雪崩。',
      color: '#8fb8c9'
    }
  };

  /* ---------------- 势力 ---------------- */
  // kind：正道 / 魔道 / 皇朝 / 商盟 / 佛门 / 邪修 / 妖族 / 隐修
  // align：good 正 / evil 邪 / neutral 中立（决定宗门之间天然是敌是友）
  const ALIGN = {
    '正道': 'good', '佛门': 'good',
    '魔道': 'evil', '邪修': 'evil',
    '皇朝': 'neutral', '商盟': 'neutral', '妖族': 'neutral', '隐修': 'neutral'
  };

  const FACTIONS = {
    /* ---- 钧天中州 ---- */
    dayong: {
      id: 'dayong', name: '大雍皇朝', region: 'zhong', kind: '皇朝',
      desc: '凡俗王朝，却有真龙气运压着。三十六州，一朝一殿，修士见了皇帝也要低头。',
      ranks: ['白衣', '书吏', '供奉', '国师', '帝师'],
      join: '大雍皇朝的招贤榜上添了你的名字。吏部的人看了你一眼，说：先去当个白衣吧。',
      joinEff: { BLD: 2, SPR: 3 }
    },
    taiqing: {
      id: 'taiqing', name: '太清宗', region: 'zhong', kind: '正道',
      desc: '天下第一道宗。山门九重，规矩比山还高，弟子三千，剑气冲得云都散。',
      ranks: ['外门弟子', '内门弟子', '真传', '长老', '宗主'],
      join: '太清宗三年一度的收徒大典。你在三千人里站到最后，执事念到了你的名字。',
      joinEff: { SPR: 5, EXP: 6 }
    },
    hehuan: {
      id: 'hehuan', name: '合欢宗', region: 'zhong', kind: '魔道',
      desc: '阴阳双修之道，来者不拒。外人说这里不要脸，弟子说这里不收命。',
      ranks: ['药人', '侍者', '合欢使', '长老', '宗主'],
      join: '你循着那张粉笺上了山。合欢宗没有山门，只有一片开得不太正经的桃林。',
      joinEff: { SPR: 4, CHR: 1 }
    },
    baihe: {
      id: 'baihe', name: '百合宗', region: 'zhong', kind: '正道',
      desc: '山门只开一半——只收女子。宗内不许男子踏足，情之一字，也只写给同性看。',
      ranks: ['执役', '弟子', '亲传', '长老', '宗主'],
      gender: 'f',
      join: '百合宗的山门前立着一块碑：男子止步。你走进去的时候，守门的师姐看了你很久，才侧身让开。',
      joinEff: { SPR: 5 }
    },
    wanbao: {
      id: 'wanbao', name: '万宝阁', region: 'zhong', kind: '商盟',
      desc: '买卖天下。阁里没有主义，只有价码，所以五洲的人都愿意和它做生意。',
      ranks: ['学徒', '掌柜', '大掌柜', '阁老', '阁主'],
      join: '万宝阁缺个会算账的。你替他们盘了半年的货，掌柜扔来一串钥匙：以后这三层归你。',
      joinEff: { BLD: 2, SPR: 2 }
    },
    shuyuan: {
      id: 'shuyuan', name: '太虚书院', region: 'zhong', kind: '正道',
      desc: '不炼剑，炼气与理。书院里三千卷书，讲的是「为什么修仙」，很少有人答得上来。',
      ranks: ['童生', '学子', '讲书', '博士', '山长'],
      join: '书院考的是问对，不是修为。你答到第三问，山长把茶盏往你这边推了推。',
      joinEff: { WIT: 2, SPR: 3 }
    },
    yaowang: {
      id: 'yaowang', name: '药王谷', region: 'zhong', kind: '正道',
      desc: '谷里种满药，也种满坟。医者救人，也救人于不愿活的时候。',
      ranks: ['药童', '药师', '丹师', '长老', '谷主'],
      join: '药王谷收学徒，先考辨药。你在一百株干草里挑对了九十九株，剩下那株没人认得。',
      joinEff: { CON: 2, LIF: 2 }
    },

    /* ---- 沧澜东洲 ---- */
    wanjian: {
      id: 'wanjian', name: '万剑门', region: 'dong', kind: '正道',
      desc: '一座剑山插在海里，山上三万柄剑。门人只认剑，不认人。',
      ranks: ['试剑生', '剑徒', '剑子', '剑主', '剑尊'],
      join: '万剑门的试剑石上，你的剑痕比旁边那道深了半寸。有人吹了声口哨。',
      joinEff: { EXP: 8, SPR: 3 }
    },
    canglan: {
      id: 'canglan', name: '沧澜海阁', region: 'dong', kind: '商盟',
      desc: '东海最大的船帮，六十座岛的航线都握在手里。他们的算盘，比剑还快。',
      ranks: ['水手', '舵主', '岛主', '海阁长老', '阁主'],
      join: '沧澜海阁的船老大缺个不怕死的。你在桅杆上过了三夜，他扔给你一块牌：舵主预选。',
      joinEff: { CON: 1, EXP: 4 }
    },
    penglai: {
      id: 'penglai', name: '蓬莱岛', region: 'dong', kind: '正道',
      desc: '东海上最像仙境的地方，也是最像牢笼的地方。岛上的人极少下岛，下了岛就不许再回来。',
      ranks: ['岛民', '弟子', '执剑', '长老', '岛主'],
      join: '蓬莱的渡船一月一班。你上船的时候，船夫问了一句：想好了？上了岛，就不好走了。',
      joinEff: { SPR: 6, WIT: 1 }
    },
    nutao: {
      id: 'nutao', name: '怒涛会', region: 'dong', kind: '魔道',
      desc: '海盗、逃犯、被逐出宗门的人，全在这里。他们的规矩只有一条：分赃要匀。',
      ranks: ['水匪', '头目', '舵主', '会首', '海王'],
      join: '怒涛会入伙要交投名状。你劫了一条商船，把货全分了，只留了一坛酒。',
      joinEff: { EXP: 6, SPR: -1, BLD: 2 }
    },

    /* ---- 赤炎南疆 ---- */
    xuemo: {
      id: 'xuemo', name: '血魔教', region: 'nan', kind: '魔道',
      desc: '以血养功，教中人自称「药鼎」。进了血池还活着出来的，才有名字。',
      ranks: ['血奴', '血卫', '血将', '血魔长老', '教主'],
      join: '血魔教的血池开了。你在池子里泡了七天，出来的时候，池水清了三分。',
      joinEff: { LIF: -3, EXP: 10 }
    },
    wangu: {
      id: 'wangu', name: '万蛊门', region: 'nan', kind: '魔道',
      desc: '南疆的虫比人多。门人一人一只本命蛊，死了蛊，人也就不必活了。',
      ranks: ['蛊童', '蛊师', '蛊将', '蛊婆婆', '蛊王'],
      join: '万蛊门挑蛊那天，三千只虫里有一只爬上了你的手背，再没下去。蛊婆婆笑了：它选中你了。',
      joinEff: { CON: 1, SPR: -1, EXP: 5 }
    },
    fentian: {
      id: 'fentian', name: '焚天谷', region: 'nan', kind: '隐修',
      desc: '地火之上盖的铸剑坊。谷里人一半是铁匠，一半是疯子，分不太清。',
      ranks: ['炉工', '铸徒', '铸师', '炉主', '谷主'],
      join: '焚天谷的炉子已经三百年没熄。你替老师傅拉了三天风箱，他往你手里塞了把锤子。',
      joinEff: { CON: 2, EXP: 4 }
    },
    yinluo: {
      id: 'yinluo', name: '阴罗殿', region: 'nan', kind: '邪修',
      desc: '养鬼的地方。殿里点着九百盏灯，一盏灯一个人，灯灭了就得再添一盏。',
      ranks: ['点灯人', '引魂使', '鬼将', '阴罗长老', '殿主'],
      join: '阴罗殿缺个点灯的。你守了七夜灯，第七夜有盏灯自己亮了一下——那是认了你。',
      joinEff: { SPR: -4, EXP: 8 }
    },

    /* ---- 玄冥西漠 ---- */
    xumi: {
      id: 'xumi', name: '须弥寺', region: 'xi', kind: '佛门',
      desc: '一座寺，半座埋在沙里。僧人一日一食，说「沙漠里没什么好贪的」。',
      ranks: ['沙弥', '比丘', '苦行僧', '首座', '住持'],
      join: '须弥寺的住持看了你一眼，说：寺里缺个扫沙的。你扫了三年，沙没扫完，心倒是静了。',
      joinEff: { SPR: 6, CON: 1 }
    },
    baigu: {
      id: 'baigu', name: '白骨道', region: 'xi', kind: '邪修',
      desc: '以骨炼丹，以骸铸器。西漠的古城底下，全是他们的工坊。',
      ranks: ['拾骨人', '骨徒', '骨将', '白骨长老', '白骨真君'],
      join: '白骨道在古城底下招拾骨人。工钱是一枚骨丹，代价是你得从一堆骨头里挑出哪根还热。',
      joinEff: { LIF: -2, EXP: 8 }
    },
    tianlang: {
      id: 'tianlang', name: '天狼沙盗', region: 'xi', kind: '邪修',
      desc: '西漠的沙丘会动，因为底下睡着人。天狼沙盗跟着沙丘走，抢完就埋进沙里。',
      ranks: ['沙鼠', '骑手', '狼牙', '头狼', '天狼'],
      join: '天狼沙盗的马队从沙梁上下来，围着你转了三圈。头子说：跟上，别掉队——掉队的都埋在沙里。',
      joinEff: { CON: 2, LIF: -2, EXP: 6 }
    },
    shahai: {
      id: 'shahai', name: '沙海商会', region: 'xi', kind: '商盟',
      desc: '骆驼、水、消息。西漠三样最贵的东西，他们全卖，而且从不赊账。',
      ranks: ['脚夫', '账房', '驼队掌柜', '商会会董', '大掌柜'],
      join: '沙海商会缺个记账的。你替驼队记了一趟账，会董看了看，说：字丑，但数准。',
      joinEff: { BLD: 2, WIT: 1 }
    },

    /* ---- 太虚北荒 ---- */
    tianyao: {
      id: 'tianyao', name: '天妖宫', region: 'bei', kind: '妖族',
      desc: '万妖之宫，以血脉论尊卑。宫里没有凡人，只有愿意装成凡人的妖。',
      ranks: ['杂役', '妖卫', '妖将', '宫主亲卫', '妖王'],
      join: '天妖宫的妖卫在人族里挑杂役。你被挑中了，只因为你不怕冷。',
      joinEff: { CON: 2, SPR: -2 }
    },
    hanyuan: {
      id: 'hanyuan', name: '寒渊剑冢', region: 'bei', kind: '隐修',
      desc: '冰下三万柄断剑，剑有名字，人没有。守冢人只做一件事：等一柄剑认自己。',
      ranks: ['扫雪人', '守冢人', '引剑人', '冢主', '剑冢之魂'],
      join: '寒渊剑冢的守冢人收下了你。他说这里没别的规矩：别让剑认出你，也别让它认不出你。',
      joinEff: { SPR: 4, EXP: 4 }
    },
    xueyuan: {
      id: 'xueyuan', name: '雪原狼骑', region: 'bei', kind: '妖族',
      desc: '人与狼一起长大的地方。他们不筑城，只跟着雪线走，走到哪，哪就是疆界。',
      ranks: ['骑奴', '骑手', '雪狼', '狼卫', '狼主'],
      join: '雪原狼骑收人只看一件事：你敢不敢和狼睡一夜。你睡了，第二天醒来，狼卧在你脚边。',
      joinEff: { CON: 2, SPR: 2 }
    },
    xuanbing: {
      id: 'xuanbing', name: '玄冰宫', region: 'bei', kind: '正道',
      desc: '一座冻在冰里的宫殿，宫门三百年没开过。宫里的人说，开了门，冰就化了。',
      ranks: ['守冰人', '宫中弟子', '冰使', '长老', '宫主'],
      join: '玄冰宫的宫门只开一炷香。你走进去，门在你背后合拢时，没有声音。',
      joinEff: { SPR: 5, WIT: 1 }
    }
  };

  /* ---------------- 人物 ---------------- */
  // gender: m/f   faction: 所属势力（null = 散修）
  // roam: 会走动的人（散修、商队、海盗……），跨洲认识别人的概率高
  // kin: 亲族（互为亲族，不可相恋）
  // meet: 初见那一句
  const NPCS = {
    /* ---- 中州 · 大雍皇朝 ---- */
    ji_qingwu: {
      name: '姬清舞', gender: 'f', region: 'zhong', faction: 'dayong', title: '大雍长公主',
      kin: ['ji_mingzhao', 'ji_yuntang'],
      desc: '一身金线凤袍，说话比刀还利。她不修高，但背后站着一个王朝。',
      meet: '大雍长公主的车驾在街上被一个乞儿拦了。她掀帘子下来，蹲下身听完那孩子的话，才抬头看见你。她说：「你站那儿看了很久。」'
    },
    ji_mingzhao: {
      name: '姬明昭', gender: 'm', region: 'zhong', faction: 'dayong', title: '大雍太子',
      kin: ['ji_qingwu', 'ji_yuntang'],
      desc: '大雍的太子，笑起来很温和，眼里没有笑。他记性好得让人不安。',
      meet: '太子在东宫设宴，席间有人提起你。他抬眼看过来，只问了一句：「你图什么？」'
    },
    ji_yuntang: {
      name: '姬云棠', gender: 'f', region: 'zhong', faction: 'dayong', title: '大雍九公主',
      kin: ['ji_qingwu', 'ji_mingzhao'],
      tol: 1,
      desc: '九公主不爱宫里的规矩，翻墙出宫比翻书还熟。她管长公主叫「阿姐」，管太子叫「那个谁」。',
      meet: '宫墙上有个人影正往下吊，看见你，冲你比了个噤声的手势。落地之后她拍拍裙子：「就当没看见。」'
    },
    xiao_wang: {
      name: '萧望', gender: 'm', region: 'zhong', faction: 'dayong', title: '殿前都尉',
      kin: [],
      desc: '禁军统领，话很少，刀很快。他守的那道门，三百年没人硬闯成功。',
      meet: '宫门口查腰牌，你的腰牌过期了。都尉看了很久，最后把腰牌还给你：「下次别过期。」'
    },

    /* ---- 中州 · 太清宗 ---- */
    gu_changgeng: {
      name: '顾长庚', gender: 'm', region: 'zhong', faction: 'taiqing', title: '太清宗首徒',
      kin: [],
      desc: '一身道袍洗得发白，剑挂在腰间像挂着件旧外套。他很少说话，说了都算数。',
      meet: '太清宗首徒在山道上修一柄断剑。你从日出看到日落，他抬头问：「看会了吗？」你说没有。他说：「那就再看一天。」'
    },
    shen_qingzhu: {
      name: '沈青竹', gender: 'f', region: 'zhong', faction: 'taiqing', title: '太清宗真传',
      kin: [],
      desc: '清冷，话不多，剑比人还直。她跟顾长庚比过三十七次剑，输了三十七次。',
      meet: '一个女修在崖边练剑，剑风削掉了你半截袖子。她收了剑，很认真地道歉：「对不起，我没想到有人站在那儿。」'
    },
    xuan_qingzi: {
      name: '玄清子', gender: 'm', region: 'zhong', faction: 'taiqing', title: '太清宗掌门',
      kin: ['gu_changgeng'],
      desc: '一把年纪，一双眼睛还是亮的。他说太清宗最难的不是修剑，是收徒。',
      meet: '掌门在殿前扫落叶，扫得很慢。他看见你，把扫帚往边上一靠：「来都来了，帮我扫一半。」'
    },

    /* ---- 中州 · 合欢宗 ---- */
    su_lianyue: {
      name: '苏怜月', gender: 'f', region: 'zhong', faction: 'hehuan', title: '合欢宗圣女',
      kin: [],
      tol: 1,
      desc: '笑起来像春水漫过堤岸。她说双修不是要人，是要人身上的那点真火。',
      meet: '你在合欢宗外的桃林里迷了路。一个女子靠着树吃桃子，把核吐得很远，冲你笑：「新来的？跟着我走，别回头。」'
    },
    hua_xiangrong: {
      name: '花想容', gender: 'f', region: 'zhong', faction: 'hehuan', title: '合欢宗宗主',
      kin: [],
      desc: '合欢宗的宗主，看着不过三十岁。她说过一句很有名的话：我们不是不要脸，是不要命。',
      meet: '宗主在廊下拨琴，一曲终了才开口：「你身上有股没燃尽的火。可惜，太干净了。」'
    },
    liu_sanbian: {
      name: '柳三变', gender: 'm', region: 'zhong', faction: 'hehuan', title: '合欢宗长老',
      kin: [],
      desc: '嘴上没个正经，修为却是实打实的。他教弟子第一课：先学会活着。',
      meet: '一个中年男人拦住你，递来一只酒壶：「尝尝。放心，没下药——下了也不用怕，我这儿有解药。」'
    },

    /* ---- 中州 · 百合宗 ---- */
    bai_zhi: {
      name: '白芷', gender: 'f', region: 'zhong', faction: 'baihe', title: '百合宗大师姐',
      kin: ['bai_wei'],
      desc: '白衣，冷脸，一剑挑起半片落花。宗内弟子都怕她，也都偷偷看她。',
      meet: '白衣女子一剑挑起半片落花，花在半空停了一息才落下。她收剑看你：「男子走错门了。」你说明来意，她没再说话，只把路让开半步。'
    },
    bai_wei: {
      name: '白薇', gender: 'f', region: 'zhong', faction: 'baihe', title: '百合宗弟子',
      kin: ['bai_zhi'],
      desc: '大师姐的妹妹，性子软，剑却快。她总说姐姐太凶，自己却又学着姐姐的样子皱眉。',
      meet: '一个小姑娘在池边喂鱼，鱼食撒多了，水面翻成一团。她抬头看你，脸红得像害了病：「你别告诉我师姐。」'
    },
    yun_xiangyi: {
      name: '云想衣', gender: 'f', region: 'zhong', faction: 'baihe', title: '百合宗宗主',
      kin: [],
      desc: '百合宗的宗主，一生未出山门。她说这世上最难的不是断情，是承认自己有情。',
      meet: '宗主在花厅见你，隔着一道纱帘。「你若是来求道的，」她说，「先回答我：你怕不怕一个人过一辈子？」'
    },

    /* ---- 中州 · 万宝阁 ---- */
    qian_duoduo: {
      name: '钱朵朵', gender: 'f', region: 'zhong', faction: 'wanbao', title: '万宝阁少东家',
      kin: ['qian_tong'],
      tol: 1,
      desc: '算盘打得比剑快，笑起来眼睛弯成两枚铜钱。她算得清每一笔账，唯独算不清自己。',
      meet: '万宝阁的少东家堵在门口算账，算盘珠子响得像下雨。她抬眼扫你一下：「买什么？看一眼也收费。」'
    },
    qian_tong: {
      name: '钱通', gender: 'm', region: 'zhong', faction: 'wanbao', title: '万宝阁阁主',
      kin: ['qian_duoduo'],
      desc: '万宝阁的阁主，胖，和气，笑的时候眼睛看不见。他做生意从不用刀。',
      meet: '阁主亲自给你倒茶，茶很香。他说：「我这儿的规矩是，先谈价，再谈交情。」'
    },

    /* ---- 中州 · 太虚书院 ---- */
    xie_wujiu: {
      name: '谢无咎', gender: 'm', region: 'zhong', faction: 'shuyuan', title: '太虚书院山长',
      kin: ['lu_wenzhao'],
      desc: '书院的山长，一支笔能写字也能杀人。他教弟子：先想明白，再动手。',
      meet: '山长在院里晒书，风一吹，纸页满天都是。他一把按住你的肩：「别跑，先帮我捡书。」'
    },
    lu_wenzhao: {
      name: '陆文昭', gender: 'f', region: 'zhong', faction: 'shuyuan', title: '太虚书院讲书',
      kin: ['xie_wujiu'],
      desc: '书院最年轻的女先生，讲《问道》讲得满堂落泪。她说自己只是把话说清楚而已。',
      meet: '一个女先生拦住你，问：「你觉得修仙是为了什么？」你随口答了一句，她愣了半天，说：「你要不要来书院听听课？」'
    },

    /* ---- 中州 · 药王谷 ---- */
    sun_yaoer: {
      name: '孙药儿', gender: 'f', region: 'zhong', faction: 'yaowang', title: '药王谷少谷主',
      kin: [],
      desc: '背着一只比自己还大的药篓，见谁都先看气色。她说医者最难治的是不想活的人。',
      meet: '一个背药篓的姑娘抓过你的手腕就搭脉，皱起眉：「你这脉……熬夜熬的吧？不要命了？」'
    },

    /* ---- 东洲 ---- */
    chu_yunlan: {
      name: '楚云澜', gender: 'm', region: 'dong', faction: 'wanjian', title: '万剑门剑子',
      kin: ['chu_jinghong'],
      tol: 1,
      desc: '站在礁石上一天不挪窝，只为了让一柄剑认得海风。剑眉星目，话很少。',
      meet: '一个青年站在礁石上，一整天没挪窝。浪打上来三次，他三次都没动。你问他在做什么，他说：「等剑认海风。」'
    },
    chu_jinghong: {
      name: '楚惊鸿', gender: 'm', region: 'dong', faction: 'wanjian', title: '万剑门剑主',
      kin: ['chu_yunlan'],
      desc: '楚云澜的兄长，万剑门实际的掌剑人。他教弟弟的第一句话是：剑不许比人快。',
      meet: '剑主在教一群弟子站桩，被你打断，也不恼。他打量你：「站得比他们稳。你是哪儿来的？」'
    },
    hai_wuya: {
      name: '海无涯', gender: 'm', region: 'dong', faction: 'canglan', title: '沧澜海阁阁主',
      kin: [],
      desc: '在海上漂了四十年，晒成一截老木头。他说海阁的账本比海图重要。',
      meet: '码头上一个老头在数船，数到你就停了：「这条船不载闲人。你要上来，就得干活。」'
    },
    a_li: {
      name: '阿离', gender: 'f', region: 'dong', faction: null, roam: true, title: '海畔散修',
      kin: [],
      tol: 1,
      desc: '赤脚，裤脚卷到膝盖，捞海带的时候像在跟海打架。她说自己没名字，阿离是别人随口叫的。',
      meet: '海边有人在跟一条海带打架。她赢了，把海带举过头顶冲你喊：「今晚有汤喝！」'
    },
    luo_qinghuan: {
      name: '洛清欢', gender: 'f', region: 'dong', faction: 'penglai', title: '蓬莱岛主之女',
      kin: ['luo_changsheng'],
      desc: '蓬莱岛的小姐，一辈子没下过岛。她的世界是三百步见方的园子，和园子外那片够不着的海。',
      meet: '一个姑娘隔着岛边的护栏看你，问：「外面的海，是什么味道的？」你说咸。她笑了：「我猜也是。」'
    },
    luo_changsheng: {
      name: '洛长生', gender: 'm', region: 'dong', faction: 'penglai', title: '蓬莱岛主',
      kin: ['luo_qinghuan'],
      tol: 1,
      desc: '蓬莱岛主，三百年前上岛，再没走过。他说留下来不是因为不能走，是因为不想。',
      meet: '岛主在礁石上钓鱼，钓了一整天，桶是空的。他说：「钓的不是鱼。你坐。」'
    },
    qin_nu: {
      name: '秦怒', gender: 'm', region: 'dong', faction: 'nutao', roam: true, title: '怒涛会会首',
      kin: [],
      tol: 1,
      desc: '怒涛会的会首，一脸横肉，笑起来像要杀人。他分赃很匀，所以没人背叛他。',
      meet: '一伙水匪劫了你的船，头子却摆了桌酒：「东西我拿一半，剩下的你带走。交个朋友。」'
    },

    /* ---- 南疆 ---- */
    xue_wuhen: {
      name: '血无痕', gender: 'm', region: 'nan', faction: 'xuemo', title: '血魔教少主',
      kin: ['xue_luosha', 'xue_laozu'],
      tol: 1,
      desc: '在血池里泡了十九年，皮肤白得像纸。他的笑不吓人，不笑才吓人。',
      meet: '血池边坐着个白衣少年，正把一枚骨戒套回指上。他看见你，笑了：「你要不要试试池子的水温？」'
    },
    xue_luosha: {
      name: '血罗刹', gender: 'f', region: 'nan', faction: 'xuemo', title: '血魔教圣女',
      kin: ['xue_wuhen', 'xue_laozu'],
      desc: '血魔教的圣女，杀人不眨眼，护弟弟也不眨眼。她说血池里出来的人，只信自家人。',
      meet: '一个红衣女子拦在血池前，手里拎着半截剑：「教里不让外人进。你要进，就从我身上过去。」'
    },
    xue_laozu: {
      name: '血老祖', gender: 'm', region: 'nan', faction: 'xuemo', title: '血魔教教主',
      kin: ['xue_wuhen', 'xue_luosha'],
      desc: '血魔教教主，活了很久，久到自己都记不清多少岁。他关心的事只剩一件：下一个是谁。',
      meet: '教主坐在血池尽头，看不清脸。他的声音从四周传来：「走近点，让我看看你身上有几斤血。」'
    },
    gu_po: {
      name: '蛊婆', gender: 'f', region: 'nan', faction: 'wangu', title: '万蛊门长老',
      kin: ['a_man'],
      desc: '头发里养着三只蛊，说话的时候总有一只在她耳后动。她说：「虫比人老实。」',
      meet: '蛊婆婆抓了一把虫塞进你手里：「握一天，活下来的那只归你。」一天之后，你手心只剩一只很小的黑虫，正在打哈欠。'
    },
    a_man: {
      name: '阿蛮', gender: 'm', region: 'nan', faction: 'wangu', title: '万蛊门蛊童',
      kin: ['gu_po'],
      desc: '蛊婆的孙子，不会说话，只会跟虫子说话。他养的蛊从不咬人，只咬欺负他的人。',
      meet: '一个小孩蹲在门口跟一条蜈蚣说话，见你来了，把蜈蚣往袖子里一塞，冲你咧开嘴笑。'
    },
    chi_xiao: {
      name: '赤霄', gender: 'm', region: 'nan', faction: 'fentian', title: '焚天谷谷主',
      kin: [],
      desc: '焚天谷主，赤膊打铁打了六十年。他说剑和人一样，淬过火才知道哪边脆。',
      meet: '一个浑身是汗的汉子在打铁，火光照得他半边脸红。他扔给你一把锤子：「试着敲三下，敲得匀，我收你。」'
    },
    you_mingzi: {
      name: '幽冥子', gender: 'm', region: 'nan', faction: 'yinluo', title: '阴罗殿殿主',
      kin: [],
      desc: '阴罗殿主，脸白得不正常，说话声音像从很远的地方传来。殿里的灯，他一盏都没熄过。',
      meet: '殿里很暗，只有九百盏灯。最里面有人开口：「你身上带了活人的味道。很久没闻到了。」'
    },

    /* ---- 西漠 ---- */
    kong_chen: {
      name: '空尘', gender: 'm', region: 'xi', faction: 'xumi', roam: true, title: '须弥寺行脚僧',
      kin: ['kong_wen'],
      tol: 1,
      desc: '背着一只破钵走遍西漠，鞋底磨穿了三次。他问人最多的一句话是：「你饿不饿？」',
      meet: '一个破钵伸到你面前。你抬头，看见个晒得黝黑的年轻僧人，他问：「你饿不饿？」'
    },
    kong_wen: {
      name: '空闻', gender: 'm', region: 'xi', faction: 'xumi', title: '须弥寺首座',
      kin: ['kong_chen'],
      desc: '须弥寺首座，讲经讲了四十年，声音很沉。他说师弟空尘比他有佛性，只是不肯留下来。',
      meet: '首座在沙里写字，写完就抹掉。他问你：「你看这三个字，是写过还是没写过？」'
    },
    bai_gu_zhen: {
      name: '白骨真君', gender: 'm', region: 'xi', faction: 'baigu', title: '白骨道之主',
      kin: [],
      desc: '坐在一张用脊骨拼成的椅子上，指节敲着扶手。他说：「死人比活人讲道理。」',
      meet: '白骨真君坐在一把用脊骨拼成的椅子上，敲着扶手看你：「活人。坐。别怕，我这儿死人比活人讲道理。」'
    },
    lang_ya: {
      name: '狼牙', gender: 'm', region: 'xi', faction: 'tianlang', roam: true, title: '天狼沙盗头目',
      kin: [],
      desc: '天狼沙盗的头子，牙是尖的，笑起来像狼。他不抢空车，也不杀求饶的人。',
      meet: '沙丘后面冲出一队骑手，把你围在中间。头子勒住马，看了你半天：「你一个人？胆子不小。」'
    },
    a_limu: {
      name: '阿里木', gender: 'm', region: 'xi', faction: 'shahai', roam: true, title: '沙海商会大掌柜',
      kin: [],
      desc: '跑了一辈子沙海的驼队掌柜，会七种话，五种方言里都带脏字。他说商队靠的是水，不是刀。',
      meet: '一个裹着白布的大胡子拦住你，比划了半天，掏出一张水囊：「买不买？新打的。」'
    },

    /* ---- 北荒 ---- */
    ao_xue: {
      name: '敖雪', gender: 'f', region: 'bei', faction: 'tianyao', title: '天妖宫公主',
      kin: ['ao_cang', 'qing_ji'],
      tol: 1,
      desc: '一条白龙化的人形，生气的时候瞳孔会竖起来。她看人族的目光，像在看一种很旧的动物。',
      meet: '冰原上蹲着一只白狐，看你走近，忽然化成个少女，瞳孔竖起来：「人族的味道。真旧。」'
    },
    ao_cang: {
      name: '敖苍', gender: 'm', region: 'bei', faction: 'tianyao', title: '天妖宫妖王',
      kin: ['ao_xue', 'qing_ji'],
      desc: '天妖宫的老龙王，睡一觉就是百年。他不在乎人族，只在乎女儿什么时候肯回宫。',
      meet: '整座冰宫都在震，因为龙王醒了。他低头看你，鼻息像一阵风：「你身上有我女儿的气味。」'
    },
    qing_ji: {
      name: '青姬', gender: 'f', region: 'bei', faction: 'tianyao', title: '天妖宫宫主亲卫',
      kin: ['ao_xue', 'ao_cang'],
      desc: '一条青蛇修成的女子，从不离敖雪左右。她说话很轻，像在耳边。',
      meet: '一个青衣女子不知何时站在你身后：「公主让我来问你，你怕不怕蛇。」'
    },
    shi_jian: {
      name: '石涧', gender: 'm', region: 'bei', faction: 'hanyuan', title: '寒渊守冢人',
      kin: [],
      desc: '在冰下守了三百年剑冢，胡子上挂着霜。他说到第七十年就不冷了，只是也没再热过。',
      meet: '冰下的剑冢前坐着个胡子上挂霜的老人。他睁眼看了你一会儿：「你不是来取剑的。你是来找人的吧。」'
    },
    bai_ya: {
      name: '白牙', gender: 'm', region: 'bei', faction: 'xueyuan', roam: true, title: '雪原狼骑狼主',
      kin: [],
      desc: '雪原狼骑的狼主，一头白发，身边总卧着一匹老狼。他说狼不认主人，只认一起活下来的。',
      meet: '暴雪里有人在等你。他身边卧着一匹狼，狼先看见你，他没回头，只说了句：「跟上来。」'
    },
    bing_li: {
      name: '冰璃', gender: 'f', region: 'bei', faction: 'xuanbing', title: '玄冰宫宫主',
      kin: [],
      desc: '玄冰宫主，肤色像冰，声音像碎冰。她在宫里待了两百年，只出过一次门。',
      meet: '宫门里的寒气比外面更重。一个女子站在冰柱之间，指尖停了片雪花：「你来得正好。这朵，快化了。」'
    },
    /* ---- 补：各洲女修 ---- */
    su_wan: {
      name: '苏婉', gender: 'f', region: 'zhong', faction: 'taiqing', title: '太清宗戒律长老',
      tol: 1,
      desc: '太清宗管戒律的那位。她自己守规矩，却从不拿规矩去量别人，弟子们怕她，也更信她。',
      meet: '你在戒律堂外跪了一夜。天亮时她推门出来，先递给你一碗热粥，才问你犯了哪一条。'
    },
    li_wan: {
      name: '李纨', gender: 'f', region: 'zhong', faction: 'shuyuan', title: '书院女夫子',
      desc: '书院里教经义的女夫子，说话很慢，一句话能让人想三年。她说她这辈子只后悔过一件事，但从不说是什么。',
      meet: '书院的老槐树下，她正在给学生讲「道」字。讲完抬头，正看见你站在墙外听。'
    },
    shen_youwei: {
      name: '沈幼微', gender: 'f', region: 'zhong', faction: 'wanbao', title: '万宝阁女掌柜',
      tol: 1,
      desc: '万宝阁分号的女掌柜，算盘打得比剑快。她说做生意和修行一样，急不得，也停不得。',
      meet: '你拿一样东西去当，她看了三眼就报了价，那价钱正好是你心里想的数。你抬头，她正笑。'
    },
    bai_lu: {
      name: '白鹭', gender: 'f', region: 'dong', faction: 'penglai', title: '蓬莱岛女修',
      desc: '从蓬莱来的女修，一身白，说话带着海风的调子。她说岛上的人都活得很久，久到忘了自己多少岁。',
      meet: '渡口的船要开了，她提着裙角跑过来，回头冲你喊：「上不上？不上我可走了。」'
    },
    jiang_wan: {
      name: '姜晚', gender: 'f', region: 'dong', faction: 'canglan', title: '沧澜海阁女掌事',
      desc: '海阁里管账的女掌事，一年有半年在船上。她说海上的账最难算，因为浪不算。',
      meet: '你在海阁的廊下躲雨，她抱着一摞账本过来，把最上面那本递给你：「拿着，帮我挡雨。」'
    },
    zhu_sha: {
      name: '朱砂', gender: 'f', region: 'nan', faction: 'wangu', title: '万蛊门蛊女',
      desc: '万蛊门的蛊女，手腕上盘着一条红线似的小虫。她说那不是蛊，是她的妹妹。',
      meet: '雨林里你踩空了，往下掉的时候有人拽住你的衣领。是个姑娘，手腕上一条红线动了动。'
    },
    a_xiuluo: {
      name: '阿修罗', gender: 'f', region: 'nan', faction: 'yinluo', title: '阴罗殿殿主',
      tol: 1,
      desc: '阴罗殿的殿主，笑起来很好看，杀人的时候也笑。她说这世上没有什么是一定要守的，除了她自己愿意守的。',
      meet: '殿里点着一百盏灯。她坐在最里面那盏下面，抬眼看你：「你走进来的时候，灯灭了一盏。」'
    },
    sha_ji: {
      name: '沙姬', gender: 'f', region: 'xi', faction: 'shahai', title: '沙海盗魁',
      desc: '沙海里带队的女盗魁，一个人能压住三十个汉子。她说沙漠里没有规矩，只有水和命。',
      meet: '商队被围了。领头的女人从骆驼上跳下来，刀往地上一插：「东西留下，人走。谁不服，先问我的刀。」'
    },
    yue_ya: {
      name: '月牙', gender: 'f', region: 'xi', faction: 'tianlang', title: '天狼部女祭司',
      desc: '天狼部的女祭司，脸上画着月牙。她替部族问天，问了很多年，天一次也没答过。',
      meet: '篝火边她正在跳一种很慢的舞。跳完走到你面前，把一枚骨哨挂在你脖子上，什么也没说。'
    },
    xue_jian: {
      name: '雪见', gender: 'f', region: 'bei', faction: 'xueyuan', title: '雪原女猎手',
      desc: '雪原上的女猎手，一个人住在一间冰屋里。她说雪停的时候最冷，因为那时候什么都听得见。',
      meet: '你在雪里迷了路，快要睡过去的时候，有人用靴子踢了踢你的脸：「起来，躺下就死了。」'
    },
    shuang_jian: {
      name: '霜见', gender: 'f', region: 'bei', faction: 'xuanbing', title: '玄冰宫二宫主',
      tol: 1,
      desc: '玄冰宫的二宫主，比她姐姐冰璃话多，也比她姐姐会看人。她说人心是暖的，只是冻久了就不肯承认。',
      meet: '冰阶上她在等你，手里捧着一盏热的茶。「姐姐让我来问你一句话，」她说，「不过我打算先不问。」'
    },
    qiu_shui: {
      name: '秋水', gender: 'f', region: 'zhong', faction: 'hehuan', title: '合欢宗左使',
      tol: 1,
      desc: '合欢宗的左使，最会看人心里那点没说出口的东西。她说喜欢一个人不难，难的是让人也喜欢自己。',
      meet: '她在廊下替人梳头，梳到一半停下来，从镜子里看你：「你站了有一刻了，要不要坐下？」'
    },

    /* ---- 再补：各宗女修（凑到男女 1:2） ---- */
    gu_qingluo: {
      name: '顾青萝', gender: 'f', region: 'zhong', faction: 'taiqing', title: '太清宗女剑修',
      desc: '太清宗这一代最快的剑。她话很少，一天说不了十句，其中九句是「再来」。',
      meet: '演武场空了半边，只有一个人还在劈。她停下来，把剑扔给你：「你试试，三招之内碰到我，我请你喝酒。」'
    },
    lu_zhaohua: {
      name: '陆昭华', gender: 'f', region: 'zhong', faction: 'dayong', title: '大雍女将军',
      tol: 1,
      desc: '大雍唯一的女将军，守北门十七年。她说守城门比守心容易，城门不会自己开。',
      meet: '城门下她在点兵。看见你，头也没抬：「会写字吗？会就去那边把名字记上，不会就滚。」'
    },
    shen_fuyi: {
      name: '沈拂衣', gender: 'f', region: 'zhong', faction: 'hehuan', title: '合欢宗弟子',
      desc: '合欢宗的弟子，笑起来眼角有一点钩子。她说宗里的功法不是采补，是「让人愿意」。',
      meet: '她在灯下摆弄一枚小瓶子，抬头看你，把瓶子推过来：「闻闻。你要是闻了还想留下，那这事就好办了。」'
    },
    su_zhi: {
      name: '苏芷', gender: 'f', region: 'zhong', faction: 'yaowang', title: '药王谷女医',
      desc: '药王谷的女医，手很稳，心很软。她说自己救不了所有人，但每一个交到她手上的，她都要救到底。',
      meet: '药庐里全是苦味。她正低头给一个人缝合，头也不抬地说：「站着别动，等我。你这血，流得不算多。」'
    },
    bai_tang: {
      name: '白棠', gender: 'f', region: 'zhong', faction: 'baihe', title: '百合宗小师妹',
      desc: '百合宗最年轻的一个，还不太会藏心事。师姐们都说她太软，她说软一点有什么不好。',
      meet: '她在溪边洗衣服，看见你，手一抖，衣服飘走了。捞回来之后她红着脸解释：「刚才不是看见你才抖的。」'
    },
    yun_niang: {
      name: '云娘', gender: 'f', region: 'zhong', faction: 'wanbao', title: '万宝阁拍卖师',
      desc: '万宝阁的拍卖师，一张嘴能让石头卖成玉。她说这世上没有卖不出的东西，只有说不清的好。',
      meet: '拍卖台上她敲下第三槌，抬头扫了一圈，目光在你身上多停了一瞬：「这位道友，好像一直没出价。」'
    },
    liu_ruyan: {
      name: '柳如烟', gender: 'f', region: 'zhong', faction: 'shuyuan', title: '书院藏书阁主',
      tol: 1,
      desc: '书院藏书阁的主事，一辈子没出过中州。她说书里的路比外面长，她走不完。',
      meet: '藏书阁的书架高到看不见顶。她从梯子上探出头来：「你踩着我刚整理的那摞书了。往左半步。」'
    },
    jiang_xue: {
      name: '江雪', gender: 'f', region: 'dong', faction: 'wanjian', title: '万剑门女剑修',
      desc: '万剑门的女剑修，剑名「一夜」。她说取这个名字是因为她只练了一夜，练了二十年。',
      meet: '她坐在崖边，把剑横在膝上磨。「你看我做什么，」她说，「看剑。」'
    },
    su_lu: {
      name: '苏鹭', gender: 'f', region: 'dong', faction: 'canglan', title: '沧澜海阁女修',
      desc: '海阁里跑船的，一年到头晒得黑。她说海上没有规矩，只有风向。',
      meet: '甲板上她在收网，网里一尾鱼都没有。她抬头看你：「上来做什么？这船不载闲人。要上来，就得干活。」'
    },
    cai_wei: {
      name: '采薇', gender: 'f', region: 'dong', faction: 'penglai', title: '蓬莱侍药女',
      desc: '蓬莱岛上侍药的姑娘，说话轻，走路也轻。她说岛上的人都很好，就是太寂寞了。',
      meet: '她在药圃里采花，一身白。看见你，她把手里那朵递过来：「这个能安神。你脸色不太好。」'
    },
    hong_xiu: {
      name: '红袖', gender: 'f', region: 'dong', faction: 'nutao', title: '怒涛岛女海盗',
      tol: 1,
      desc: '怒涛岛的女海盗，刀口上舔血十年。她说海上的人不讲道理，只讲谁先动手。',
      meet: '船头插着一把断刀。她坐在刀上啃果子，看见你，把果子核吐进海里：「你是来投奔的，还是来送死的？」'
    },
    a_yue: {
      name: '阿月', gender: 'f', region: 'nan', faction: 'wangu', title: '万蛊门弟子',
      desc: '蛊婆带大的孩子，跟虫子一起长大。她说虫子比人诚实，饿了就咬，不装。',
      meet: '竹楼下面全是罐子。她从罐子里挑出一条青色的，放在手心：「你怕不怕？怕就往后站半步。」'
    },
    ye_tan: {
      name: '夜昙', gender: 'f', region: 'nan', faction: 'yinluo', title: '阴罗殿灯使',
      desc: '阴罗殿点灯的人，一年只笑一次。她说灯灭的时候人不死，只是换了个地方亮。',
      meet: '殿里一百盏灯，她正在一盏一盏地点。点到你面前那盏，她停了一下：「这盏亮了三十年了，今天该换人点。」'
    },
    chi_hu: {
      name: '赤狐', gender: 'f', region: 'nan', faction: 'fentian', title: '焚天教圣女',
      desc: '焚天教的圣女，脾气跟教名一样。她说这世上只有两件事不能忍：被小看，和被可怜。',
      meet: '祭坛的火烧到半夜。她站在火里回头看你：「上来啊。你不是想看焚天教在烧什么吗？」'
    },
    gu_niang: {
      name: '骨娘', gender: 'f', region: 'nan', faction: 'xuemo', title: '血魔教骨使',
      desc: '血魔教里管骨的那一位。她身上挂着三十七枚指骨，每一枚都有名字。',
      meet: '血池边上，她正把一枚指骨串进链子。听见脚步声，她抬头：「你的骨头不错。放心，我只是看看。」'
    },
    sha_zao: {
      name: '沙枣', gender: 'f', region: 'xi', faction: 'shahai', title: '沙海商队女管事',
      desc: '跑沙海的商队管事，认得每一条沙脊。她说沙漠不会骗人，骗人的是沙子底下的东西。',
      meet: '驼铃响了一路。她在队尾清点货物，抬头看你：「跟着走就跟着走，别掉队。掉队的我不回去找。」'
    },
    a_yang: {
      name: '阿羊', gender: 'f', region: 'xi', faction: 'tianlang', title: '天狼部牧女',
      desc: '天狼部放羊的姑娘，一个人管三百头羊。她说羊比人好，羊认路。',
      meet: '你在一片荒草里走岔了路。一个姑娘远远吹了声口哨，羊群围过来，把路让了出来。「跟羊走，」她说。'
    },
    jing_shui: {
      name: '静水', gender: 'f', region: 'xi', faction: 'xumi', title: '须弥寺比丘尼',
      tol: 1,
      desc: '须弥寺的比丘尼，说话很轻。她说寺里的人都想渡人，她只想渡自己，渡了三十年还没渡过去。',
      meet: '寺门口的石阶上有个人在扫落叶。她扫到你脚边，把扫帚一停：「施主，你身上有血味。进来喝碗水吧。」'
    },
    xue_ni: {
      name: '雪猊', gender: 'f', region: 'bei', faction: 'xueyuan', title: '雪原部女先知',
      desc: '雪原部的先知，眼睛是灰的，看东西不用光。她说她看见了你的死期，但不会告诉你。',
      meet: '帐子里烧着一盆火。她背对着你，忽然说：「你从南边来。你身上有三个人没走。」'
    },
    bing_xiao: {
      name: '冰绡', gender: 'f', region: 'bei', faction: 'xuanbing', title: '玄冰宫剑侍',
      desc: '玄冰宫的剑侍，守着一道谁也过不去的冰阶。她说她守的不是路，是一个约。',
      meet: '冰阶上一个人也没有。走到半途，一道剑光横过来：「退回去。」剑的主人比你矮半个头，眼睛很亮。'
    }
  };

  /* ---------------- 关系等级 ---------------- */
  const REL_STAGE = {
    none: '陌路',
    know: '相识',
    friend: '莫逆',
    enemy: '仇敌',
    lover: '情愫',
    spouse: '道侣'
  };

  const RANK_NAME = ['门人', '弟子', '真传', '长老', '宗主'];

  function alignOf(fid) {
    const f = FACTIONS[fid];
    return f ? (ALIGN[f.kind] || 'neutral') : 'neutral';
  }

  function isKin(a, b) {
    const A = NPCS[a];
    if (!A || !A.kin) return false;
    return A.kin.indexOf(b) >= 0 || (NPCS[b] && NPCS[b].kin && NPCS[b].kin.indexOf(a) >= 0);
  }

  const WORLD = { GENDERS, REGIONS, FACTIONS, NPCS, REL_STAGE, RANK_NAME, ALIGN, alignOf, isKin };

  if (g.DATA) Object.assign(g.DATA, WORLD);
  else g.WORLD = WORLD;
  if (typeof module !== 'undefined') module.exports = WORLD;
})(typeof window !== 'undefined' ? window : globalThis);
