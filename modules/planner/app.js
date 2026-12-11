/* ============================================================
   行程规划台 · Planner —— 模块脚本
   行程管理 / 顺序调整 / 预算测算 / 时间排布 / 导出 / 跨模块联动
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
     1. 存储
     ============================================================ */
  var K_ITEMS = 'cqtrip.items';
  var K_DAYS  = 'cqtrip.dayCount';
  var K_SKIN  = 'cqtrip.skin';

  function readJSON(key, fallback) {
    try {
      var v = JSON.parse(localStorage.getItem(key));
      return v == null ? fallback : v;
    } catch (e) { return fallback; }
  }
  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  var items = readJSON(K_ITEMS, []);
  var dayCount = readJSON(K_DAYS, 2);

  /* 规范化：补齐 uid / day */
  items = items.map(function (it, i) {
    return {
      uid: it.uid || ('n' + Date.now().toString(36) + i),
      refId: it.refId || null,
      name: it.name || '未命名地点',
      cat: it.cat || '其他',
      district: it.district || '渝中区',
      price: Number(it.price) || 0,
      hours: it.hours || '1.5 小时',
      best: it.best || '',
      icon: it.icon || '📍',
      note: it.note || '',
      day: clampDay(it.day),
      addedAt: it.addedAt || Date.now()
    };
  });

  function clampDay(d) {
    d = parseInt(d, 10);
    if (!isFinite(d) || d < 1) d = 1;
    return Math.min(d, dayCount);
  }

  function save() {
    writeJSON(K_ITEMS, items);
    writeJSON(K_DAYS, dayCount);
  }

  /* ============================================================
     2. 测算工具
     ============================================================ */
  function parseHours(str) {
    var s = String(str || '');
    var m = s.match(/([\d.]+)\s*[–\-~—]\s*([\d.]+)\s*小时/);
    if (m) return (parseFloat(m[1]) + parseFloat(m[2])) / 2;
    m = s.match(/([\d.]+)\s*小时/);
    if (m) return parseFloat(m[1]);
    m = s.match(/([\d.]+)\s*分钟/);
    if (m) return parseFloat(m[1]) / 60;
    return 1;
  }

  function fmtHours(h) {
    if (h <= 0) return '0 小时';
    return (Math.round(h * 10) / 10) + ' 小时';
  }

  function fmtMoney(value) {
    return (Math.round((Number(value) || 0) * 100) / 100).toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
  }

  function fmtTime(mins) {
    var h = Math.floor(mins / 60) % 24;
    var m = Math.round(mins % 60);
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }

  /* ============================================================
     3. 渲染
     ============================================================ */
  var daysWrap = $('#daysWrap');
  var daysBar = $('#daysBar');
  var emptyEl = $('#emptyState');
  var activeDay = 1;
  var justAddedUid = null;

  function render() {
    renderDaysBar();
    renderDayGroups();
    renderStats();
    renderCost();
    renderTime();
    renderTimeline();
    reportHeight();
  }

  function renderDaysBar() {
    if (!daysBar) return;
    var html = '';
    for (var i = 1; i <= dayCount; i++) {
      html += '<button class="day-chip' + (i === activeDay ? ' is-on' : '') + '" data-day="' + i + '">Day ' + i + '</button>';
    }
    daysBar.innerHTML = html;
  }

  function renderDayGroups() {
    if (!daysWrap) return;

    if (emptyEl) emptyEl.hidden = true;

    var html = '';
    for (var d = 1; d <= dayCount; d++) {
      var list = items.filter(function (it) { return it.day === d; });
      var dayCost = list.reduce(function (a, it) { return a + costOf(it); }, 0);
      var dayHours = list.reduce(function (a, it) { return a + parseHours(it.hours); }, 0);

      html += '' +
        '<section class="day-group' + (d === activeDay ? ' is-active' : '') + '" data-day="' + d + '">' +
          '<header class="day-hd">' +
            '<span class="day-no">DAY<br>' + d + '</span>' +
            '<div class="day-title">' +
              '<b>第 ' + d + ' 天</b>' +
              '<small>' + list.length + ' 个安排 · 约 ' + fmtHours(dayHours) + ' · 预估 ¥' + fmtMoney(dayCost) + '</small>' +
            '</div>' +
              '<div class="day-actions">' +
                '<button class="btn btn-ghost btn-sm js-add-item" data-day="' + d + '">＋ 添加行程</button>' +
                (dayCount > 1 ? '<button class="day-del js-del-day" data-day="' + d + '" title="删除这一天及其行程" aria-label="删除第 ' + d + ' 天">✕</button>' : '') +
              '</div>' +
          '</header>' +
          '<div class="day-items">' + list.map(itemHTML).join('') + '</div>' +
        '</section>';
    }
    daysWrap.innerHTML = html;
  }

  function isImageIcon(icon) {
    var s = String(icon || '').trim();
    if (!s) return false;
    return /^data:image\//i.test(s) ||
           /^https?:\/\//i.test(s) ||
           /\.(png|jpe?g|gif|webp|svg|avif|bmp|ico)$/i.test(s);
  }

  function itemHTML(it) {
    var list = items.filter(function (x) { return x.day === it.day; });
    var idx = list.findIndex(function (x) { return x.uid === it.uid; });
    var iconHTML = isImageIcon(it.icon)
      ? '<img class="pitem-icon-img" src="' + esc(it.icon) + '" alt="" loading="lazy">'
      : '<span class="pitem-icon" aria-hidden="true">' + esc(it.icon) + '</span>';

    return '' +
      '<div class="pitem' + (it.uid === justAddedUid ? ' just-added' : '') + '" data-uid="' + it.uid + '">' +
        '<span class="pitem-time">' + esc(it.hours.replace(/\s*(小时|分钟).*/, '') || '—') + '</span>' +
        iconHTML +
        '<div class="pitem-body">' +
          '<p class="pitem-name">' + esc(it.name) + '</p>' +
          '<div class="pitem-meta">' +
            '<span class="pitem-tag">' + esc(it.cat) + '</span>' +
            '<span>📍 ' + esc(it.district) + '</span>' +
            '<span>⏱ ' + esc(it.hours) + '</span>' +
            '<span>' + (it.price > 0 ? '¥' + fmtMoney(it.price) : '免费') + '</span>' +
            (it.best ? '<span>🕐 ' + esc(it.best) + '</span>' : '') +
          '</div>' +
          (it.note ? '<p class="pitem-note">📌 ' + esc(it.note) + '</p>' : '') +
        '</div>' +
        '<div class="pitem-actions">' +
          '<button class="pi-btn js-up" ' + (idx <= 0 ? 'disabled' : '') + ' title="上移" aria-label="上移">↑</button>' +
          '<button class="pi-btn js-down" ' + (idx >= list.length - 1 ? 'disabled' : '') + ' title="下移" aria-label="下移">↓</button>' +
          '<button class="pi-btn js-move" title="移到其他天" aria-label="移到其他天">⇥</button>' +
          '<button class="pi-btn pi-del js-remove" title="移除" aria-label="移除">✕</button>' +
        '</div>' +
      '</div>';
  }

  function costOf(it) {
    return it.cat === '美食' ? (it.price || 0) : (it.price || 0);
  }

  /* ---------- 统计 ---------- */
  function renderStats() {
    var totalCost = calcCost().total;
    var totalHours = items.reduce(function (a, it) { return a + parseHours(it.hours); }, 0);

    setText('#sCount', items.length);
    setText('#sDays', dayCount);
    setText('#sBudget', '¥' + fmtMoney(totalCost));
    setText('#sHours', fmtHours(totalHours).replace(' 小时', 'h'));
  }

  function calcCost() {
    var ticket = 0, food = 0;
    items.forEach(function (it) {
      if (it.cat === '美食') food += it.price || 0;
      else ticket += it.price || 0;
    });
    var transport = items.length * 15;
    var nights = Math.max(0, dayCount - 1);
    var hotel = nights * 260;
    return { ticket: ticket, food: food, transport: transport, hotel: hotel,
             total: ticket + food + transport + hotel, nights: nights };
  }

  function renderCost() {
    var c = calcCost();
    setText('#cTicket', '¥' + fmtMoney(c.ticket));
    setText('#cFood', '¥' + fmtMoney(c.food));
    setText('#cTransport', '¥' + fmtMoney(c.transport));
    setText('#cHotel', '¥' + fmtMoney(c.hotel));
    setText('#cTotal', '¥' + fmtMoney(c.total));

    var note = $('.cost-note');
    if (note) {
      note.textContent = '交通按每条目 ¥15 估算；住宿按每晚 ¥260、共 ' + c.nights + ' 晚估算（当日往返不计）。仅供预算参考。';
    }
  }

  function renderTime() {
    var totalHours = items.reduce(function (a, it) { return a + parseHours(it.hours); }, 0);
    var avgHours = dayCount ? totalHours / dayCount : 0;
    var avgItems = dayCount ? items.length / dayCount : 0;

    var level = '轻松';
    if (avgHours > 7) level = '紧凑';
    else if (avgHours > 4) level = '适中';

    setText('#tTotal', fmtHours(totalHours));
    setText('#tAvg', fmtHours(avgHours));
    setText('#tAvg', fmtHours(avgHours) + ' / 天');
    setText('#tItems', (Math.round(avgItems * 10) / 10) + ' 个 / 天');
    setText('#tLevel', level);

    var bar = $('#intBar');
    if (bar) {
      var pct = Math.min(100, Math.round((avgHours / 10) * 100));
      bar.style.setProperty('--w', pct + '%');
    }
  }

  /* ---------- 建议时间表 ---------- */
  function buildSchedule() {
    var result = [];
    var START = 9 * 60; /* 09:00 */
    var TRANSIT = 30;   /* 条目间交通 30 分钟 */

    for (var d = 1; d <= dayCount; d++) {
      var list = items.filter(function (it) { return it.day === d; });
      if (!list.length) continue;

      var clock = START;
      var rows = [];
      list.forEach(function (it) {
        var dur = parseHours(it.hours) * 60;
        rows.push({ time: fmtTime(clock), name: it.name, meta: it.hours + (it.best ? ' · ' + it.best : '') });
        clock += dur + TRANSIT;
      });
      result.push({ day: d, rows: rows, end: fmtTime(Math.max(START, clock - TRANSIT)) });
    }
    return result;
  }

  function renderTimeline() {
    var tl = $('#timeline');
    if (!tl) return;
    var sched = buildSchedule();

    if (!sched.length) {
      tl.innerHTML = '<li class="tl-empty">添加条目后自动生成</li>';
      return;
    }

    tl.innerHTML = sched.map(function (day) {
      return '<li class="tl-day">Day ' + day.day + ' · 预计 ' + day.end + ' 结束</li>' +
        day.rows.map(function (r) {
          return '<li class="tl-item">' +
            '<span class="tl-time">' + r.time + '</span>' +
            '<div class="tl-body"><b>' + esc(r.name) + '</b><small>' + esc(r.meta) + '</small></div>' +
          '</li>';
        }).join('');
    }).join('');
  }

  /* ============================================================
     4. 交互：天数 / 排序 / 移除 / 移动
     ============================================================ */
  if (daysBar) {
    daysBar.addEventListener('click', function (e) {
      var chip = e.target.closest('.day-chip');
      if (!chip) return;
      activeDay = parseInt(chip.getAttribute('data-day'), 10) || 1;
      render();
    });
  }

  if (daysWrap) {
    daysWrap.addEventListener('click', function (e) {
      var item = e.target.closest('.pitem');
      var uid = item ? item.getAttribute('data-uid') : null;

      var delDay = e.target.closest('.js-del-day');
      if (delDay) {
        removeDay(parseInt(delDay.getAttribute('data-day'), 10));
        return;
      }

      var addItem = e.target.closest('.js-add-item');
      if (addItem) {
        openAdd(parseInt(addItem.getAttribute('data-day'), 10));
        return;
      }

      if (!uid) return;

      if (e.target.closest('.js-up'))      move(uid, -1);
      else if (e.target.closest('.js-down')) move(uid, 1);
      else if (e.target.closest('.js-move')) moveDay(uid);
      else if (e.target.closest('.js-remove')) remove(uid);
    });
  }

  function findIndex(uid) {
    for (var i = 0; i < items.length; i++) if (items[i].uid === uid) return i;
    return -1;
  }

  function move(uid, delta) {
    var it = items[findIndex(uid)];
    if (!it) return;
    var sameDay = items.filter(function (x) { return x.day === it.day; });
    var pos = sameDay.findIndex(function (x) { return x.uid === uid; });
    var target = sameDay[pos + delta];
    if (!target) return;

    /* 在全局数组中交换两者位置 */
    var a = findIndex(it.uid), b = findIndex(target.uid);
    var tmp = items[a]; items[a] = items[b]; items[b] = tmp;

    save(); render();
  }

  function moveDay(uid) {
    var it = items[findIndex(uid)];
    if (!it) return;
    var next = it.day >= dayCount ? 1 : it.day + 1;
    it.day = next;
    activeDay = next;
    save(); render();
    toast('已移到 Day ' + next);
  }

  function remove(uid) {
    var i = findIndex(uid);
    if (i === -1) return;
    var name = items[i].name;
    items.splice(i, 1);
    save(); render();
    toast('已移除「' + name + '」');
  }

  function addDay() {
    if (dayCount >= 7) { toast('最多支持 7 天行程', true); return; }
    dayCount++;
    activeDay = dayCount;
    save(); render();
    toast('已添加 Day ' + dayCount);
  }

  function removeDay(d) {
    if (dayCount <= 1) return;
    var count = items.filter(function (it) { return it.day === d; }).length;
    if (count && !window.confirm('删除 Day ' + d + ' 会同时删除其中 ' + count + ' 个行程，确定吗？')) return;

    items = items.filter(function (it) { return it.day !== d; });
    items.forEach(function (it) {
      if (it.day > d) it.day--;
    });
    dayCount--;
    if (activeDay === d) activeDay = Math.min(d, dayCount);
    else if (activeDay > d) activeDay--;
    save(); render();
    toast('已删除 Day ' + d);
  }

  /* 自动排序：同区域聚合，减少折返 */
  function autoSort() {
    if (items.length < 2) { toast('行程不足 2 个条目，无需排序'); return; }

    var areaOrder = {};
    var n = 0;
    items.forEach(function (it) {
      if (!(it.district in areaOrder)) areaOrder[it.district] = n++;
    });

    for (var d = 1; d <= dayCount; d++) {
      var list = items.filter(function (it) { return it.day === d; });
      list.sort(function (a, b) {
        var da = areaOrder[a.district], db = areaOrder[b.district];
        if (da !== db) return da - db;
        return (a.best || '').localeCompare(b.best || '');
      });
      /* 写回 */
      var k = 0;
      items.forEach(function (it, i) {
        if (it.day === d) items[i] = list[k++];
      });
    }
    save(); render();
    toast('已按区域聚合排序，减少折返路程 ⚡');
  }

  /* ============================================================
     5. 添加地点对话框
     ============================================================ */
  var  addDialog = $('#addDialog');
  var addForm = $('#addForm');

  function openAdd(targetDay) {
    if (!addDialog) return;
    var sel = $('#aDay');
    if (sel) {
      sel.innerHTML = '';
      for (var i = 1; i <= dayCount; i++) {
        var o = document.createElement('option');
        o.value = i; o.textContent = 'Day ' + i;
        if (i === (targetDay || activeDay)) o.selected = true;
        sel.appendChild(o);
      }
    }
    if (typeof addDialog.showModal === 'function') addDialog.showModal();
    else addDialog.setAttribute('open', '');
    setTimeout(function () { var n = $('#aName'); if (n) n.focus(); }, 30);
    reportHeight();
  }

  function closeAdd() {
    if (!addDialog) return;
    if (typeof addDialog.close === 'function') addDialog.close();
    else addDialog.removeAttribute('open');
  }

  if (addForm) {
    addForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('#aName').value.trim();
      if (name.length < 2) {
        $('#aName').focus();
        toast('地点名称至少 2 个字符', true);
        return;
      }

      var day = parseInt($('#aDay').value, 10) || 1;
      var uid = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

      items.push({
        uid: uid,
        refId: null,
        name: name,
        cat: $('#aCat').value,
        district: $('#aDistrict').value.trim() || '渝中区',
        price: Math.round(Math.max(0, Number($('#aPrice').value) || 0) * 100) / 100,
        hours: (Math.max(0.5, Number($('#aHours').value) || 1.5)) + ' 小时',
        best: '',
        icon: iconFor($('#aCat').value),
        note: $('#aNote').value.trim(),
        day: day,
        addedAt: Date.now()
      });

      justAddedUid = uid;
      activeDay = day;
      save();
      render();
      justAddedUid = null;

      addForm.reset();
      closeAdd();
      toast('已添加「' + name + '」到 Day ' + day);
    });
  }

  function iconFor(cat) {
    return { '网红打卡': '📸', '人文历史': '🏛️', '自然风光': '⛰️',
             '城市地标': '🏙️', '美食': '🍜', '购物': '🛍️' }[cat] || '📍';
  }

  $('#adClose').addEventListener('click', closeAdd);
  $('#adCancel').addEventListener('click', closeAdd);
  if (addDialog) {
    addDialog.addEventListener('click', function (e) { if (e.target === addDialog) closeAdd(); });
    addDialog.addEventListener('close', reportHeight);
  }

  $('#btnAdd').addEventListener('click', openAdd);
  $('#btnEmptyAdd').addEventListener('click', openAdd);
  $('#btnAddDay').addEventListener('click', addDay);
  $('#btnAuto').addEventListener('click', autoSort);

  $('#btnClear').addEventListener('click', function () {
    if (!items.length) { toast('行程已经是空的'); return; }
    if (!window.confirm('确定清空全部 ' + items.length + ' 个行程条目吗？')) return;
    items = [];
    save(); render();
    toast('已清空行程');
  });

  /* ============================================================
     6. 导出
     ============================================================ */
  function planText() {
    var lines = [];
    lines.push('【山城漫游 · 我的重庆行程单】');
    lines.push('共 ' + items.length + ' 个安排 · ' + dayCount + ' 天 · 预估 ¥' + calcCost().total);
    lines.push('');

    var sched = buildSchedule();
    sched.forEach(function (day) {
      lines.push('—— Day ' + day.day + ' ——');
      day.rows.forEach(function (r) {
        lines.push('  ' + r.time + '  ' + r.name + '  (' + r.meta + ')');
      });
      lines.push('  预计 ' + day.end + ' 结束');
      lines.push('');
    });

    var c = calcCost();
    lines.push('费用测算：门票 ¥' + c.ticket + ' / 餐饮 ¥' + c.food +
               ' / 交通 ¥' + c.transport + ' / 住宿 ¥' + c.hotel + ' = 合计 ¥' + c.total);
    lines.push('（由「山城漫游 · 行程规划台」生成）');
    return lines.join('\n');
  }

  $('#btnCopyPlan').addEventListener('click', function () {
    if (!items.length) { toast('行程为空，没有可复制的内容', true); return; }
    copyText(planText()).then(function () {
      toast('行程单已复制到剪贴板');
    }).catch(function () {
      toast('复制失败，请手动导出', true);
    });
  });

  /* ---------- 导出下拉菜单（取代 window.prompt） ---------- */
  var btnExport = $('#btnExport');
  var exportMenu = $('#exportMenu');

  function closeExportMenu() {
    if (!exportMenu) return;
    exportMenu.hidden = true;
    if (btnExport) btnExport.setAttribute('aria-expanded', 'false');
  }
  function toggleExportMenu() {
    if (!exportMenu) return;
    if (!items.length) { toast('行程为空，没有可导出的内容', true); return; }
    var willOpen = exportMenu.hidden;
    exportMenu.hidden = !willOpen;
    if (btnExport) btnExport.setAttribute('aria-expanded', String(willOpen));
    if (willOpen) {
      var first = exportMenu.querySelector('.em-item');
      if (first) first.focus();
    }
  }

  if (btnExport && exportMenu) {
    btnExport.addEventListener('click', function (e) {
      e.stopPropagation();
      toggleExportMenu();
    });

    exportMenu.addEventListener('click', function (e) {
      var item = e.target.closest('.em-item');
      if (!item) return;
      e.stopPropagation();
      var act = item.getAttribute('data-act');
      closeExportMenu();

      if (act === 'json') {
        exportJSON();
      } else if (act === 'copy') {
        copyText(planText()).then(function () {
          toast('行程单已复制到剪贴板');
        }).catch(function () { toast('复制失败', true); });
      } else if (act === 'print') {
        window.print();
      }
    });

    /* 点击外部 / Esc 关闭 */
    document.addEventListener('click', closeExportMenu);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && exportMenu && !exportMenu.hidden) {
        closeExportMenu();
        if (btnExport) btnExport.focus();
      }
    });
  }

  function exportJSON() {
    try {
      var payload = {
        app: 'planner · 行程规划台',
        version: 1,
        exportedAt: new Date().toISOString(),
        dayCount: dayCount,
        cost: calcCost(),
        items: items
      };
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'chongqing-trip-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
      toast('已导出 JSON 行程备份');
    } catch (e) {
      toast('导出失败：' + e.message, true);
    }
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

  /* ============================================================
     7. 跨模块联动
     ============================================================ */
  window.addEventListener('message', function (e) {
    if (e.data && e.data.type === 'trip:refresh') {
      items = readJSON(K_ITEMS, []);
      items = items.map(function (it, i) {
        return {
          uid: it.uid || ('r' + Date.now().toString(36) + i),
          refId: it.refId || null,
          name: it.name || '未命名地点',
          cat: it.cat || '其他',
          district: it.district || '渝中区',
          price: Number(it.price) || 0,
          hours: it.hours || '1.5 小时',
          best: it.best || '',
          icon: it.icon || '📍',
          note: it.note || '',
          day: clampDay(it.day),
          addedAt: it.addedAt || Date.now()
        };
      });
      save(); render();
      toast('已同步来自「山城图鉴」的行程更新');
    }
  });

  window.addEventListener('storage', function (e) {
    if (e.key === K_ITEMS) {
      items = readJSON(K_ITEMS, []);
      render();
    }
    if (e.key === K_DAYS) {
      dayCount = readJSON(K_DAYS, 2);
      render();
    }
  });

  /* ============================================================
     8. 主题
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

  /* ============================================================
     9. Toast + 工具
     ============================================================ */
  var toastEl = $('#toast');
  var toastTimer = null;
  function toast(msg, isErr) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.toggle('is-err', !!isErr);
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2600);
    reportHeight();
  }

  function setText(sel, v) {
    var el = $(sel);
    if (el) el.textContent = v;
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
  save();
  render();
})();
