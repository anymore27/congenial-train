/* ============================================================
   山城漫游 · 重庆文旅平台 —— 主控页脚本
   职责：导航 / 选项卡调度 / iframe 嵌入 / 跨模块消息路由
   ============================================================ */
(function () {
  'use strict';

  /* ---------- 模块配置表（分开部署时只需修改这里） ---------- */
  var MODULES = {
    discover: { url: 'modules/discover/index.html', title: '山城图鉴' },
    planner:  { url: 'modules/planner/index.html',  title: '行程规划台' },
    interact: { url: 'modules/interact/index.html', title: '山城互动' }
  };

  var DEFAULT_MODULE = 'discover';
  var FRAME_MIN_H = 560;
  var FRAME_MAX_H = 1800;

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  /* 滚动到元素（兼容未实现 scrollIntoView 的环境，绝不抛错） */
  function scrollToEl(el) {
    if (!el) return;
    if (typeof el.scrollIntoView === 'function') {
      try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      catch (e) { try { el.scrollIntoView(); } catch (e2) {} }
    } else if (typeof el.offsetTop === 'number') {
      try { window.scrollTo(0, el.offsetTop); } catch (e) {}
    }
  }

  /* ============================================================
     1. 顶部导航
     ============================================================ */
  var header = $('#siteHeader');
  var navToggle = $('#navToggle');
  var mainNav = $('#mainNav');

  /*
   * ⚠ 导航高亮所需的区块 id 必须在首次调用 onScroll() 之前初始化。
   *    （var 有提升但未赋值，提前读会得到 undefined 并抛错中断整个 IIFE）
   */
  var navLinks = $$('.nav-link');
  var sectionIds = navLinks
    .map(function (a) { return a.getAttribute('href'); })
    .filter(function (h) { return h && h.length > 1 && h.charAt(0) === '#'; })
    .map(function (h) { return h.slice(1); });

  function onScroll() {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 12);
    highlightNav();
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (navToggle && mainNav) {
    navToggle.addEventListener('click', function () {
      var open = mainNav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
    });
    mainNav.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        mainNav.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('click', function (e) {
      if (!mainNav.classList.contains('is-open')) return;
      if (mainNav.contains(e.target) || navToggle.contains(e.target)) return;
      mainNav.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mainNav.classList.contains('is-open')) {
        mainNav.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.focus();
      }
    });
  }

  function highlightNav() {
    /* 防御性兑底：即使未初始化也不抛错 */
    if (!sectionIds || !sectionIds.length) return;
    var pos = window.scrollY + window.innerHeight * 0.32;
    var current = sectionIds[0];
    sectionIds.forEach(function (id) {
      var el = document.getElementById(id);
      if (el && el.offsetTop <= pos) current = id;
    });
    navLinks.forEach(function (a) {
      a.classList.toggle('is-active', a.getAttribute('href') === '#' + current);
    });
  }

  /* ============================================================
     2. 滚动入场
     ============================================================ */
  (function initReveal() {
    var targets = $$('.row, .sec-head, .blueprint, .arch-side, .about, .window');
    targets.forEach(function (el, i) {
      el.classList.add('reveal');
      el.setAttribute('data-delay', String(i % 3));
    });

    if (!('IntersectionObserver' in window)) {
      targets.forEach(function (el) { el.classList.add('in-view'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    targets.forEach(function (el) { io.observe(el); });
  })();

  /* ============================================================
     3. iframe 调度
     ============================================================ */
  var frame = $('#labFrame');
  var frameWrap = $('#labFrameWrap');
  var loading = $('#labLoading');
  var urlLabel = $('#labUrl');
  var tabs = $$('.win-tab');
  var currentKey = DEFAULT_MODULE;
  var loadTimer = null;

  function setLoading(on) {
    if (loading) loading.classList.toggle('is-on', !!on);
    if (frame) frame.classList.toggle('is-swapping', !!on);
  }

  function selectModule(key, opts) {
    opts = opts || {};
    var mod = MODULES[key];
    if (!mod || !frame) return;

    tabs.forEach(function (t) {
      var active = t.getAttribute('data-key') === key;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
      t.setAttribute('tabindex', active ? '0' : '-1');
    });

    if (urlLabel) urlLabel.textContent = mod.url;
    frame.setAttribute('title', mod.title);

    if (currentKey === key && !opts.force) return;
    currentKey = key;

    setLoading(true);
    clearTimeout(loadTimer);
    loadTimer = setTimeout(function () { setLoading(false); }, 2600);

    try { localStorage.setItem('cqtrip.activeModule', key); } catch (e) {}

    frame.src = mod.url;
    frame.style.height = '';
  }

  if (frame) {
    frame.addEventListener('load', function () {
      clearTimeout(loadTimer);
      setLoading(false);
      try {
        frame.contentWindow.postMessage({ type: 'lab:requestHeight' }, '*');
      } catch (e) {}
    });
    frame.addEventListener('error', function () {
      clearTimeout(loadTimer);
      setLoading(false);
    });
  }

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      selectModule(tab.getAttribute('data-key'));
    });
    tab.addEventListener('keydown', function (e) {
      var keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
      if (keys.indexOf(e.key) === -1) return;
      e.preventDefault();
      var idx = tabs.indexOf(tab);
      var next = idx;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabs.length - 1;
      tabs[next].focus();
      selectModule(tabs[next].getAttribute('data-key'));
    });
  });

  /* 服务卡片上的「打开 X」按钮 */
  $$('[data-open]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.getAttribute('data-open');
      selectModule(key, { force: true });
      var lab = document.getElementById('lab');
      scrollToEl(lab);
    });
  });

  /* 整张服务卡片可点击 / 可键盘触发（避免点标题图标没反应） */
  $$('.row').forEach(function (card) {
    var trigger = card.querySelector('[data-open]');
    if (!trigger) return;
    card.classList.add('is-clickable');
    card.setAttribute('tabindex', '0');
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', (card.querySelector('h3') || {}).textContent + ' — 点击打开');
    card.addEventListener('click', function (e) {
      if (e.target.closest('button, a, input, select, textarea')) return;
      trigger.click();
    });
    card.addEventListener('keydown', function (e) {
      if (e.target !== card) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        trigger.click();
      }
    });
  });

  /* ============================================================
     4. 工具条
     ============================================================ */
  var btnReload = $('#btnReload');
  var btnExternal = $('#btnExternal');
  var btnFull = $('#btnFull');

  if (btnReload) {
    btnReload.addEventListener('click', function () {
      selectModule(currentKey, { force: true });
    });
  }

  if (btnExternal) {
    btnExternal.addEventListener('click', function () {
      var mod = MODULES[currentKey];
      if (mod) window.open(mod.url, '_blank', 'noopener');
    });
  }

  if (btnFull) {
    btnFull.addEventListener('click', function () {
      var el = frameWrap || frame;
      if (!el) return;
      var doc = document;
      if (doc.fullscreenElement || doc.webkitFullscreenElement) {
        (doc.exitFullscreen || doc.webkitExitFullscreen || function () {}).call(doc);
      } else {
        var req = el.requestFullscreen || el.webkitRequestFullscreen;
        if (req) req.call(el);
      }
    });
  }

  /* ============================================================
     5. postMessage：高度同步 + 跨模块消息路由
     ------------------------------------------------------------
     子模块 → 父页面
       { type: 'lab:height', height: <number> }
       { type: 'trip:added',  item: {...} }     图鉴加入行程
       { type: 'stamp:changed' }                打卡状态变化
     父页面 → 子模块
       { type: 'lab:requestHeight' }
       { type: 'trip:refresh' }                 通知规划台刷新
     ============================================================ */
  window.addEventListener('message', function (e) {
    var data = e.data;
    if (!data || typeof data !== 'object') return;

    if (data.type === 'lab:height') {
      var h = parseInt(data.height, 10);
      if (!isFinite(h) || h <= 0) return;
      h = Math.max(FRAME_MIN_H, Math.min(FRAME_MAX_H, h));
      if (frame) frame.style.height = h + 'px';
      return;
    }

    /* 模块间导航（子模块请求切换到另一个模块） */
    if (data.type === 'nav:module') {
      if (MODULES[data.key]) {
        selectModule(data.key, { force: true });
        var labSec = document.getElementById('lab');
        scrollToEl(labSec);
      }
      return;
    }

    /* 子模块内部锚点跳转时，确保体验中心在视野内（否则看起来像没反应） */
    if (data.type === 'lab:anchor') {
      var labArea = document.getElementById('lab');
      if (labArea) {
        var r = labArea.getBoundingClientRect();
        if (r.bottom < 140 || r.top > window.innerHeight - 140) {
          scrollToEl(labArea);
        }
      }
      return;
    }

    /* 图鉴 → 规划台 联动 */
    if (data.type === 'trip:added') {
      selectModule('planner');
      /* 等 iframe 加载完成后通知其刷新 */
      var notify = function () {
        try {
          frame.contentWindow.postMessage({ type: 'trip:refresh' }, '*');
        } catch (err) {}
      };
      if (frame) {
        frame.addEventListener('load', function once() {
          frame.removeEventListener('load', once);
          notify();
        });
        setTimeout(notify, 700);
      }
      return;
    }

    /* 其余消息交给当前子模块自行处理 */
    if (data.type === 'stamp:changed') {
      try {
        frame.contentWindow.postMessage({ type: 'stamp:refresh' }, '*');
      } catch (err) {}
    }
  });

  /* ============================================================
     6. 视频位：素材缺失时友好降级（不报错、不空屏）
     ============================================================ */
  (function initVideo() {
    var video = document.querySelector('.vframe video');
    if (!video) return;
    var frameEl = video.closest('.vframe');
    if (!frameEl) return;

    function markEmpty() {
      frameEl.classList.add('is-empty');
    }
    /* <video> 自身的 error；<source> 的 error 用捕获阶段听 */
    video.addEventListener('error', markEmpty, true);
    Array.prototype.forEach.call(video.querySelectorAll('source'), function (s) {
      s.addEventListener('error', function () {
        /* 所有 source 都失败时才标记 */
        if (video.networkState === 3 || video.readyState === 0) markEmpty();
      });
    });

    var titleEl = document.getElementById('videoTitle');
    var labelEl = frameEl.querySelector('.vlabel');

    /* 分镜点击 → 切换到对应视频 */
    $$('.vclip').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var src = btn.getAttribute('data-src');
        var title = btn.getAttribute('data-title') || '山城视频';
        if (!src) return;

        $$('.vclip').forEach(function (clip) {
          var active = clip === btn;
          clip.classList.toggle('is-active', active);
          clip.setAttribute('aria-pressed', String(active));
        });
        if (titleEl) titleEl.textContent = title;
        if (labelEl) labelEl.textContent = title;

        try {
          video.pause();
          frameEl.classList.remove('is-empty');
          video.src = src;
          video.load();
          var p = video.play();
          if (p && p.catch) p.catch(function () {});
        } catch (e) {}
      });
    });
  })();

  /* ============================================================
     7. 杂项
     ============================================================ */
  var yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  (function restoreModule() {
    var saved = null;
    try { saved = localStorage.getItem('cqtrip.activeModule'); } catch (e) {}
    selectModule((saved && MODULES[saved]) ? saved : DEFAULT_MODULE, { force: true });
  })();

})();
