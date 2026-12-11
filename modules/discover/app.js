/* ============================================================
   山城图鉴 · Discover -- 模块脚本
   数据 / 检索 / 筛选 / 排序 / 收藏 / 详情 / 加入行程联动
   ============================================================ */
(function () {
  'use strict';

  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ============================================================
     0. 高度同步
     ============================================================ */
  function reportHeight() {
    try {
      var h = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
      parent.postMessage({ type: 'lab:height', height: h }, '*');
    } catch (e) {}
  }
  window.addEventListener('message', function (e) {
    if (e.data && e.data.type === 'lab:requestHeight') reportHeight();
  });
  window.addEventListener('load', function () {
    reportHeight(); setTimeout(reportHeight, 260); setTimeout(reportHeight, 900);
  });
  window.addEventListener('resize', debounce(reportHeight, 160));

  /* ============================================================
     0.5 跨模块导航（iframe 内交给主控页；独立打开时直接跳转）
     ============================================================ */
  var MOD_PATHS = {
    discover: '../discover/index.html',
    planner:  '../planner/index.html',
    interact: '../interact/index.html'
  };

  function inIframe() {
    try { return !!(window.top && window.top !== window); }
    catch (e) { return true; }
  }

  function gotoModule(key) {
    if (inIframe()) {
      try { parent.postMessage({ type: 'nav:module', key: key }, '*'); return; }
      catch (e) { /* 继续走跳转兜底 */ }
    }
    if (MOD_PATHS[key]) location.href = MOD_PATHS[key];
  }

  /* 顶部「模块切换」链接 */
  document.addEventListener('click', function (e) {
    var link = e.target.closest('[data-mod]');
    if (!link) return;
    e.preventDefault();
    gotoModule(link.getAttribute('data-mod'));
  });

  /* 模块内锚点：在 iframe 中时通知主控页把「体验中心」滚入视野 */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a || a.hasAttribute('data-mod') || !inIframe()) return;
    try { parent.postMessage({ type: 'lab:anchor' }, '*'); } catch (err) {}
  });

  /* ============================================================
     1. 数据(19 条 · 13 景点 + 6 美食)
     ============================================================ */
  var DATA = [
    {
      id: 'hongyadong', name: '洪崖洞民俗风貌区', cat: '网红打卡', district: '渝中区',
      price: 0, hours: '1.5-2 小时', rating: 4.8, hot: 99,
      best: '18:30-21:00(亮灯后)', season: '四季皆宜',
      icon: '../../modules/discover/卡片图片/洪崖洞.jpg', h1: '#e2542f', h2: '#7b2038',
      desc: '依山就势的吊脚楼群,沿嘉陵江崖壁层叠而上。夜幕降临后灯火通明,被网友称为"现实版千与千寻"。',
      transport: '地铁 1 / 6 号线小什字站 8 号出口,步行约 10 分钟;2号线：临江门站下车，步行约10分钟到11层入口。',
      tip: '节假日人流量极大,建议工作日傍晚前往。免费进入,但楼内商铺与电梯收费,看夜景走外侧江边栈道视野最好。'
    },
    {
      id: 'jiefangbei', name: '解放碑步行街', cat: '城市地标', district: '渝中区',
      price: 0, hours: '1-2 小时', rating: 4.6, hot: 94,
      best: '全天 · 夜景尤佳', season: '四季皆宜',
      icon: '../../modules/discover/卡片图片/解放碑.jpg', h1: '#c2452c', h2: '#5c2a4a',
      desc: '全称"抗战胜利纪功碑",是重庆的城市客厅与商圈核心,也是西部第一条步行街。',
      transport: '地铁 1 / 2 号线较场口站或临江门站,步行 5 分钟。',
      tip: '周边八一路好吃街人多价高,往支路走两百米性价比更好。纪念碑本体很小,别抱着看"大建筑"的期待。'
    },
    {
      id: 'ciqikou', name: '磁器口古镇', cat: '人文历史', district: '沙坪坝区',
      price: 0, hours: '2-3 小时', rating: 4.5, hot: 92,
      best: '09:00-11:00(避开人流)', season: '春秋最佳',
      icon: '../../modules/discover/卡片图片/磁器口.jpg', h1: '#c9662c', h2: '#7a3b21',
      desc: '始建于宋代的千年古镇,原名龙隐镇。青石板路两旁是茶馆、手作与小吃,嘉陵江码头文化在此留存。',
      transport: '地铁 1 号线磁器口站 1 号出口,步行约 10 分钟。',
      tip: '主街商业化较重,想看原味古镇往横街与后街走。陈麻花排队很长,认准正规门面,散装称重注意看秤。'
    },
    {
      id: 'changjiangsuodao', name: '长江索道', cat: '网红打卡', district: '渝中区',
      price: 30, hours: '30 分钟', rating: 4.6, hot: 95,
      best: '17:30-19:00(日落时分)', season: '四季皆宜',
      icon: '../../modules/discover/卡片图片/长江索道.jpg', h1: '#2c79b8', h2: '#1c3c6e',
      desc: '1987 年建成通车,被称为"万里长江第一条空中走廊"。横跨长江,脚下是两江与渝中半岛天际线。',
      transport: '北站:地铁 1 号线小什字站;南站:地铁环线上新街站。',
      tip: '单程体验即可,往返要重新排队。工作日下午排队约 20 分钟,节假日可能 1 小时以上。购票建议线上预约。'
    },
    {
      id: 'liziba', name: '李子坝轻轨穿楼', cat: '网红打卡', district: '渝中区',
      price: 0, hours: '30-40 分钟', rating: 4.4, hot: 97,
      best: '全天', season: '四季皆宜',
      icon: '../../modules/discover/卡片图片/李子坝轻轨穿楼.jpg', h1: '#e0742c', h2: '#8c3320',
      desc: '轻轨 2 号线列车从居民楼 6-8 层穿行而过,是重庆 8D 魔幻立体交通最具代表性的一幕。',
      transport: '轻轨 2 号线李子坝站下车;或在观景平台(佛图关侧)拍摄全景。',
      tip: '观景平台在马路对面,拍"列车进楼"要掐点等下一班车。楼内是普通居民楼,请勿进入打扰住户。'
    },
    {
      id: 'wulong', name: '武隆天生三桥', cat: '自然风光', district: '武隆区',
      price: 135, hours: '4-5 小时', rating: 4.9, hot: 90,
      best: '08:30 前入园', season: '4-6 月 / 9-11 月',
      icon: '../../modules/discover/卡片图片/武隆天生三桥.png', h1: '#2d8a6e', h2: '#175c4a',
      desc: '世界自然遗产,亚洲最大的天生桥群。三座天然石拱桥横跨峡谷,是《满城尽带黄金甲》与《变形金刚 4》取景地。',
      transport: '重庆北站乘动车至武隆站(约 2 小时),再转景区直通车约 40 分钟。',
      tip: '全程下坡台阶多,膝盖不好的朋友可乘景区电梯(自费)。山上温差大,带件外套。建议与仙女山、龙水峡地缝联游一整天。'
    },
    {
      id: 'dazu', name: '大足石刻', cat: '人文历史', district: '大足区',
      price: 115, hours: '3-4 小时', rating: 4.9, hot: 85,
      best: '09:00-12:00', season: '春秋最佳',
      icon: '../../modules/discover/卡片图片/大足石刻.jpg', h1: '#8c6b3f', h2: '#4b3620',
      desc: '世界文化遗产,中国石窟艺术的晚期丰碑。宝顶山与北山两处造像群,唐宋时期雕刻,工艺极为精美。',
      transport: '重庆陈家坪 / 龙头寺汽车站乘大巴至大足,约 2 小时;再转公交至景区。',
      tip: '重点看宝顶山,北山可选。请讲解员或租电子导览,否则很难看懂造像背后的故事。景区内步行较多,穿舒适鞋。'
    },
    {
      id: 'shanchengbudao', name: '山城第三步道', cat: '城市地标', district: '渝中区',
      price: 0, hours: '2 小时', rating: 4.7, hot: 80,
      best: '08:00-10:00 / 16:00 后', season: '秋冬(能见度高)',
      icon: '../../modules/discover/卡片图片/山城第三步道.jpg', h1: '#4b7c5c', h2: '#264a38',
      desc: '沿崖壁修建的悬空栈道,串起老城墙、吊脚楼与市井街巷,是体验老重庆市井气息的最好方式。',
      transport: '地铁 1 / 2 号线较场口站,从中兴路入口进入。',
      tip: '全程有上下坡,建议自上往下走省力。部分路段较窄,注意避让行人。傍晚可在栈道上看江对岸灯火。'
    },
    {
      id: 'elincer', name: '鹅岭贰厂文创公园', cat: '网红打卡', district: '渝中区',
      price: 0, hours: '1.5-2 小时', rating: 4.4, hot: 82,
      best: '14:00-18:00', season: '四季皆宜',
      icon: '../../modules/discover/卡片图片/鹅岭贰厂文创公园.jpg', h1: '#b8496c', h2: '#6c2347',
      desc: '由民国中央印钞厂旧址改造而成的文创园区,是电影《从你的全世界路过》取景地,天台可俯瞰两江。',
      transport: '地铁 1 号线鹅岭站 1 号出口,步行约 15 分钟(上坡)。',
      tip: '天台观景需消费进入,晴天视野绝佳。园区不大,逛 1-2 小时足够,可与李子坝串联成半日线路。'
    },
    {
      id: 'nanshanyike', name: '南山一棵树观景台', cat: '自然风光', district: '南岸区',
      price: 30, hours: '1.5 小时', rating: 4.7, hot: 88,
      best: '19:30-21:00(夜景)', season: '秋冬(雾少)',
      icon: '../../modules/discover/卡片图片/南山一棵树.jpg', h1: '#2c3f7c', h2: '#141c46',
      desc: '俯瞰渝中半岛夜景的最佳机位之一,万家灯火沿江铺开,是拍重庆夜景的经典位置。',
      transport: '乘公交 384 路至南山站;或从南坪打车约 20 分钟。',
      tip: '看夜景受天气影响极大,雾天与阴天不建议前往。山上温度低 2-3°C,记得加衣。周末下山打车难,可提前约车。'
    },
    {
      id: 'chaotianmen', name: '朝天门广场 · 两江交汇', cat: '城市地标', district: '渝中区',
      price: 0, hours: '1 小时', rating: 4.3, hot: 86,
      best: '17:00-19:00', season: '7-9 月(汛期交汇明显)',
      icon: '../../modules/discover/卡片图片/朝天门.jpg', h1: '#2c79a8', h2: '#17406c',
      desc: '长江与嘉陵江在此交汇,一清一浊泾渭分明。古时是重庆最重要的码头,如今是来福士与朝天门广场所在。',
      transport: '地铁 1 / 6 号线小什字站,步行约 12 分钟。',
      tip: '想看"两江分界线"要选汛期、江水含沙量差异大的时候。江边风大,夏天暴晒,注意防晒补水。'
    },
    {
      id: 'sanxia', name: '重庆中国三峡博物馆', cat: '人文历史', district: '渝中区',
      price: 0, hours: '2 小时', rating: 4.8, hot: 72,
      best: '09:30-11:30', season: '四季皆宜',
      icon: '../../modules/discover/卡片图片/重庆中国三峡博物馆.jpg', h1: '#7a6248', h2: '#3d3122',
      desc: '全面展示巴渝文化、三峡文明与抗战历史的国家一级博物馆,馆藏丰富,是了解重庆的最佳窗口。',
      transport: '地铁 2 号线曾家岩站,与人民大礼堂隔街相望。',
      tip: '需提前在官方公众号预约,周一闭馆。四层展厅走完约 2 小时,重点看"壮丽三峡"与"巴渝文化"。免费寄存行李。'
    },
    {
      id:'longmenhao', name:'龙门浩·下浩里', cat:'网红打卡', district:'南岸区',
      price:0, hours:'1-2 小时', rating:4.5, hot:75,
      best:'晚上', season:'四季皆宜',
      icon:'../../modules/discover/卡片图片/龙门浩下浩里.png', h1:'#c28c6c', h2:'#7a4c38',
      desc:'下浩里是百年老街，临近南滨路，面向长江，背向南山，与渝中胜景隔江相望，是重庆三大吊脚楼的集中区之一。',
      transport:'地铁 6 号线南坪站，步行约 15 分钟；或乘公交 384 路至下浩里站。',
      tip:'夜晚灯光亮起时，江边景色迷人。街区内有不少特色小店和餐饮，可顺道体验。'
    },
    /* ---------- 美食 ---------- */
    {
      id: 'huoguo', name: '重庆火锅', cat: '美食',district: '全市',
      price: 90, hours: '1.5 小时', rating: 4.9, hot: 100,
      best: '18:00-21:00', season: '四季皆宜 · 冬季尤佳',
      icon: '../../modules/discover/卡片图片/重庆火锅.jpg', h1: '#c92c1c', h2: '#6c1410',
      desc: '重庆的城市名片。牛油锅底配九宫格,麻辣鲜香。毛肚七上八下、鸭肠提三下,是本地人公认的标准吃法。',
      transport: '渝中区解放碑、南岸区南山、沙坪坝区均有大量老店分布。',
      tip: '点微辣也要有心理准备,重庆的"微辣"对外地人偏重。可要求"鸳鸯锅"过渡。油碟用香油+蒜泥解辣,不要加醋。'
    },
    {
      id: 'xiaomian', name: '重庆小面', cat: '美食', district: '全市',
      price: 15, hours: '20 分钟', rating: 4.8, hot: 98,
      best: '07:00-10:00(早餐)', season: '四季皆宜',
      icon: '../../modules/discover/卡片图片/重庆小面.jpg', h1: '#d98c28', h2: '#8c4c14',
      desc: '重庆人的早餐灵魂。碱水面配十几种调料,一碗下去麻辣鲜香俱全,"二两小面"是最地道的点单方式。',
      transport: '街边任意一家排队的小店基本不会踩雷,渝中区花市豌杂面较有名。',
      tip: '本地人点单术语:"二两、提黄(偏硬)、多青(多菜)、重辣"。怕辣可以要"清汤"或"微辣",但清汤就少了灵魂。'
    },
    {
      id: 'suanlafen', name: '重庆酸辣粉', cat: '美食', district: '全市',
      price: 12, hours: '15 分钟', rating: 4.5, hot: 88,
      best: '下午茶时段', season: '四季皆宜',
      icon: '../../modules/discover/卡片图片/酸辣粉.jpeg', h1: '#c9452c', h2: '#7a2318',
      desc: '红薯粉条爽滑筋道,酸辣汤底开胃解馋。好又来酸辣粉是游客最熟悉的连锁品牌。',
      transport: '解放碑八一路好吃街、磁器口古镇均有分布。',
      tip: '酸辣粉当小吃尝鲜即可,一份量不大。八一路排队很长,价格偏游客价,往支路找小店更划算。'
    },
    {
      id: 'kaoyu', name: '万州烤鱼', cat: '美食', district: '全市',
      price: 65, hours: '1.5 小时', rating: 4.6, hot: 84,
      best: '晚餐时段', season: '四季皆宜',
      icon: '../../modules/discover/卡片图片/万州烤鱼.png', h1: '#c2622c', h2: '#713318',
      desc: '先烤后炖,鱼皮焦香、鱼肉嫩滑,配上豆芽、藕片与魔芋,麻辣或泡椒口味各有拥趸。',
      transport: '渝中区、江北区均有多家老字号烤鱼店。',
      tip: '两人一条鱼足够,配菜可另加。麻辣口味偏重油,怕腻可点泡椒或蒜香。上桌后炖 3 分钟更入味。'
    },
    {
      id: 'xiaotangyuan', name: '山城小汤圆', cat: '美食', district: '渝中区',
      price: 12, hours: '15 分钟', rating: 4.3, hot: 70,
      best: '下午或夜宵', season: '冬季尤佳',
      icon: '../../modules/discover/卡片图片/山城小汤圆.jpg', h1: '#c98c8c', h2: '#7a4c52',
      desc: '小巧玲珑的糯米汤圆,皮薄馅足,配醪糟或花生碎,甜而不腻,是重庆传统的甜品小吃。',
      transport: '解放碑、较场口一带的老字号甜品店常见。',
      tip: '一份通常 6-8 个,适合两人分食。醪糟含少量酒精,开车或对酒精敏感者注意。'
    },
    {
      id: 'laziji', name: '歌乐山辣子鸡', cat: '美食', district: '沙坪坝区',
      price: 70, hours: '1.5 小时', rating: 4.6, hot: 76,
      best: '午 / 晚餐', season: '四季皆宜',
      icon: '../../modules/discover/卡片图片/歌乐山辣子鸡.jpg', h1: '#c22c2c', h2: '#6c1414',
      desc: '整盘干辣椒里"翻找"鸡丁,麻辣酥香,越嚼越有味。歌乐山一带是这道菜的发源地。',
      transport: '沙坪坝区歌乐山沿线多家老字号,可与白公馆、渣滓洞串联半日游。',
      tip: '鸡肉切得小块是为了炸透,别嫌碎。辣子鸡配冰粉或凉虾解辣最合适。'
    },
  ];

  /* ============================================================
     2. 存储
     ============================================================ */
  var K_FAV = 'cqtrip.favorites';
  var K_TRIP = 'cqtrip.items';
  var K_SKIN = 'cqtrip.skin';

  function readJSON(key, fallback) {
    try {
      var v = JSON.parse(localStorage.getItem(key));
      return v == null ? fallback : v;
    } catch (e) { return fallback; }
  }
  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  var favorites = readJSON(K_FAV, []);

  /* ============================================================
     3. 渲染
     ============================================================ */
  var grid = $('#cardGrid');
  var emptyEl = $('#emptyState');
  var resultLine = $('#resultLine');

  var state = { cat: '全部', district: '全部', q: '', sort: 'hot', favOnly: false };

  function priceText(p) {
    return p === 0 ? '免费' : '¥' + p + ' 起';
  }

  /* 判断 icon 字段是图片地址（URL / 本地路径 / dataURL）还是 emoji */
  function isImageIcon(icon) {
    var s = String(icon || '').trim();
    if (!s) return false;
    return /^data:image\//i.test(s) ||
           /^https?:\/\//i.test(s) ||
           /\.(png|jpe?g|gif|webp|svg|avif|bmp|ico)$/i.test(s);
  }

  var CAT_ORDER = ['网红打卡', '人文历史', '自然风光', '城市地标', '美食'];

  function cardHTML(d) {
    var isFav = favorites.indexOf(d.id) > -1;
    var hasImg = isImageIcon(d.icon);
    var tags = [d.district, d.season.split(' ')[0]].concat(priceText(d.price) === '免费' ? ['免费'] : []);
    var mediaStyle = '--h1:' + d.h1 + ';--h2:' + d.h2 + (hasImg ? ';--img:url("' + d.icon + '")' : '');
    var mediaClass = 'card-media' + (hasImg ? ' has-img' : '');
    var scene = hasImg ? '' : '<span class="card-scene" aria-hidden="true">' + d.icon + '</span>';
    return '' +
      '<article class="card" data-id="' + d.id + '">' +
        '<div class="' + mediaClass + '" style="' + esc(mediaStyle) + '">' +
          '<span class="card-cat">' + esc(d.cat) + '</span>' +
          '<button class="card-fav' + (isFav ? ' is-on' : '') + '" aria-pressed="' + isFav + '" ' +
                  'aria-label="收藏 ' + esc(d.name) + '" title="收藏">' + (isFav ? '★' : '☆') + '</button>' +
          scene +
          '<span class="card-price">' + priceText(d.price) + '</span>' +
        '</div>' +
        '<div class="card-bd">' +
          '<h2 class="card-title">' + esc(d.name) + '</h2>' +
          '<div class="card-sub">' +
            '<span class="card-rating">★ ' + d.rating.toFixed(1) + '</span>' +
            '<span>📍 ' + esc(d.district) + '</span>' +
            '<span>⏱ ' + esc(d.hours) + '</span>' +
          '</div>' +
          '<p class="card-desc">' + esc(d.desc) + '</p>' +
          '<div class="card-tags">' + tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' +
          '<div class="card-ft">' +
            '<button class="btn btn-ghost btn-sm js-detail">查看详情</button>' +
            '<button class="btn btn-primary btn-sm js-add">+ 加入行程</button>' +
          '</div>' +
        '</div>' +
      '</article>';
  }

  function comingSoonHTML() {
    return '' +
      '<article class="card card-soon">' +
        '<div class="card-soon-in">' +
          '<span class="card-soon-emoji" aria-hidden="true">🚧</span>' +
          '<p class="card-soon-title">敬请期待</p>' +
          '<p class="card-soon-sub">更多精彩内容即将上线</p>' +
        '</div>' +
      '</article>';
  }

  function render() {
    if (!grid) return;

    var list = DATA.filter(function (d) {
      if (state.cat !== '全部' && d.cat !== state.cat) return false;
      if (state.district !== '全部' && d.district !== state.district) return false;
      if (state.q) {
        var hay = (d.name + ' ' + d.cat + ' ' + d.district + ' ' + d.desc + ' ' + (d.tags || []).join(' ')).toLowerCase();
        if (hay.indexOf(state.q) === -1) return false;
      }
      return true;
    });

    if (state.favOnly) {
      list = list.filter(function (d) { return favorites.indexOf(d.id) > -1; });
    }

    list.sort(function (a, b) {
      if (state.sort === 'rating') return b.rating - a.rating;
      if (state.sort === 'price')  return a.price - b.price;
      if (state.sort === 'name')   return a.name.localeCompare(b.name, 'zh-Hans-CN');
      return b.hot - a.hot;
    });

    var html = '';
    var cats = CAT_ORDER.slice();
    list.forEach(function (d) { if (cats.indexOf(d.cat) === -1) cats.push(d.cat); });
    cats.forEach(function (cat) {
      var group = list.filter(function (d) { return d.cat === cat; });
      if (!group.length) return;
      html += group.map(cardHTML).join('');
      /* 选中具体分类时：该分类末尾放一张占位卡（收藏视图不放） */
      if (!state.favOnly && state.cat !== '全部') html += comingSoonHTML();
    });
    /* 「全部」视图：整页只放一张占位卡，放在最后（收藏视图不放） */
    if (!state.favOnly && state.cat === '全部' && list.length) html += comingSoonHTML();
    grid.innerHTML = html;

    if (emptyEl) emptyEl.hidden = list.length !== 0;
    if (resultLine) {
      resultLine.innerHTML = '共 <b>' + list.length + '</b> 条结果' +
        (state.cat !== '全部' ? ',类型「<b>' + esc(state.cat) + '</b>」' : '') +
        (state.district !== '全部' ? ',区域「<b>' + esc(state.district) + '</b>」' : '') +
        (state.q ? ',关键词「<b>' + esc(state.q) + '</b>」' : '') +
        (state.favOnly ? ',筛选「<b>只看收藏</b>」' : '');
    }

    var btnFavOnly = $('#btnFavOnly');
    if (btnFavOnly) {
      btnFavOnly.classList.toggle('is-on', state.favOnly);
      btnFavOnly.setAttribute('aria-pressed', String(state.favOnly));
    }

    updateStats();
    reportHeight();
  }

  function updateStats() {
    setText('#sSpots', DATA.filter(function (d) { return d.cat !== '美食'; }).length);
    setText('#sFoods', DATA.filter(function (d) { return d.cat === '美食'; }).length);
    setText('#sFree', DATA.filter(function (d) { return d.price === 0; }).length);
    setText('#sFav', favorites.length);
    setText('#favCount', favorites.length);
    setText('#tripCount', readJSON(K_TRIP, []).length);
  }

  function setText(sel, v) {
    var el = $(sel);
    if (el) el.textContent = v;
  }

  /* ============================================================
     4. 筛选控件
     ============================================================ */
  var qInput = $('#qInput');
  if (qInput) {
    qInput.addEventListener('input', debounce(function () {
      state.q = (qInput.value || '').trim().toLowerCase();
      render();
    }, 150));
    qInput.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { qInput.value = ''; state.q = ''; render(); qInput.blur(); }
    });
  }

  var chipCat = $('#chipCat');
  if (chipCat) {
    chipCat.addEventListener('click', function (e) {
      var chip = e.target.closest('.chip');
      if (!chip) return;
      $$('.chip', chipCat).forEach(function (c) { c.classList.remove('is-on'); });
      chip.classList.add('is-on');
      state.cat = chip.getAttribute('data-cat');
      render();
    });
  }

  bindSelect('#selDistrict', 'district');
  bindSelect('#selSort', 'sort');

  function bindSelect(sel, key) {
    var el = $(sel);
    if (!el) return;
    el.addEventListener('change', function () { state[key] = el.value; render(); });
  }

  var btnFavOnly = $('#btnFavOnly');
  if (btnFavOnly) {
    btnFavOnly.addEventListener('click', function () {
      state.favOnly = !state.favOnly;
      render();
    });
  }

  var btnReset = $('#btnReset');
  if (btnReset) {
    btnReset.addEventListener('click', function () {
      state = { cat: '全部', district: '全部', q: '', sort: 'hot', favOnly: false };
      if (qInput) qInput.value = '';
      if ($('#selDistrict')) $('#selDistrict').value = '全部';
      if ($('#selSort')) $('#selSort').value = 'hot';
      $$('.chip', chipCat).forEach(function (c) {
        c.classList.toggle('is-on', c.getAttribute('data-cat') === '全部');
      });
      render();
    });
  }

  /* ============================================================
     5. 卡片交互(收藏 / 详情 / 加入行程)
     ============================================================ */
  if (grid) {
    grid.addEventListener('click', function (e) {
      var card = e.target.closest('.card');
      if (!card) return;
      var id = card.getAttribute('data-id');

      if (e.target.closest('.card-fav')) {
        toggleFav(id, card);
        return;
      }
      if (e.target.closest('.js-detail')) {
        openDetail(id);
        return;
      }
      if (e.target.closest('.js-add')) {
        addToTrip(id);
      }
    });
  }

  function toggleFav(id, card) {
    var i = favorites.indexOf(id);
    if (i > -1) favorites.splice(i, 1); else favorites.push(id);
    writeJSON(K_FAV, favorites);

    var btn = card ? $('.card-fav', card) : null;
    var on = favorites.indexOf(id) > -1;
    if (btn) {
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', String(on));
      btn.textContent = on ? '★' : '☆';
    }
    setText('#sFav', favorites.length);
    setText('#favCount', favorites.length);
    toast(on ? '已加入收藏 ★' : '已取消收藏');
    /* 收藏筛选开启时，取消收藏后应立即从列表中移除 */
    if (state.favOnly) render();
  }

  /* 加入行程:写入 localStorage 并通知父页面 */
  function addToTrip(id) {
    var d = DATA.filter(function (x) { return x.id === id; })[0];
    if (!d) return;

    var items = readJSON(K_TRIP, []);
    if (items.some(function (it) { return it.refId === d.id; })) {
      toast('「' + d.name + '」已在行程中,无需重复添加');
      return;
    }

    items.push({
      uid: 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      refId: d.id,
      name: d.name,
      cat: d.cat,
      district: d.district,
      price: d.price,
      hours: d.hours,
      best: d.best,
      icon: d.icon,
      note: '',
      addedAt: Date.now()
    });
    writeJSON(K_TRIP, items);
    setText('#tripCount', items.length);

    /* 只提示成功，不自动跳转：用户可点右上角「我的行程」自行查看 */
    toast('已加入行程 ✓ 点右上角「我的行程」查看');
  }

  /* ============================================================
     6. 详情对话框
     ============================================================ */
  var dlg = $('#detailDialog');
  var currentId = null;

  function openDetail(id) {
    var d = DATA.filter(function (x) { return x.id === id; })[0];
    if (!d || !dlg) return;
    currentId = id;

    setText('#dlgCat', d.cat);
    setText('#dlgTitle', d.name);
    setText('#dlgSub', d.district + ' · ' + d.season);
    setText('#dlgDesc', d.desc);
    setText('#dlgPrice', priceText(d.price));
    setText('#dlgHours', d.hours);
    setText('#dlgBest', d.best);
    setText('#dlgDistrict', d.district);
    setText('#dlgRating', '★ ' + d.rating.toFixed(1));
    setText('#dlgSeason', d.season);
    setText('#dlgTransport', d.transport);
    setText('#dlgTip', d.tip);

    var media = $('#dlgMedia');
    if (media) {
      media.style.setProperty('--h1', d.h1);
      media.style.setProperty('--h2', d.h2);
      var hasImg = isImageIcon(d.icon);
      media.classList.toggle('has-img', hasImg);
      if (hasImg) {
        media.innerHTML = '<img src="' + esc(d.icon) + '" alt="' + esc(d.name) + '" loading="lazy">';
      } else {
        media.textContent = d.icon;
      }
    }

    var favOn = favorites.indexOf(id) > -1;
    setText('#dlgFav', favOn ? '★ 已收藏' : '☆ 收藏');

    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
    reportHeight();
  }

  function closeDetail() {
    if (!dlg) return;
    if (typeof dlg.close === 'function') dlg.close();
    else dlg.removeAttribute('open');
  }

  if (dlg) {
    $('#dlgClose').addEventListener('click', closeDetail);
    $('#dlgClose2').addEventListener('click', closeDetail);
    $('#dlgFav').addEventListener('click', function () {
      if (!currentId) return;
      toggleFav(currentId);
      setText('#dlgFav', favorites.indexOf(currentId) > -1 ? '★ 已收藏' : '☆ 收藏');
    });
    $('#dlgAdd').addEventListener('click', function () {
      if (currentId) addToTrip(currentId);
    });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) closeDetail(); });
    dlg.addEventListener('close', reportHeight);
  }

  /* ============================================================
     7. 主题
     ============================================================ */
  var skinBtn = $('#skinBtn');
  function applySkin(s) {
    document.documentElement.setAttribute('data-skin', s);
    if (skinBtn) {
      skinBtn.title = s === 'dark' ? '切换浅色模式' : '切换深色模式';
      skinBtn.setAttribute('aria-label', skinBtn.title);
    }
    try { localStorage.setItem(K_SKIN, s); } catch (e) {}
    reportHeight();
  }
  (function initSkin() {
    var saved = null;
    try { saved = localStorage.getItem(K_SKIN); } catch (e) {}
    if (!saved) {
      saved = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
    }
    applySkin(saved);
  })();
  if (skinBtn) {
    skinBtn.addEventListener('click', function () {
      applySkin(document.documentElement.getAttribute('data-skin') === 'dark' ? 'light' : 'dark');
    });
  }

  /* 顶部“我的行程”按钮：iframe 内由主控页切换，独立打开时直接跳转 */
  var btnTrip = $('#btnTrip');
  if (btnTrip) {
    btnTrip.addEventListener('click', function () {
      gotoModule('planner');
    });
  }

  /* 监听其他模块的变化(如规划台删除条目) */
  window.addEventListener('storage', function (e) {
    if (e.key === K_TRIP) updateStats();
    if (e.key === K_FAV) { favorites = readJSON(K_FAV, []); render(); }
  });
  window.addEventListener('message', function (e) {
    if (e.data && e.data.type === 'trip:refresh') updateStats();
  });

  /* ============================================================
     8. Toast + 工具函数
     ============================================================ */
  var toastEl = $('#toast');
  var toastTimer = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2400);
    reportHeight();
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function debounce(fn, wait) {
    var t;
    return function () {
      var args = arguments, ctx = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(ctx, args); }, wait);
    };
  }

  /* 初始化 */
  render();
})();
