/* ============================================================
   山城互动 · Interact —— 模块脚本
   知识问答 / 打卡集章 / 方言词典 / Canvas 数据看板
   ============================================================ */
(function () {
  'use strict';

  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- 高度同步 ---------- */
  function reportHeight() {
    try {
      var h = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
      parent.postMessage({ type: 'lab:height', height: h }, '*');
    } catch (e) {}
  }
  window.addEventListener('message', function (e) {
    if (e.data && e.data.type === 'lab:requestHeight') reportHeight();
  });
  window.addEventListener('message', function (e) {
    if (e.data && e.data.type === 'stamp:refresh') renderStamps();
  });
  window.addEventListener('load', function () {
    reportHeight(); setTimeout(reportHeight, 260); setTimeout(reportHeight, 900);
  });
  window.addEventListener('resize', debounce(function () {
    reportHeight(); drawAll();
  }, 180));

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
      catch (e) {}
    }
    if (MOD_PATHS[key]) location.href = MOD_PATHS[key];
  }

  document.addEventListener('click', function (e) {
    var link = e.target.closest('[data-mod]');
    if (!link) return;
    e.preventDefault();
    gotoModule(link.getAttribute('data-mod'));
  });

  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a || a.hasAttribute('data-mod') || !inIframe()) return;
    try { parent.postMessage({ type: 'lab:anchor' }, '*'); } catch (err) {}
  });

  /* ============================================================
     0. 存储
     ============================================================ */
  var K_STAMPS = 'cqtrip.stamps';
  var K_BEST   = 'cqtrip.quizBest';
  var K_SKIN   = 'cqtrip.skin';

  function readJSON(key, fallback) {
    try {
      var v = JSON.parse(localStorage.getItem(key));
      return v == null ? fallback : v;
    } catch (e) { return fallback; }
  }
  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  /* ============================================================
     1. 知识问答数据
     ============================================================ */
  var QUESTIONS = [
    {
      q: '以下哪一个不是重庆的别称？',
      opts: ['山城', '江城', '雾都', '春城'],
      answer: 3,
      explain: '"春城"是云南昆明的别称。重庆因依山而建被称为"山城"，因两江环绕被称为"江城"，因多雾被称为"雾都"。'
    },
    {
      q: '长江与嘉陵江在重庆哪一处交汇？',
      opts: ['朝天门', '磁器口', '南滨路', '观音桥'],
      answer: 0,
      explain: '朝天门位于渝中半岛尖端，是两江交汇处。汛期两江水色不同，能清晰看到"清浊分界线"。'
    },
    {
      q: '"轻轨穿楼"这一网红景观位于哪个站点？',
      opts: ['李子坝', '佛图关', '大坪', '较场口'],
      answer: 0,
      explain: '轻轨 2 号线李子坝站，列车从居民楼 6–8 层穿行而过，是重庆 8D 立体交通的代表。'
    },
    {
      q: '重庆成为中央直辖市是在哪一年？',
      opts: ['1992 年', '1997 年', '2000 年', '2003 年'],
      answer: 1,
      explain: '1997 年 3 月 14 日，八届全国人大五次会议批准设立重庆直辖市，同年 6 月 18 日正式挂牌。'
    },
    {
      q: '武隆天生三桥属于哪种典型地貌？',
      opts: ['丹霞地貌', '喀斯特地貌', '雅丹地貌', '冰川地貌'],
      answer: 1,
      explain: '武隆属典型的喀斯特（岩溶）地貌，天生三桥是亚洲最大的天生桥群，2007 年列入世界自然遗产。'
    },
    {
      q: '重庆境内海拔最高的山峰是？',
      opts: ['缙云山', '金佛山', '阴条岭', '四面山'],
      answer: 2,
      explain: '阴条岭位于巫溪县，海拔约 2796 米，是重庆最高峰。金佛山、四面山也都是著名景区。'
    },
    {
      q: '常被网友说"像千与千寻"的重庆景点是？',
      opts: ['磁器口古镇', '洪崖洞', '鹅岭贰厂', '山城步道'],
      answer: 1,
      explain: '洪崖洞依崖而建的吊脚楼群夜景灯火通明，常被联想到《千与千寻》中的汤屋。'
    },
    {
      q: '重庆话里"巴适"是什么意思？',
      opts: ['很辣', '舒服 / 很好', '快一点', '便宜'],
      answer: 1,
      explain: '"巴适"是重庆方言中使用频率最高的词之一，表示舒服、很好、很爽。"这火锅巴适得很！"'
    },
    {
      q: '重庆小面的点单术语"二两"指的是什么？',
      opts: ['放二两辣椒', '面的分量', '价格 20 元', '煮两分钟'],
      answer: 1,
      explain: '"二两"指面条的重量分量，是重庆面馆的标准点单方式。常说"一两""二两""三两"。'
    },
    {
      q: '磁器口古镇在古代的原名是什么？',
      opts: ['龙隐镇', '瓷器口', '白岩镇', '巴县'],
      answer: 0,
      explain: '磁器口始建于宋代，原名龙隐镇，因明清时期盛产瓷器、转运瓷器而改称"瓷器口"，后简化为磁器口。'
    }
  ];

  /* ============================================================
     2. 方言词典数据
     ============================================================ */
  var DIALECT = [
    { w: '巴适', p: 'bā sì', mean: '舒服、很好、很爽', scene: '这火锅<em>巴适</em>得很！' },
    { w: '要得', p: 'yào dé', mean: '行、可以、没问题', scene: '—— 帮我带碗小面？—— <em>要得</em>！' },
    { w: '雄起', p: 'xióng qǐ', mean: '加油、振作、硬气', scene: '重庆队<em>雄起</em>！' },
    { w: '摆龙门阵', p: 'bǎi lóng mén zhèn', mean: '聊天、闲谈、讲故事', scene: '走，坐到茶馆<em>摆会儿龙门阵</em>。' },
    { w: '安逸', p: 'ān yì', mean: '舒服、痛快、惬意', scene: '吹着江风吃冰粉，太<em>安逸</em>了。' },
    { w: '莫得', p: 'mò dé', mean: '没有', scene: '今天<em>莫得</em>位置了，明天再来。' },
    { w: '扎起', p: 'zhā qǐ', mean: '撑场子、力挺、给面子', scene: '兄弟伙必须<em>扎起</em>！' },
    { w: '耍朋友', p: 'shuǎ péng yǒu', mean: '谈恋爱、交往', scene: '他俩<em>耍朋友</em>三年了。' },
    { w: '二天', p: 'èr tiān', mean: '以后、改天、将来', scene: '<em>二天</em>有空再来耍。' },
    { w: '瓜娃子', p: 'guā wá zi', mean: '傻瓜（多为熟人玩笑语气）', scene: '你个<em>瓜娃子</em>，走错路咯。' },
    { w: '撇脱', p: 'piē tuō', mean: '干脆、利落、省事', scene: '一次性办完最<em>撇脱</em>。' },
    { w: '啷个', p: 'lǎng ge', mean: '怎么、为什么', scene: '你<em>啷个</em>才来嘛？' }
  ];

  /* ============================================================
     3. 打卡数据（12 个景点）
     ============================================================ */
  var SPOTS = [
    { id: 'hongyadong', name: '洪崖洞', icon: '🏮', sub: '渝中区 · 夜景' },
    { id: 'jiefangbei', name: '解放碑', icon: '🏙️', sub: '渝中区 · 地标' },
    { id: 'ciqikou', name: '磁器口', icon: '🏯', sub: '沙坪坝区 · 古镇' },
    { id: 'suodao', name: '长江索道', icon: '🚡', sub: '渝中区 · 体验' },
    { id: 'liziba', name: '李子坝穿楼', icon: '🚇', sub: '渝中区 · 轻轨' },
    { id: 'wulong', name: '武隆天坑', icon: '⛰️', sub: '武隆区 · 自然' },
    { id: 'dazu', name: '大足石刻', icon: '🗿', sub: '大足区 · 遗产' },
    { id: 'budao', name: '山城步道', icon: '🥾', sub: '渝中区 · 老城' },
    { id: 'elincer', name: '鹅岭贰厂', icon: '🎨', sub: '渝中区 · 文创' },
    { id: 'nanshan', name: '南山一棵树', icon: '🌃', sub: '南岸区 · 观景' },
    { id: 'chaotianmen', name: '朝天门', icon: '🌊', sub: '渝中区 · 两江' },
    { id: 'sanxia', name: '三峡博物馆', icon: '🏛️', sub: '渝中区 · 博物' }
  ];

  var TITLES = [
    { n: 0,  name: '山城新手' },
    { n: 3,  name: '山城熟客' },
    { n: 7,  name: '山城通' },
    { n: 12, name: '老重庆' }
  ];

  /* ============================================================
     4. 知识问答逻辑
     ============================================================ */
  var quiz = { started: false, index: 0, score: 0, correct: 0, answers: [], locked: false };

  function showPanel(which) {
    ['quizStart', 'quizPlay', 'quizEnd'].forEach(function (id) {
      var el = $('#' + id);
      if (el) el.hidden = (id !== which);
    });
    reportHeight();
  }

  function startQuiz() {
    quiz = { started: true, index: 0, score: 0, correct: 0, answers: [], locked: false };
    showPanel('quizPlay');
    renderQuestion();
  }

  function renderQuestion() {
    var q = QUESTIONS[quiz.index];
    if (!q) return finishQuiz();

    setText('#qIndex', quiz.index + 1);
    setText('#qScore', quiz.score);

    var bar = $('#qpBar');
    if (bar) bar.style.setProperty('--w', ((quiz.index + 1) / QUESTIONS.length * 100) + '%');

    setText('#qText', q.q);

    var box = $('#qOptions');
    if (box) {
      box.innerHTML = q.opts.map(function (opt, i) {
        return '<button class="q-opt" data-i="' + i + '">' +
                 '<span class="opt-key">' + 'ABCD'[i] + '</span>' +
                 '<span>' + esc(opt) + '</span>' +
               '</button>';
      }).join('');
    }

    var ex = $('#qExplain');
    if (ex) ex.hidden = true;
    var next = $('#btnNext');
    if (next) {
      next.disabled = true;
      next.textContent = (quiz.index === QUESTIONS.length - 1) ? '查看结果' : '下一题';
    }
    quiz.locked = false;
    reportHeight();
  }

  function answer(i) {
    if (quiz.locked) return;
    quiz.locked = true;

    var q = QUESTIONS[quiz.index];
    var right = i === q.answer;
    if (right) { quiz.score += 10; quiz.correct++; }
    quiz.answers.push({ qi: quiz.index, chose: i, right: right });

    $$('.q-opt').forEach(function (btn, k) {
      btn.disabled = true;
      if (k === q.answer) btn.classList.add('is-right');
      else if (k === i) btn.classList.add('is-wrong');
    });

    var ex = $('#qExplain');
    if (ex) {
      ex.hidden = false;
      ex.classList.toggle('is-wrong', !right);
    }
    setText('#qeResult', right ? '✓ 回答正确！+10 分' : '✕ 答错了，正确答案是 ' + 'ABCD'[q.answer]);
    setText('#qeBody', q.explain);

    var next = $('#btnNext');
    if (next) next.disabled = false;
    setText('#qScore', quiz.score);
    reportHeight();
  }

  function finishQuiz() {
    showPanel('quizEnd');

    var total = QUESTIONS.length;
    var best = readJSON(K_BEST, 0);
    if (quiz.score > best) {
      writeJSON(K_BEST, quiz.score);
      best = quiz.score;
    }

    var emoji = '🏅', title = '闯关完成！', rank = '';
    if (quiz.correct >= 9) { emoji = '🏆'; title = '完美通关！'; rank = '称号：老重庆 —— 你比很多本地人还懂重庆。'; }
    else if (quiz.correct >= 7) { emoji = '🥇'; title = '表现出色！'; rank = '称号：山城通 —— 对重庆相当了解了。'; }
    else if (quiz.correct >= 4) { emoji = '🥈'; title = '还不错！'; rank = '称号：山城熟客 —— 再刷一遍就能更进一步。'; }
    else { emoji = '🥉'; title = '继续加油！'; rank = '称号：山城新手 —— 建议先去「山城图鉴」补补课。'; }

    setText('#endEmoji', emoji);
    setText('#endTitle', title);
    setText('#endCorrect', quiz.correct);
    setText('#endScore', quiz.score);
    setText('#endRank', rank);

    /* 错题解析 */
    var list = $('#reviewList');
    if (list) {
      list.innerHTML = quiz.answers.map(function (a) {
        var q = QUESTIONS[a.qi];
        return '<div class="review-item' + (a.right ? '' : ' is-wrong') + '">' +
          '<p class="ri-q">' + (a.right ? '✓' : '✕') + ' ' + esc(q.q) + '</p>' +
          '<p class="ri-a">你的答案：<b class="' + (a.right ? '' : 'bad') + '">' + esc(q.opts[a.chose]) + '</b>' +
          (a.right ? '' : ' · 正确答案：<b>' + esc(q.opts[q.answer]) + '</b>') + '</p>' +
          '<p class="ri-a">' + esc(q.explain) + '</p>' +
        '</div>';
      }).join('');
      list.hidden = true;
    }

    updateStats();
    reportHeight();
  }

  $('#btnStartQuiz').addEventListener('click', startQuiz);
  $('#btnRetry').addEventListener('click', startQuiz);
  $('#btnQuit').addEventListener('click', function () {
    showPanel('quizStart');
    toast('已退出挑战');
  });
  $('#btnReview').addEventListener('click', function () {
    var list = $('#reviewList');
    if (!list) return;
    list.hidden = !list.hidden;
    setText('#btnReview', list.hidden ? '查看错题解析' : '收起解析');
    reportHeight();
  });

  var qOptions = $('#qOptions');
  if (qOptions) {
    qOptions.addEventListener('click', function (e) {
      var btn = e.target.closest('.q-opt');
      if (!btn) return;
      answer(parseInt(btn.getAttribute('data-i'), 10));
    });
  }

  var btnNext = $('#btnNext');
  if (btnNext) {
    btnNext.addEventListener('click', function () {
      quiz.index++;
      if (quiz.index >= QUESTIONS.length) finishQuiz();
      else renderQuestion();
    });
  }

  /* ============================================================
     5. 打卡集章
     ============================================================ */
  var stamps = readJSON(K_STAMPS, []);

  function renderStamps() {
    var grid = $('#stampGrid');
    if (!grid) return;

    grid.innerHTML = SPOTS.map(function (s) {
      var on = stamps.indexOf(s.id) > -1;
      return '<button class="stamp' + (on ? ' is-on' : '') + '" data-id="' + s.id + '" ' +
             'aria-pressed="' + on + '" aria-label="打卡 ' + esc(s.name) + '">' +
               '<span class="stamp-mark">章</span>' +
               '<span class="stamp-icon" aria-hidden="true">' + s.icon + '</span>' +
               '<p class="stamp-name">' + esc(s.name) + '</p>' +
               '<p class="stamp-sub">' + esc(s.sub) + '</p>' +
             '</button>';
    }).join('');

    var n = stamps.length;
    var pct = Math.round((n / SPOTS.length) * 100);
    var bar = $('#spBar');
    if (bar) bar.style.setProperty('--w', pct + '%');
    setText('#spCount', '已打卡 ' + n + ' / ' + SPOTS.length);

    var title = TITLES[0].name;
    TITLES.forEach(function (t) { if (n >= t.n) title = t.name; });
    setText('#spTitle', title);

    $$('.sp-milestones li').forEach(function (li) {
      li.classList.toggle('is-hit', n >= parseInt(li.getAttribute('data-n'), 10));
    });

    updateStats();
  }

  var stampGrid = $('#stampGrid');
  if (stampGrid) {
    stampGrid.addEventListener('click', function (e) {
      var btn = e.target.closest('.stamp');
      if (!btn) return;
      var id = btn.getAttribute('data-id');
      var i = stamps.indexOf(id);

      if (i > -1) {
        stamps.splice(i, 1);
        toast('已取消打卡');
      } else {
        stamps.push(id);
        var spot = SPOTS.filter(function (s) { return s.id === id; })[0];
        toast('盖章成功！「' + (spot ? spot.name : '') + '」已打卡');
      }
      writeJSON(K_STAMPS, stamps);
      renderStamps();

      /* 通知父页面 */
      try { parent.postMessage({ type: 'stamp:changed', count: stamps.length }, '*'); } catch (err) {}
    });
  }

  /* ============================================================
     6. 方言词典
     ============================================================ */
  function renderDialect(filter) {
    var grid = $('#dialectGrid');
    if (!grid) return;

    var q = (filter || '').trim().toLowerCase();
    var list = DIALECT.filter(function (d) {
      if (!q) return true;
      return (d.w + d.p + d.mean + d.scene).toLowerCase().indexOf(q) > -1;
    });

    grid.innerHTML = list.map(function (d) {
      return '<article class="dcard">' +
        '<div class="dcard-word"><b>' + esc(d.w) + '</b><span>' + esc(d.p) + '</span></div>' +
        '<p class="dcard-mean">' + esc(d.mean) + '</p>' +
        '<p class="dcard-scene">' + d.scene + '</p>' +
      '</article>';
    }).join('');

    setText('#dCount', '共 ' + list.length + ' 条词条');
    reportHeight();
  }

  var dInput = $('#dInput');
  if (dInput) {
    dInput.addEventListener('input', debounce(function () {
      renderDialect(dInput.value);
    }, 150));
    dInput.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { dInput.value = ''; renderDialect(''); dInput.blur(); }
    });
  }

  /* 方言卡片：点击复制词条释义 */
  var dGrid = $('#dialectGrid');
  if (dGrid) {
    dGrid.addEventListener('click', function (e) {
      var card = e.target.closest('.dcard');
      if (!card) return;
      var wordEl = card.querySelector('.dcard-word b');
      var pinEl  = card.querySelector('.dcard-word span');
      var meanEl = card.querySelector('.dcard-mean');
      if (!wordEl) return;

      var text = wordEl.textContent +
        (pinEl && pinEl.textContent ? '（' + pinEl.textContent + '）' : '') +
        '：' + (meanEl ? meanEl.textContent : '');

      copyText(text).then(function () {
        toast('已复制「' + wordEl.textContent + '」的释义');
      }).catch(function () {
        toast('复制失败，请手动选中复制', true);
      });
    });
  }

  /* ============================================================
     7. Canvas 数据看板
     ============================================================ */
  var MONTHS = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'];
  var TEMPS = [7.5, 9.6, 14.2, 19.3, 23.4, 26.2, 29.8, 30.4, 25.7, 19.8, 14.3, 9.1];
  var FLOW  = [52, 61, 68, 55, 92, 78, 88, 95, 71, 98, 54, 63];

  function cssVar(name, fallback) {
    try {
      if (!cssVar._probe) {
        cssVar._probe = document.createElement('span');
        cssVar._probe.style.cssText = 'position:absolute;top:-9999px;left:-9999px;visibility:hidden;';
        document.body.appendChild(cssVar._probe);
      }
      cssVar._probe.style.color = 'var(' + name + ')';
      var v = getComputedStyle(cssVar._probe).color;
      return (v && v !== 'rgba(0, 0, 0, 0)') ? v : fallback;
    } catch (e) { return fallback; }
  }

  function rgba(color, a) {
    var m = String(color).match(/rgba?\(([^)]+)\)/);
    if (!m) return color;
    var p = m[1].split(/[\s,/]+/).filter(Boolean);
    return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a + ')';
  }

  function palette() {
    return {
      c: cssVar('--c', '#2d8a6e'),
      gold: cssVar('--gold', '#d99328'),
      red: cssVar('--red', '#cf3f22'),
      text: cssVar('--text', '#14201c'),
      muted: cssVar('--muted', '#7f8f8a'),
      line: cssVar('--line-soft', '#ecf1ef'),
      surface: cssVar('--surface', '#ffffff')
    };
  }

  function setupCanvas(cv) {
    if (!cv) return null;
    var dpr = window.devicePixelRatio || 1;
    var rect = cv.getBoundingClientRect();
    var w = rect.width || cv.width;
    var h = (cv.height / cv.width) * w;
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    cv.style.height = h + 'px';
    var ctx = cv.getContext('2d');
    if (!ctx) return null;   /* 环境不支持 canvas 时优雅降级，不阻断其余脚本 */
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawAll() {
    drawTemp();
    drawFlow();
  }

  /* 气温折线图 */
  function drawTemp() {
    var setup = setupCanvas($('#tempChart'));
    if (!setup) return;
    var ctx = setup.ctx, W = setup.w, H = setup.h, P = palette();

    var padL = 38, padR = 14, padT = 22, padB = 30;
    var cw = W - padL - padR, ch = H - padT - padB;
    var min = 0, max = 35;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = P.surface;
    ctx.fillRect(0, 0, W, H);

    /* 网格 */
    ctx.strokeStyle = P.line; ctx.lineWidth = 1;
    ctx.fillStyle = P.muted;
    ctx.font = '10px system-ui, sans-serif';
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (var v = min; v <= max; v += 7) {
      var y = padT + ch - ((v - min) / (max - min)) * ch;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
      ctx.fillText(v + '°', padL - 7, y);
    }

    /* 舒适区高亮 15–26℃ */
    var yTop = padT + ch - ((26 - min) / (max - min)) * ch;
    var yBot = padT + ch - ((15 - min) / (max - min)) * ch;
    ctx.fillStyle = rgba(P.c, .1);
    ctx.fillRect(padL, yTop, cw, yBot - yTop);

    /* 折线 */
    var pts = TEMPS.map(function (t, i) {
      return {
        x: padL + (cw / (TEMPS.length - 1)) * i,
        y: padT + ch - ((t - min) / (max - min)) * ch
      };
    });

    /* 面积 */
    var grad = ctx.createLinearGradient(0, padT, 0, padT + ch);
    grad.addColorStop(0, rgba(P.c, .3));
    grad.addColorStop(1, rgba(P.c, .02));
    ctx.beginPath();
    ctx.moveTo(pts[0].x, padT + ch);
    pts.forEach(function (p) { ctx.lineTo(p.x, p.y); });
    ctx.lineTo(pts[pts.length - 1].x, padT + ch);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    /* 线 */
    ctx.beginPath();
    pts.forEach(function (p, i) { i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
    ctx.strokeStyle = P.c; ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.stroke();

    /* 点 + 月份 */
    pts.forEach(function (p, i) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = P.surface; ctx.fill();
      ctx.strokeStyle = P.c; ctx.lineWidth = 2.2; ctx.stroke();

      if (i % 2 === 0) {
        ctx.fillStyle = P.muted;
        ctx.font = '9px system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText(MONTHS[i], p.x, padT + ch + 8);
      }
    });

    /* 舒适区标注 */
    ctx.fillStyle = rgba(P.c, .8);
    ctx.font = '10px system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    ctx.fillText('舒适区间 15–26℃', padL + 6, yTop - 4);
  }

  /* 客流柱状图 */
  function drawFlow() {
    var setup = setupCanvas($('#flowChart'));
    if (!setup) return;
    var ctx = setup.ctx, W = setup.w, H = setup.h, P = palette();

    var padL = 38, padR = 14, padT = 22, padB = 30;
    var cw = W - padL - padR, ch = H - padT - padB;
    var max = 100;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = P.surface;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = P.line; ctx.lineWidth = 1;
    ctx.fillStyle = P.muted;
    ctx.font = '10px system-ui, sans-serif';
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (var v = 0; v <= max; v += 25) {
      var y = padT + ch - (v / max) * ch;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
      ctx.fillText(String(v), padL - 7, y);
    }

    var slot = cw / FLOW.length;
    var barW = Math.min(20, slot * 0.5);

    FLOW.forEach(function (val, i) {
      var cx = padL + slot * i + slot / 2;
      var hVal = (val / max) * ch;
      var y = padT + ch - hVal;

      /* 高峰月用红色 */
      var isPeak = val >= 85;
      var g = ctx.createLinearGradient(0, y, 0, padT + ch);
      g.addColorStop(0, isPeak ? P.red : P.c);
      g.addColorStop(1, rgba(isPeak ? P.red : P.c, .32));
      ctx.fillStyle = g;

      roundRect(ctx, cx - barW / 2, y, barW, Math.max(hVal, 3), Math.min(5, barW / 2));
      ctx.fill();

      if (i % 2 === 0) {
        ctx.fillStyle = P.muted;
        ctx.font = '9px system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText(MONTHS[i], cx, padT + ch + 8);
      }
    });

    /* 均线 */
    var avg = FLOW.reduce(function (a, b) { return a + b; }, 0) / FLOW.length;
    var avgY = padT + ch - (avg / max) * ch;
    ctx.strokeStyle = P.gold; ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(padL, avgY); ctx.lineTo(W - padR, avgY); ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = P.gold;
    ctx.font = '10px system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    ctx.fillText('年均客流指数 ' + Math.round(avg), padL + 6, avgY - 4);
  }

  /* ============================================================
     8. 统计 / 主题 / Toast / 工具
     ============================================================ */
  function updateStats() {
    var best = readJSON(K_BEST, 0);
    setText('#sQuiz', best > 0 ? (best + ' 分') : '未挑战');
    setText('#sStamps', stamps.length + ' / ' + SPOTS.length);

    var title = TITLES[0].name;
    TITLES.forEach(function (t) { if (stamps.length >= t.n) title = t.name; });
    setText('#sTitle', title);
    setText('#sWords', DIALECT.length);
  }

  var skinBtn = $('#skinBtn');
  function applySkin(s) {
    document.documentElement.setAttribute('data-skin', s);
    if (skinBtn) {
      skinBtn.title = s === 'dark' ? '切换浅色模式' : '切换深色模式';
      skinBtn.setAttribute('aria-label', skinBtn.title);
    }
    try { localStorage.setItem(K_SKIN, s); } catch (e) {}
    drawAll();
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

  function setText(sel, v) {
    var el = $(sel);
    if (el) el.textContent = v;
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;top:-1000px;opacity:0;';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); resolve(); }
      catch (e) { reject(e); }
      document.body.removeChild(ta);
    });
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

  /* ---------- 初始化 ---------- */
  renderStamps();
  renderDialect('');
  drawAll();
  updateStats();
  showPanel('quizStart');
})();
