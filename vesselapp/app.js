/*
 * Copyright 2026 The Vessel Authors
 * SPDX-License-Identifier: Apache-2.0
 *
 * Landing-page behaviour: language switch, hero particles, the Vessel UI
 * simulator, the network-isolation canvas, and the compatibility boards.
 * No dependencies, no network calls, no tracking.
 */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var L = 'en';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var T = function (en, zh) { return L === 'zh' ? zh : en; };

  /* ================= language ================= */
  function setLang(lang) {
    L = lang;
    root.setAttribute('data-lang', lang);
    root.setAttribute('lang', lang === 'zh' ? 'zh-Hans' : 'en');
    $$('[data-setlang]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.setlang === lang));
    });
    try { localStorage.setItem('vessel-lang', lang); } catch (e) {}
    renderAll();
  }
  $$('[data-setlang]').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.dataset.setlang); });
  });

  /* ================= nav ================= */
  var nav = $('#nav');
  var onScroll = function () { nav.classList.toggle('is-stuck', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ================= reveal on scroll ================= */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    $$('.rv').forEach(function (el) { io.observe(el); });
  } else {
    $$('.rv').forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ================= hero particles ================= */
  (function heroParticles() {
    var cv = $('#particles');
    if (!cv) return;
    var ctx = cv.getContext('2d');
    var dots = [], w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var mouse = { x: -9999, y: -9999 };

    function resize() {
      var r = cv.parentElement.getBoundingClientRect();
      w = r.width; h = r.height;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.max(18, Math.min(46, Math.round(w / 26)));
      dots = [];
      for (var i = 0; i < n; i++) {
        dots.push({
          x: Math.random() * w, y: Math.random() * h,
          s: 4 + Math.random() * 12,
          vx: (Math.random() - 0.5) * 0.18, vy: -0.08 - Math.random() * 0.22,
          r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.004,
          c: Math.random() > 0.62 ? 'rgba(255,138,61,' : 'rgba(36,87,245,',
          a: 0.07 + Math.random() * 0.16
        });
      }
    }

    function frame() {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < dots.length; i++) {
        var d = dots[i];
        d.x += d.vx; d.y += d.vy; d.r += d.vr;
        var dx = d.x - mouse.x, dy = d.y - mouse.y, dist2 = dx * dx + dy * dy;
        if (dist2 < 14000) {
          var f = (14000 - dist2) / 14000 * 0.5;
          d.x += dx / Math.sqrt(dist2 + 1) * f;
          d.y += dy / Math.sqrt(dist2 + 1) * f;
        }
        if (d.y < -30) { d.y = h + 20; d.x = Math.random() * w; }
        if (d.x < -30) d.x = w + 20;
        if (d.x > w + 30) d.x = -20;
        ctx.save();
        ctx.translate(d.x, d.y); ctx.rotate(d.r);
        ctx.fillStyle = d.c + d.a + ')';
        var s = d.s, rr = s * 0.32;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(-s / 2, -s / 2, s, s, rr);
        else ctx.rect(-s / 2, -s / 2, s, s);
        ctx.fill();
        ctx.restore();
      }
      if (!reduce) requestAnimationFrame(frame);
    }

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', function (e) {
      var r = cv.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    resize();
    frame();
  })();

  /* ================= clock ================= */
  (function clock() {
    var el = $('#clock');
    if (!el) return;
    var tick = function () {
      var d = new Date();
      el.textContent = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
    };
    tick(); setInterval(tick, 20000);
  })();

  /* ================= the Vessel UI simulator ================= */
  var APPS = [
    {
      id: 'chatty', name: 'Chatty', zhName: 'Chatty 聊天',
      kind: ['Messaging', '聊天'], color: '#2457f5', letter: 'C',
      verdict: 'ok',
      why: ['Everything this app uses is supported in the Vessel space.', '这个应用用到的能力，Vessel 空间都支持。'],
      space: 'vessel', multi: true
    },
    {
      id: 'notely', name: 'Notely', zhName: 'Notely 笔记',
      kind: ['Notes · open source', '笔记 · 开源'], color: '#157a52', letter: 'N',
      verdict: 'ok',
      why: ['A small open-source app. These run on every supported API level.', '一个小型开源应用，在所有支持的 API 版本上都能跑。'],
      space: 'vessel', multi: true
    },
    {
      id: 'lumen', name: 'Lumen Mail', zhName: 'Lumen 邮箱',
      kind: ['Mail · needs Google sign-in', '邮件 · 需要 Google 登录'], color: '#e2691b', letter: 'L',
      verdict: 'warn',
      why: ['It works, but some features will not.', '可以运行，但有些功能用不了。'],
      items: [
        ['Google sign-in and Play integrity are unavailable in the Vessel space', 'Vessel 空间里无法使用 Google 登录与 Play 完整性校验'],
        ['Push messages arrive only while the instance is running', '推送消息只在副本运行时才会到达'],
        ['Its home-screen widget will not appear', '它的桌面小部件不会出现']
      ],
      space: 'system', multi: false
    },
    {
      id: 'vaultpay', name: 'VaultPay', zhName: 'VaultPay 支付',
      kind: ['Banking', '银行'], color: '#14246b', letter: 'V',
      verdict: 'stop',
      why: ['Refused: the app declares REQUIRE_SECURE_ENV.', '已拒绝：该应用声明了 REQUIRE_SECURE_ENV。'],
      items: [
        ['Vessel honours that declaration and will not load the app', 'Vessel 遵守这个声明，不会加载该应用'],
        ['It will not hide the virtual environment to get around the check', '它也不会为了绕过检查而隐藏虚拟环境'],
        ['Use the system space, or the app as installed on the phone', '请改用系统空间，或直接用手机上原本安装的那份']
      ],
      space: null, multi: false
    },
    {
      id: 'retro', name: 'RetroPlay', zhName: 'RetroPlay 游戏',
      kind: ['Game · 32-bit native code', '游戏 · 32 位原生代码'], color: '#9a5b00', letter: 'R',
      verdict: 'stop',
      why: ['Refused: 32-bit-only native libraries on a 64-bit-only device.', '已拒绝：仅含 32 位原生库，而本机只支持 64 位。'],
      items: [
        ['The check runs before anything is installed, so nothing is left behind', '检查在安装之前完成，不会留下任何残留'],
        ['Vessel also refuses 4 KB-aligned native code on a 16 KB-page device', '在 16 KB 页设备上，仅 4 KB 对齐的原生代码同样会被拒绝']
      ],
      space: null, multi: false
    }
  ];

  var state = { screen: 'library', picked: null, chosenSpace: null, instances: [], exitOn: false, running: null };

  function appById(id) { for (var i = 0; i < APPS.length; i++) if (APPS[i].id === id) return APPS[i]; return null; }
  function appName(a) { return L === 'zh' ? a.zhName : a.name; }

  function icoHTML(a, size) {
    var s = size || 40;
    return '<span class="approw__ico" style="background:' + a.color + ';width:' + s + 'px;height:' + s + 'px">' + a.letter + '</span>';
  }

  function show(screen) {
    state.screen = screen;
    $$('.pscreen').forEach(function (s) { s.classList.toggle('is-on', s.dataset.screen === screen); });
    $$('.ptab').forEach(function (t) {
      t.setAttribute('aria-pressed', String(t.dataset.tab === screen));
    });
    syncSteps();
  }

  function syncSteps() {
    var cur = 1;
    if (state.screen === 'picker') cur = 1;
    else if (state.screen === 'verdict') cur = state.chosenSpace ? 3 : 2;
    else if (state.instances.length >= 2 || state.running) cur = 4;
    else if (state.instances.length === 1) cur = 4;
    else cur = 1;
    $$('#steps li').forEach(function (li) {
      var n = Number(li.dataset.step);
      li.classList.toggle('is-on', n === cur);
      li.classList.toggle('is-done', n < cur);
    });
  }

  /* ---- picker ---- */
  function renderPicker() {
    var box = $('#pickerList');
    if (!box) return;
    box.innerHTML = APPS.map(function (a) {
      return '<button class="approw" data-pick="' + a.id + '">' + icoHTML(a) +
        '<span class="approw__tx"><b>' + appName(a) + '</b><span>' + (L === 'zh' ? a.kind[1] : a.kind[0]) + '</span></span>' +
        '<span class="approw__act">' + T('Check', '检查') + '</span></button>';
    }).join('');
  }

  /* ---- verdict ---- */
  function renderVerdict() {
    var box = $('#verdictBody');
    if (!box || !state.picked) return;
    var a = state.picked;
    var cls = a.verdict === 'ok' ? 'ok' : a.verdict === 'warn' ? 'warn' : 'stop';
    var tag = a.verdict === 'ok' ? T('Supported', '可运行')
      : a.verdict === 'warn' ? T('Partial', '部分可用') : T('Refused', '已拒绝');
    var icon = a.verdict === 'ok' ? '✓' : a.verdict === 'warn' ? '!' : '✕';

    var html = '<div style="display:flex;align-items:center;gap:11px;margin-bottom:14px">' +
      icoHTML(a, 44) + '<div><b style="font-size:16px">' + appName(a) + '</b>' +
      '<div style="font-size:12px;color:var(--ink-3)">' + (L === 'zh' ? a.kind[1] : a.kind[0]) + '</div></div></div>';

    html += '<div class="verdict verdict--' + cls + '">' +
      '<span class="verdict__tag">' + icon + ' ' + tag + '</span>' +
      '<p>' + (L === 'zh' ? a.why[1] : a.why[0]) + '</p>';
    if (a.items) {
      html += '<ul>' + a.items.map(function (it) { return '<li>' + (L === 'zh' ? it[1] : it[0]) + '</li>'; }).join('') + '</ul>';
    }
    html += '</div>';

    if (a.space) {
      html += '<p class="psub" style="margin:14px 2px 9px">' + T('Choose a space · Vessel recommends', '选择空间 · Vessel 的推荐是') +
        ' <b>' + (a.space === 'vessel' ? T('Vessel space', 'Vessel 空间') : T('system space', '系统空间')) + '</b></p>';
      html += spaceOpt('vessel', a);
      html += spaceOpt('system', a);
    }
    box.innerHTML = html;

    var btn = $('#confirmAdd');
    if (!a.space) {
      btn.disabled = true;
      btn.textContent = T('Cannot be added', '无法添加');
    } else {
      btn.disabled = false;
      btn.textContent = T('Add to Vessel', '添加到 Vessel');
    }
  }

  function spaceOpt(kind, a) {
    var sel = (state.chosenSpace || a.space) === kind;
    var title = kind === 'vessel' ? T('Vessel space', 'Vessel 空间') : T('System space (work profile)', '系统空间（工作资料）');
    var body;
    if (kind === 'vessel') {
      body = a.verdict === 'warn'
        ? T('Runs inside Vessel. The features above stay unavailable.', '在 Vessel 内运行，上面列出的功能仍然用不了。')
        : T('Runs inside Vessel’s own processes. Up to two instances.', '在 Vessel 自己的进程里运行，最多两个副本。');
    } else {
      body = T('Installed for real in a work profile. Google sign-in and push work; one copy only.', '真正安装进工作资料。Google 登录和推送可用，但只能一份。');
    }
    return '<div class="pcard pcard--opt' + (sel ? ' is-sel' : '') + '" data-space="' + kind + '">' +
      '<h5>' + title + (a.space === kind ? ' · ' + T('recommended', '推荐') : '') + '</h5><p>' + body + '</p></div>';
  }

  /* ---- library ---- */
  function renderLibrary() {
    var empty = $('#libEmpty'), list = $('#libList');
    if (!empty || !list) return;
    if (!state.instances.length) {
      empty.style.display = '';
      list.style.display = 'none';
      list.innerHTML = '';
      return;
    }
    empty.style.display = 'none';
    list.style.display = '';

    var head = '<p class="psub" style="margin:0 2px 12px">' +
      (L === 'zh'
        ? state.instances.length + ' 个副本 · 每个应用最多两个'
        : state.instances.length + (state.instances.length > 1 ? ' instances' : ' instance') + ' · up to two per app') +
      '</p>';

    var rows = state.instances.map(function (inst, i) {
      var a = appById(inst.app);
      var badge = inst.n === 1 ? '#2457f5' : '#ff8a3d';
      var sub = inst.space === 'system'
        ? T('System space · work profile', '系统空间 · 工作资料')
        : T('Vessel space', 'Vessel 空间') + ' · ' + T('instance', '副本') + ' ' + inst.n;
      var net = inst.net ? '<div style="font-size:11.5px;color:var(--ok);font-weight:650;margin-top:2px">● ' + T('network exit on', '网络出口已开') + '</div>' : '';
      return '<div class="inst">' +
        '<span class="inst__ico">' + icoHTML(a, 38) +
        '<span class="inst__badge" style="background:' + badge + '">' + inst.n + '</span></span>' +
        '<span class="approw__tx"><b>' + inst.label + '</b><span>' + sub + '</span>' + net + '</span>' +
        '<button class="inst__run" data-run="' + i + '">' + T('Open', '打开') + '</button></div>';
    }).join('');

    var extra = '';
    var seen = {};
    state.instances.forEach(function (i) { seen[i.app] = (seen[i.app] || 0) + 1; });
    Object.keys(seen).forEach(function (id) {
      var a = appById(id);
      var inVessel = state.instances.some(function (i) { return i.app === id && i.space === 'vessel'; });
      if (a.multi && seen[id] < 2 && inVessel) {
        extra += '<button class="pbtn pbtn--ghost" data-clone="' + id + '" style="margin-top:4px">' +
          T('＋ Another ' + a.name + ' instance', '＋ 再建一个' + a.zhName + '副本') + '</button>';
      }
    });
    list.innerHTML = head + rows + extra;
  }

  /* ---- guest overlay ---- */
  function openGuest(idx) {
    var inst = state.instances[idx];
    if (!inst) return;
    var a = appById(inst.app);
    state.running = idx;
    var view = $('#pview');
    var old = $('.guest', view);
    if (old) old.remove();

    var msgs = L === 'zh'
      ? [['系统', '已登录：' + inst.label], [appName(a), '这是副本 ' + inst.n + ' 自己的数据。'], [appName(a), '另一个副本看不到这里的任何内容。']]
      : [['System', 'Signed in as ' + inst.label], [appName(a), 'This is instance ' + inst.n + '’s own data.'], [appName(a), 'The other instance cannot see any of it.']];

    var el = document.createElement('div');
    el.className = 'guest';
    el.innerHTML =
      '<div class="guest__bar" style="background:' + a.color + '"><b>' + appName(a) + '</b>' +
      '<span style="margin-left:auto;font-size:11.5px;opacity:.85">' + inst.label + '</span></div>' +
      '<button class="guest__close" aria-label="close">✕</button>' +
      '<div class="guest__body">' + msgs.map(function (m, i) {
        return '<div class="guest__msg" style="animation-delay:' + (i * 0.18) + 's"><span>' + m[0] + '</span>' + m[1] + '</div>';
      }).join('') +
      (inst.net ? '<div class="guest__msg" style="animation-delay:.6s"><span>' + T('Network', '网络') + '</span>' +
        T('Leaving through your exit · 203.0.113.24', '通过你的出口访问网络 · 203.0.113.24') + '</div>' : '') +
      '</div>';
    view.appendChild(el);
    $('.guest__close', el).addEventListener('click', function () {
      el.remove(); state.running = null; syncSteps();
    });
    syncSteps();
  }

  /* ---- network screen ---- */
  function renderNet() {
    var box = $('#netBody');
    if (!box) return;
    if (!state.instances.length) {
      box.innerHTML = '<div class="pcard"><h5>' + T('No instances yet', '还没有副本') + '</h5><p>' +
        T('Add an app first, then give one of its instances its own network exit.', '先添加一个应用，再给它的某个副本配置独立网络出口。') + '</p></div>';
      return;
    }
    var html = '<div class="pcard"><h5>' + T('Exit', '出口') + '</h5><p>SOCKS5 · 127.0.0.1:7890 · ' +
      T('your own exit app or address', '你自己的出口应用或地址') + '</p>' +
      '<button class="inst__run" id="testExit" style="margin-top:10px">' + T('Test exit', '测试出口') + '</button>' +
      '<div id="testOut" style="font-size:12px;color:var(--ok);font-weight:650;margin-top:8px"></div></div>';

    html += state.instances.map(function (inst, i) {
      var a = appById(inst.app);
      var can = inst.space === 'vessel';
      return '<div class="pcard" style="display:flex;align-items:center;gap:11px">' +
        icoHTML(a, 34) +
        '<div style="flex:1"><h5>' + inst.label + '</h5><p>' +
        (can ? T('Vessel space · can use an exit', 'Vessel 空间 · 可使用出口')
             : T('System space · exits are not available here', '系统空间 · 此处不支持出口')) + '</p></div>' +
        (can ? '<label class="switch"><input type="checkbox" data-net="' + i + '"' + (inst.net ? ' checked' : '') +
          '><span class="switch__track" style="width:44px;height:26px"></span></label>' : '') +
        '</div>';
    }).join('');

    html += '<div class="pcard" style="background:var(--bg-2);border:0"><p>' +
      T('The rest of the phone is unchanged: no VPN, no tun interface, no system-wide setting. If the exit is unavailable, connections fail instead of going direct.',
        '手机其余部分完全不变：没有 VPN、没有 tun 网卡、不改全局设置。出口不可用时连接直接失败，不会转为直连。') + '</p></div>';
    box.innerHTML = html;
  }

  /* ---- limits screen ---- */
  function renderLimits() {
    var box = $('#limitsBody');
    if (!box) return;
    var items = [
      [['Not a security sandbox', '不是安全沙箱'], ['Apps in the Vessel space share one Linux UID with Vessel and with each other.', 'Vessel 空间里的应用与 Vessel、与彼此共用一个 Linux UID。']],
      [['Permissions are shared', '权限是共享的'], ['A permission you grant to Vessel is granted to every app in its space.', '你授予 Vessel 的权限，等于授予空间里的每个应用。']],
      [['No evasion', '不做规避'], ['Vessel does not hide from apps that detect virtual environments, and honours REQUIRE_SECURE_ENV.', 'Vessel 不会对检测虚拟环境的应用隐藏自己，并遵守 REQUIRE_SECURE_ENV。']],
      [['GMS features are limited', 'GMS 功能受限'], ['Google sign-in, push and integrity checks are Partial in the Vessel space — use the system space.', 'Google 登录、推送与完整性校验在 Vessel 空间中属于部分可用——请改用系统空间。']],
      [['Widgets and input methods', '小部件与输入法'], ['Home-screen widgets and keyboards cannot be provided from inside a Vessel instance.', 'Vessel 副本内无法向系统提供桌面小部件和输入法。']]
    ];
    box.innerHTML = '<p class="psub" style="margin:0 2px 12px">' +
      T('The app ships this list and shows it before you report a problem.', '应用内自带这份清单，并在你反馈问题前先给你看。') + '</p>' +
      items.map(function (it) {
        return '<div class="pcard"><h5>' + (L === 'zh' ? it[0][1] : it[0][0]) + '</h5><p>' + (L === 'zh' ? it[1][1] : it[1][0]) + '</p></div>';
      }).join('');
  }

  /* ---- simulator events ---- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-go],[data-pick],[data-space],[data-run],[data-clone],[data-tab],#confirmAdd,#testExit,#resetDemo,[data-copy]') : null;
    if (!t) return;

    if (t.dataset.go) { show(t.dataset.go); if (t.dataset.go === 'picker') renderPicker(); return; }

    if (t.dataset.tab) {
      var g = $('.guest'); if (g) { g.remove(); state.running = null; }
      show(t.dataset.tab);
      if (t.dataset.tab === 'network') renderNet();
      if (t.dataset.tab === 'limits') renderLimits();
      return;
    }

    if (t.dataset.pick) {
      state.picked = appById(t.dataset.pick);
      state.chosenSpace = state.picked.space;
      show('verdict'); renderVerdict();
      return;
    }

    if (t.dataset.space) { state.chosenSpace = t.dataset.space; renderVerdict(); return; }

    if (t.id === 'confirmAdd') {
      var a = state.picked;
      if (!a || !a.space) return;
      var sp = state.chosenSpace || a.space;
      if (state.instances.some(function (i) { return i.app === a.id; })) { show('library'); return; }
      state.instances.push({
        app: a.id, n: 1, space: sp, net: false,
        label: L === 'zh' ? a.zhName + ' · 工作' : a.name + ' · Work'
      });
      state.picked = null; state.chosenSpace = null;
      show('library'); renderLibrary();
      return;
    }

    if (t.dataset.clone) {
      var ca = appById(t.dataset.clone);
      state.instances.push({
        app: ca.id, n: 2, space: 'vessel', net: false,
        label: L === 'zh' ? ca.zhName + ' · 个人' : ca.name + ' · Personal'
      });
      renderLibrary(); syncSteps();
      return;
    }

    if (t.id === 'resetDemo') {
      var gg = $('.guest'); if (gg) gg.remove();
      state = { screen: 'library', picked: null, chosenSpace: null, instances: [], exitOn: false, running: null };
      show('library'); renderAll();
      return;
    }

    if (t.dataset.run) { openGuest(Number(t.dataset.run)); return; }

    if (t.id === 'testExit') {
      var out = $('#testOut');
      out.textContent = T('Testing…', '测试中…');
      out.style.color = 'var(--ink-3)';
      setTimeout(function () {
        out.style.color = 'var(--ok)';
        out.textContent = T('✓ Exit reachable · 203.0.113.24 · Singapore', '✓ 出口可用 · 203.0.113.24 · 新加坡');
      }, 700);
      return;
    }

    if (t.dataset.copy) {
      var pre = $('#code-' + t.dataset.copy);
      if (pre && navigator.clipboard) {
        navigator.clipboard.writeText(pre.innerText).then(function () {
          var old = t.textContent;
          t.textContent = T('Copied', '已复制');
          setTimeout(function () { t.textContent = old; }, 1400);
        });
      }
    }
  });

  document.addEventListener('change', function (e) {
    if (e.target.dataset && e.target.dataset.net !== undefined) {
      var i = Number(e.target.dataset.net);
      state.instances[i].net = e.target.checked;
      renderLibrary();
    }
  });

  /* ================= network canvas ================= */
  (function netViz() {
    var cv = $('#netcanvas');
    if (!cv) return;
    var ctx = cv.getContext('2d');
    var W = 760, H = 430, dpr = Math.min(window.devicePixelRatio || 1, 2);
    function sizeCanvas() {
      var r = cv.getBoundingClientRect();
      W = Math.max(520, Math.round(r.width));
      H = Math.round(W * 430 / 760);
      cv.width = W * dpr; cv.height = H * dpr;
      cv.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      nodes.phone = { x: Math.round(W * 0.17), y: H / 2 };
      nodes.net = { x: W - 120, y: 96 };
      nodes.exit = { x: W - 120, y: H - 96 };
    }
    var on = false;
    var pkts = [];
    var toggle = $('#netToggle');
    if (toggle) toggle.addEventListener('change', function () { on = toggle.checked; });

    var nodes = { phone: { x: 128, y: H / 2 }, net: { x: W - 120, y: 96 }, exit: { x: W - 120, y: H - 96 } };
    sizeCanvas();
    window.addEventListener('resize', function () { sizeCanvas(); pkts.length = 0; });

    function spawn() {
      // three sources inside the phone: browser, instance 1, instance 2
      var lanes = [
        { y: H / 2 - H * 0.21, kind: 'phone', color: '#8e9ab8' },
        { y: H / 2,            kind: 'inst1', color: '#2457f5' },
        { y: H / 2 + H * 0.21, kind: 'inst2', color: '#ff8a3d' }
      ];
      var lane = lanes[Math.floor(Math.random() * 3)];
      var viaExit = on && lane.kind === 'inst2';
      pkts.push({ t: 0, lane: lane, viaExit: viaExit, sp: 0.0055 + Math.random() * 0.0035 });
    }

    function bez(p0, p1, p2, t) {
      var u = 1 - t;
      return { x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x, y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y };
    }

    function roundRect(x, y, w, h, r) {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
      else ctx.rect(x, y, w, h);
    }

    function label(text, x, y, color, size) {
      ctx.fillStyle = color; ctx.font = '600 ' + (size || 12) + 'px -apple-system, "PingFang SC", system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(text, x, y);
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);

      // paths
      var lanesY = [H / 2 - H * 0.21, H / 2, H / 2 + H * 0.21];
      ctx.lineWidth = 1.4;
      lanesY.forEach(function (y, i) {
        var target = (on && i === 2) ? nodes.exit : nodes.net;
        var ctrl = { x: (nodes.phone.x + target.x) / 2, y: y };
        ctx.strokeStyle = (on && i === 2) ? 'rgba(255,138,61,.45)' : 'rgba(36,87,245,.18)';
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.moveTo(nodes.phone.x + 56, y);
        ctx.quadraticCurveTo(ctrl.x, ctrl.y, target.x - 46, target.y);
        ctx.stroke();
        ctx.setLineDash([]);
      });

      // phone
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#dde3f1'; ctx.lineWidth = 1.5;
      roundRect(nodes.phone.x - 56, H * 0.08, 112, H * 0.84, 22); ctx.fill(); ctx.stroke();
      label(L === 'zh' ? '你的手机' : 'Your phone', nodes.phone.x, H * 0.08 + 17, '#6a7390', 12);

      var rows = L === 'zh'
        ? ['浏览器 · 邮件', '副本 1', '副本 2']
        : ['Browser · mail', 'Instance 1', 'Instance 2'];
      var colors = ['#8e9ab8', '#2457f5', '#ff8a3d'];
      lanesY.forEach(function (y, i) {
        ctx.fillStyle = i === 2 && on ? '#fff4ec' : (i === 1 ? '#eef3ff' : '#f3f5fa');
        ctx.strokeStyle = i === 2 && on ? '#ffd3b0' : '#e3e7f2';
        roundRect(nodes.phone.x - 46, y - 20, 92, 40, 12); ctx.fill(); ctx.stroke();
        ctx.fillStyle = colors[i];
        roundRect(nodes.phone.x - 34, y - 7, 14, 14, 4); ctx.fill();
        ctx.fillStyle = '#39415c'; ctx.font = '600 10.5px -apple-system, "PingFang SC", system-ui, sans-serif';
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(rows[i], nodes.phone.x - 16, y);
      });

      // endpoints
      function endpoint(n, title, sub, color, bg) {
        ctx.fillStyle = bg; ctx.strokeStyle = color + '55'; ctx.lineWidth = 1.5;
        roundRect(n.x - 46, n.y - 40, 92, 80, 18); ctx.fill(); ctx.stroke();
        label(title, n.x, n.y - 8, color, 13);
        label(sub, n.x, n.y + 12, '#6a7390', 10.5);
      }
      endpoint(nodes.net, L === 'zh' ? '普通网络' : 'Normal', L === 'zh' ? '直连' : 'direct', '#2457f5', '#eef3ff');
      endpoint(nodes.exit, L === 'zh' ? '你的出口' : 'Your exit', on ? 'SOCKS5' : (L === 'zh' ? '未启用' : 'off'),
        on ? '#e2691b' : '#aab3c9', on ? '#fff4ec' : '#f3f5fa');

      // packets
      for (var i = pkts.length - 1; i >= 0; i--) {
        var p = pkts[i];
        p.t += p.sp;
        if (p.t >= 1) { pkts.splice(i, 1); continue; }
        var target = p.viaExit ? nodes.exit : nodes.net;
        var pos = bez({ x: nodes.phone.x + 56, y: p.lane.y },
                      { x: (nodes.phone.x + target.x) / 2, y: p.lane.y },
                      { x: target.x - 46, y: target.y }, p.t);
        ctx.fillStyle = p.viaExit ? '#ff8a3d' : p.lane.color;
        ctx.globalAlpha = Math.sin(p.t * Math.PI) * 0.9 + 0.1;
        ctx.beginPath(); ctx.arc(pos.x, pos.y, 4, 0, 6.3); ctx.fill();
        ctx.globalAlpha = 1;
      }

      if (Math.random() < 0.08) spawn();
      if (!reduce) requestAnimationFrame(draw);
    }
    draw();
    if (reduce) { for (var k = 0; k < 10; k++) spawn(); draw(); }
  })();

  /* ================= CTA canvas ================= */
  (function ctaCanvas() {
    var cv = $('#ctacanvas');
    if (!cv || reduce) return;
    var ctx = cv.getContext('2d');
    var pts = [], w, h;
    function resize() {
      var r = cv.getBoundingClientRect();
      w = cv.width = r.width; h = cv.height = r.height;
      pts = [];
      for (var i = 0; i < 34; i++) {
        pts.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - .5) * .25, vy: (Math.random() - .5) * .25 });
      }
    }
    function loop() {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        for (var j = i + 1; j < pts.length; j++) {
          var q = pts[j], dx = p.x - q.x, dy = p.y - q.y, d = dx * dx + dy * dy;
          if (d < 11000) {
            ctx.strokeStyle = 'rgba(255,255,255,' + (0.13 * (1 - d / 11000)) + ')';
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
          }
        }
        ctx.fillStyle = 'rgba(255,255,255,.4)';
        ctx.beginPath(); ctx.arc(p.x, p.y, 1.8, 0, 6.3); ctx.fill();
      }
      requestAnimationFrame(loop);
    }
    window.addEventListener('resize', resize);
    setTimeout(function () { resize(); loop(); }, 120);
  })();

  /* ================= compatibility boards ================= */
  var MATRIX = [
    { api: 31, name: ['Android 12', 'Android 12'], suite: 49, pass: 47, run: 57 },
    { api: 32, name: ['Android 12L', 'Android 12L'], suite: 49, pass: 48, run: 58 },
    { api: 33, name: ['Android 13', 'Android 13'], suite: 49, pass: 49, run: 58 },
    { api: 34, name: ['Android 14', 'Android 14'], suite: 49, pass: 47, run: 58 },
    { api: 35, name: ['Android 15', 'Android 15'], suite: 49, pass: 48, run: 58 },
    { api: 36, name: ['Android 16', 'Android 16'], suite: 49, pass: 49, run: 58 },
    { api: 37, name: ['Android 17', 'Android 17'], suite: 49, pass: 50, run: 58 },
    { api: 0, name: ['Pixel 7 · real device', 'Pixel 7 · 真机'], suite: 49, pass: 50, run: 59, real: true }
  ];

  var DEVICES = [
    { ok: true, n: ['Pixel 7 (Android 17, arm64)', 'Pixel 7（Android 17，arm64）'], s: ['Full suite and app corpus; the release build was regression-tested here', '完整套件与应用语料；发布版回归测试在这台机器上完成'] },
    { ok: false, n: ['Samsung · One UI', '三星 · One UI'], s: ['Power management and work-profile behaviour unverified', '省电策略与工作资料行为未验证'] },
    { ok: false, n: ['Xiaomi · HyperOS', '小米 · HyperOS'], s: ['Aggressive background limits unverified', '激进的后台限制未验证'] },
    { ok: false, n: ['OPPO · vivo · Honor', 'OPPO · vivo · 荣耀'], s: ['No run of any kind yet', '还没有任何一次运行记录'] },
    { ok: false, n: ['Motorola · Nothing · Sony', 'Motorola · Nothing · 索尼'], s: ['Closest to stock Android — quick wins likely', '最接近原生，大概率很快能跑通'] },
    { ok: false, n: ['A 16 KB-page real device', '一台 16 KB 页真机'], s: ['Verified on an emulator image only', '目前只在模拟器镜像上验证过'] },
    { ok: false, n: ['An arm64 phone that still runs 32-bit code', '仍能运行 32 位代码的 arm64 手机'], s: ['Needed for the 32-bit path; the helper APK is unbuilt', '32 位路径需要它；辅助 APK 还没构建'] },
    { ok: false, n: ['Tablets and foldables', '平板与折叠屏'], s: ['Large-screen layout and multi-window unverified', '大屏布局与多窗口未验证'] }
  ];

  function renderMatrix() {
    var box = $('#matrix');
    if (!box) return;
    box.innerHTML = MATRIX.map(function (m) {
      var pct = Math.round(m.pass / m.run * 100);
      return '<div class="mcell' + (m.real ? '' : '') + '">' +
        '<b>' + (L === 'zh' ? m.name[1] : m.name[0]) + '</b>' +
        '<span>' + (m.api ? 'API ' + m.api + ' · ' : '') + T('suite', '套件') + ' ' + m.suite + ' OK</span>' +
        '<span>' + T('apps', '应用') + ' ' + m.pass + '/' + m.run + '</span>' +
        '<div class="bar"><i data-w="' + pct + '"></i></div></div>';
    }).join('');
    requestAnimationFrame(function () {
      $$('#matrix .bar i').forEach(function (i) { i.style.width = i.dataset.w + '%'; });
    });
  }

  function renderDevices() {
    var box = $('#devboard');
    if (!box) return;
    box.innerHTML = DEVICES.map(function (d) {
      return '<div class="dev dev--' + (d.ok ? 'ok' : 'no') + '"><span class="dev__st"></span><div>' +
        '<b>' + (L === 'zh' ? d.n[1] : d.n[0]) + '</b>' +
        '<span>' + (L === 'zh' ? d.s[1] : d.s[0]) + '</span></div></div>';
    }).join('');
  }

  /* ================= screenshots ================= */
  var SHOTS = [
    { f: 'library', c: ['Library — two instances of one app', '应用库 —— 同一应用的两个副本'] },
    { f: 'verdict', c: ['Check result before anything is installed', '安装前先给出检查结论'] },
    { f: 'network', c: ['Per-instance network exit', '按副本设置网络出口'] },
    { f: 'dark', c: ['Dark theme, Simplified Chinese', '深色主题与简体中文'] }
  ];

  function renderShots() {
    var box = $('#shots');
    if (!box) return;
    box.innerHTML = SHOTS.map(function (s) {
      return '<figure class="shot"><div class="shot__frame">' +
        '<img src="assets/shots/' + s.f + '.png" alt="' + (L === 'zh' ? s.c[1] : s.c[0]) + '" loading="lazy">' +
        '</div><figcaption>' + (L === 'zh' ? s.c[1] : s.c[0]) + '</figcaption></figure>';
    }).join('');
  }

  var lb = $('#lightbox');
  document.addEventListener('click', function (e) {
    var img = e.target.closest ? e.target.closest('.shot__frame img') : null;
    if (img) { $('img', lb).src = img.src; lb.classList.add('is-on'); return; }
    if (e.target === lb || (lb.classList.contains('is-on') && lb.contains(e.target))) lb.classList.remove('is-on');
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') lb.classList.remove('is-on'); });

  /* ================= boot ================= */
  function renderAll() {
    renderPicker(); renderLibrary(); renderVerdict(); renderNet(); renderLimits();
    renderMatrix(); renderDevices(); renderShots(); syncSteps();
  }

  var saved = null;
  try { saved = localStorage.getItem('vessel-lang'); } catch (e) {}
  if (!saved) saved = (navigator.language || 'en').toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
  setLang(saved);
})();
