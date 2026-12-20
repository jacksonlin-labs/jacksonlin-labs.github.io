/*
 * Redroid Cloud — landing page behaviour
 * SPDX-License-Identifier: Apache-2.0
 *
 * Hero particles, architecture diagram, five interactive demos, gallery
 * lightbox, video fallback, copy buttons. No dependencies, no network calls
 * except a same-origin HEAD for the demo video, no tracking.
 */
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var RM = mqReduce.matches;

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, RM ? Math.min(ms, 120) : ms); }); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var hhmmss = function () { var d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); };
  var hhmm = function () { var d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  var dateStr = function () { var d = new Date(); return (d.getMonth() + 1) + '月' + d.getDate() + '日 星期' + '日一二三四五六'.charAt(d.getDay()); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var icon = function (id, cls) { return '<svg class="i' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="#i-' + id + '"/></svg>'; };

  /* ---------- toast ---------- */
  var toastEl = $('#toast'), toastTimer = 0;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2400);
  }

  /* ---------- visibility helper: run cb(visible) when el enters/leaves the viewport ---------- */
  function watch(el, cb, margin) {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { cb(e.isIntersecting); }); }, { rootMargin: margin || '0px' }).observe(el);
  }
  var pageVisible = !document.hidden;
  var visListeners = [];
  document.addEventListener('visibilitychange', function () {
    pageVisible = !document.hidden;
    visListeners.forEach(function (f) { f(); });
  });

  /* ================= nav ================= */
  var nav = $('#nav'), navLinks = $('#nav-links'), navToggle = $('.nav__toggle');
  function navState() { nav.classList.toggle('is-solid', window.scrollY > 24 || navLinks.classList.contains('is-open')); }
  window.addEventListener('scroll', navState, { passive: true });
  navState();
  navToggle.addEventListener('click', function () {
    var open = !navLinks.classList.contains('is-open');
    navLinks.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
    navState();
  });
  $$('a', navLinks).forEach(function (a) {
    a.addEventListener('click', function () {
      navLinks.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
      navState();
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && navLinks.classList.contains('is-open')) { navToggle.click(); navToggle.focus(); }
  });
  if ('IntersectionObserver' in window) {
    var linkFor = {};
    $$('a', navLinks).forEach(function (a) { linkFor[a.getAttribute('href').slice(1)] = a; });
    var secIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var a = linkFor[e.target.id];
        if (a && e.isIntersecting) {
          $$('a', navLinks).forEach(function (x) { x.removeAttribute('aria-current'); });
          a.setAttribute('aria-current', 'true');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(linkFor).forEach(function (id) { var s = document.getElementById(id); if (s) secIO.observe(s); });
  }

  /* ================= scroll reveal ================= */
  (function () {
    var els = $$('.rv');
    // stagger siblings in lists
    ['.pain', '.principle', '.way', '.howto > li'].forEach(function (sel) {
      $$(sel).forEach(function (el, i) { el.style.transitionDelay = (RM ? 0 : (i % 6) * 70) + 'ms'; });
    });
    if (RM || !('IntersectionObserver' in window)) { els.forEach(function (el) { el.classList.add('is-in'); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (el) { io.observe(el); });
  })();

  /* ================= counters (real facts only) ================= */
  (function () {
    var facts = $('.facts');
    if (!facts || RM) return;
    var nums = $$('.count', facts);
    nums.forEach(function (n) { n.textContent = '0'; });
    var done = false;
    watch(facts, function (v) {
      if (!v || done) return;
      done = true;
      var t0 = performance.now();
      (function tick(t) {
        var p = Math.min(1, (t - t0) / 1300), k = 1 - Math.pow(1 - p, 3);
        nums.forEach(function (n) { n.textContent = String(Math.round(Number(n.dataset.to) * k)); });
        if (p < 1) requestAnimationFrame(tick);
      })(t0);
    });
  })();

  /* ================= lazy images ================= */
  function loadImg(img) {
    if (!img.dataset.src) return;
    img.addEventListener('load', function () { img.classList.add('is-loaded'); }, { once: true });
    img.src = img.dataset.src;
    img.removeAttribute('data-src');
  }
  (function () {
    var imgs = $$('img.lazy');
    if (!('IntersectionObserver' in window)) { imgs.forEach(loadImg); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { loadImg(e.target); io.unobserve(e.target); } });
    }, { rootMargin: '400px 0px' });
    imgs.forEach(function (img) { io.observe(img); });
  })();

  /* ================= generic tabs (WAI-ARIA) ================= */
  $$('[role="tablist"][data-tabs]').forEach(function (list) {
    var tabs = $$('[role="tab"]', list);
    var vertical = list.getAttribute('aria-orientation') === 'vertical';
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) {
          panel.hidden = !on;
          if (on) panel.dispatchEvent(new CustomEvent('tab:shown'));
          else panel.dispatchEvent(new CustomEvent('tab:hidden'));
        }
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, n = tabs.length, j = -1;
        if (k === (vertical ? 'ArrowDown' : 'ArrowRight') || (vertical && k === 'ArrowRight')) j = (i + 1) % n;
        else if (k === (vertical ? 'ArrowUp' : 'ArrowLeft') || (vertical && k === 'ArrowLeft')) j = (i - 1 + n) % n;
        else if (k === 'Home') j = 0;
        else if (k === 'End') j = n - 1;
        if (j >= 0) { e.preventDefault(); select(tabs[j], true); }
      });
    });
  });
  function isShown(panel) { return !panel.hidden; }

  /* ================= copy buttons ================= */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? resolve() : reject(new Error('copy failed')); } catch (err) { reject(err); }
      document.body.removeChild(ta);
    });
  }
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-copy-target]');
    if (!btn) return;
    var src = document.getElementById(btn.dataset.copyTarget);
    if (!src) return;
    var label = $('span', btn);
    copyText(src.innerText.replace(/ /g, ' ').trim() + '\n').then(function () {
      btn.classList.add('is-done');
      if (label) label.textContent = '已复制';
      toast('已复制到剪贴板');
      setTimeout(function () { btn.classList.remove('is-done'); if (label) label.textContent = '复制'; }, 1800);
    }, function () { toast('复制失败，请手动选择文字复制'); });
  });

  /* ================= hero particles: cloud <-> phones ================= */
  (function () {
    var hero = $('.hero'), canvas = $('#hero-canvas');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0, dpr = 1, wide = true;
    var server = { x: 0, y: 0, flash: 0 };
    var phones = [], dust = [], packets = [], ripples = [];
    var pointer = { x: -9999, y: -9999, on: false };
    var running = false, inView = true, raf = 0, last = 0, time = 0, nextRipple = 0;
    var VERS = ['12', '13', '14', '15', '16'];

    function layout() {
      var r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      if (!W || !H) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      wide = W >= 1024;
      var cx, cy, rx, ry, n;
      if (wide) {
        cx = W * 0.745; cy = Math.min(H * 0.36, 316); rx = Math.min(W * 0.19, 290); ry = Math.min(H * 0.25, 178); n = 10;
      } else {
        cx = W * 0.5; cy = Math.min(H * 0.34, 300); rx = W * 0.40; ry = Math.min(H * 0.2, 170); n = 7;
      }
      server.x = cx; server.y = cy;
      phones = [];
      for (var i = 0; i < n; i++) {
        var a = -Math.PI / 2 + (i / n) * Math.PI * 2 + 0.25;
        var jitter = ((i * 37) % 11) / 11 - 0.5;
        phones.push({
          bx: cx + Math.cos(a) * rx * (1 + jitter * 0.12),
          by: cy + Math.sin(a) * ry * (1 + jitter * 0.18),
          x: 0, y: 0, ver: VERS[i % 5], phase: i * 1.7, glow: 0, flash: 0, bend: (i % 2 ? 1 : -1) * (0.12 + (i % 3) * 0.05)
        });
      }
      var dn = wide ? 120 : 60;
      dust = [];
      for (var j = 0; j < dn; j++) {
        dust.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 8, vy: (Math.random() - 0.5) * 8,
          r: Math.random() * 1.3 + 0.4, a: Math.random() * 0.5 + 0.2, tw: Math.random() * Math.PI * 2 });
      }
      packets = [];
      if (RM || !running) seedStatic();
    }

    function seedStatic() {
      phones.forEach(function (p, i) {
        p.x = p.bx; p.y = p.by;
        packets.push({ p: i, t: 0.35 + (i % 3) * 0.2, v: 0, dir: i % 2 ? 1 : -1 });
      });
    }

    function ctrl(p) {
      var mx = (server.x + p.x) / 2, my = (server.y + p.y) / 2;
      var dx = p.x - server.x, dy = p.y - server.y;
      return { x: mx - dy * p.bend, y: my + dx * p.bend };
    }
    function bez(p, t) {
      var c = ctrl(p), u = 1 - t;
      return { x: u * u * server.x + 2 * u * t * c.x + t * t * p.x, y: u * u * server.y + 2 * u * t * c.y + t * t * p.y };
    }
    function rr(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }
    function spawn(i, dir, speed) {
      if (packets.length > 160) return;
      packets.push({ p: i, t: 0, v: speed || (0.28 + Math.random() * 0.22), dir: dir });
    }
    function broadcast() {
      ripples.push({ r: 24, a: 0.8 });
      phones.forEach(function (p, i) { spawn(i, 1, 0.75 + Math.random() * 0.2); });
      server.flash = 1;
    }

    function step(dt) {
      time += dt;
      // phones bob + pointer glow
      phones.forEach(function (p, i) {
        p.x = p.bx + Math.cos(time * 0.4 + p.phase) * 3;
        p.y = p.by + Math.sin(time * 0.6 + p.phase) * 5;
        var d = Math.hypot(pointer.x - p.x, pointer.y - p.y);
        var target = pointer.on && d < 110 ? 1 : 0;
        p.glow += (target - p.glow) * Math.min(1, dt * 6);
        p.flash = Math.max(0, p.flash - dt * 2.2);
        var rate = 0.5 + p.glow * 6;
        if (Math.random() < rate * dt) spawn(i, Math.random() < 0.55 ? -1 : 1);
      });
      server.flash = Math.max(0, server.flash - dt * 1.8);
      // packets
      for (var k = packets.length - 1; k >= 0; k--) {
        var q = packets[k];
        q.t += q.v * dt * (1 + phones[q.p].glow * 0.8);
        if (q.t >= 1) {
          if (q.dir === 1) phones[q.p].flash = 1; else server.flash = Math.min(1, server.flash + 0.35);
          packets.splice(k, 1);
        }
      }
      // ripples
      if (time > nextRipple) { ripples.push({ r: 24, a: 0.45 }); nextRipple = time + 2.6; }
      for (var m = ripples.length - 1; m >= 0; m--) {
        ripples[m].r += dt * 90; ripples[m].a -= dt * 0.32;
        if (ripples[m].a <= 0) ripples.splice(m, 1);
      }
      // dust
      dust.forEach(function (d) {
        var dx = d.x - pointer.x, dy = d.y - pointer.y, dd = dx * dx + dy * dy;
        if (pointer.on && dd < 12100 && dd > 1) {
          var f = (1 - Math.sqrt(dd) / 110) * 60 * dt;
          d.vx += dx / Math.sqrt(dd) * f; d.vy += dy / Math.sqrt(dd) * f;
        }
        d.vx *= 0.985; d.vy *= 0.985;
        d.x += d.vx * dt; d.y += d.vy * dt; d.tw += dt * 1.5;
        if (d.x < -10) d.x = W + 10; else if (d.x > W + 10) d.x = -10;
        if (d.y < -10) d.y = H + 10; else if (d.y > H + 10) d.y = -10;
      });
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      var alpha = wide ? 1 : 0.38;
      ctx.globalAlpha = alpha;

      // dust + pointer constellation
      var near = [];
      dust.forEach(function (d) {
        var a = d.a * (0.6 + 0.4 * Math.sin(d.tw));
        ctx.fillStyle = 'rgba(170,200,255,' + a.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 6.283); ctx.fill();
        if (pointer.on && Math.abs(d.x - pointer.x) < 140 && Math.abs(d.y - pointer.y) < 140) near.push(d);
      });
      if (near.length) {
        ctx.lineWidth = 0.8;
        near.forEach(function (d, i) {
          var dp = Math.hypot(d.x - pointer.x, d.y - pointer.y);
          if (dp < 140) {
            ctx.strokeStyle = 'rgba(84,216,244,' + ((1 - dp / 140) * 0.35).toFixed(3) + ')';
            ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(pointer.x, pointer.y); ctx.stroke();
          }
          for (var j = i + 1; j < near.length; j++) {
            var e = near[j], dd = Math.hypot(d.x - e.x, d.y - e.y);
            if (dd < 70) {
              ctx.strokeStyle = 'rgba(147,239,255,' + ((1 - dd / 70) * 0.25).toFixed(3) + ')';
              ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(e.x, e.y); ctx.stroke();
            }
          }
        });
      }

      // links
      phones.forEach(function (p) {
        var c = ctrl(p);
        ctx.strokeStyle = 'rgba(84,216,244,' + (0.12 + p.glow * 0.35).toFixed(3) + ')';
        ctx.lineWidth = 1 + p.glow;
        ctx.beginPath(); ctx.moveTo(server.x, server.y); ctx.quadraticCurveTo(c.x, c.y, p.x, p.y); ctx.stroke();
      });

      // ripples
      ripples.forEach(function (r) {
        ctx.strokeStyle = 'rgba(84,216,244,' + Math.max(0, r.a).toFixed(3) + ')';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(server.x, server.y, r.r * 1.25, r.r * 0.8, 0, 0, 6.283); ctx.stroke();
      });

      // packets (additive glow)
      ctx.globalCompositeOperation = 'lighter';
      packets.forEach(function (q) {
        var p = phones[q.p];
        var col = q.dir === 1 ? '84,216,244' : '127,178,255';
        for (var s = 0; s < 4; s++) {
          var tt = q.t - s * 0.025;
          if (tt < 0) break;
          var pt = bez(p, q.dir === 1 ? tt : 1 - tt);
          ctx.fillStyle = 'rgba(' + col + ',' + (0.9 - s * 0.22).toFixed(2) + ')';
          ctx.beginPath(); ctx.arc(pt.x, pt.y, 2.2 - s * 0.4, 0, 6.283); ctx.fill();
        }
      });
      ctx.globalCompositeOperation = 'source-over';

      // server node
      var g = ctx.createRadialGradient(server.x, server.y, 4, server.x, server.y, 110);
      g.addColorStop(0, 'rgba(0,109,226,' + (0.45 + server.flash * 0.3).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(0,109,226,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(server.x, server.y, 110, 0, 6.283); ctx.fill();
      var sw = 74, sh = 15;
      for (var u = 0; u < 3; u++) {
        var y = server.y - 26 + u * 18;
        rr(server.x - sw / 2, y, sw, sh, 4);
        ctx.fillStyle = 'rgba(8,19,41,0.95)'; ctx.fill();
        ctx.strokeStyle = 'rgba(147,239,255,' + (0.7 + server.flash * 0.3).toFixed(3) + ')'; ctx.lineWidth = 1.2; ctx.stroke();
        var on = (Math.floor(time * 3) + u) % 3 !== 0 || RM;
        ctx.fillStyle = on ? 'rgba(84,216,244,1)' : 'rgba(84,216,244,0.3)';
        ctx.beginPath(); ctx.arc(server.x - sw / 2 + 9, y + sh / 2, 2, 0, 6.283); ctx.fill();
        ctx.fillStyle = 'rgba(147,239,255,0.35)';
        ctx.fillRect(server.x - 8, y + sh / 2 - 1, 34, 2);
      }
      ctx.font = '600 12px ' + getComputedStyle(document.body).fontFamily;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(234,241,255,0.85)';
      if (wide) ctx.fillText('你的 Linux 服务器', server.x, server.y + 46);

      // phones
      ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
      phones.forEach(function (p) {
        var w = 22 + p.glow * 4, h = 40 + p.glow * 7, lit = Math.max(p.glow, p.flash);
        if (lit > 0.05) {
          var pg = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 44);
          pg.addColorStop(0, 'rgba(84,216,244,' + (lit * 0.35).toFixed(3) + ')');
          pg.addColorStop(1, 'rgba(84,216,244,0)');
          ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(p.x, p.y, 44, 0, 6.283); ctx.fill();
        }
        rr(p.x - w / 2, p.y - h / 2, w, h, 5);
        ctx.fillStyle = 'rgba(0,109,226,' + (0.16 + lit * 0.4).toFixed(3) + ')'; ctx.fill();
        ctx.strokeStyle = 'rgba(147,239,255,' + (0.55 + lit * 0.45).toFixed(3) + ')'; ctx.lineWidth = 1.3; ctx.stroke();
        ctx.fillStyle = 'rgba(147,239,255,' + (0.5 + lit * 0.5).toFixed(3) + ')';
        ctx.fillRect(p.x - 4, p.y + h / 2 - 5, 8, 1.4);
        ctx.fillStyle = 'rgba(169,184,212,' + (0.55 + p.glow * 0.45).toFixed(3) + ')';
        if (wide) ctx.fillText('Android ' + p.ver, p.x, p.y + h / 2 + 14);
      });
      ctx.globalAlpha = 1;
    }

    function frame(t) {
      if (!running) return;
      var dt = Math.min(0.05, (t - last) / 1000 || 0.016);
      last = t;
      step(dt); draw();
      raf = requestAnimationFrame(frame);
    }
    function update() {
      var should = inView && pageVisible && !RM;
      if (should && !running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
      else if (!should && running) { running = false; cancelAnimationFrame(raf); }
    }

    hero.addEventListener('pointermove', function (e) {
      var r = canvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; pointer.on = e.pointerType !== 'touch' || true;
    });
    hero.addEventListener('pointerleave', function () { pointer.on = false; pointer.x = pointer.y = -9999; });
    hero.addEventListener('click', function (e) {
      if (RM || e.target.closest('a, button, img')) return;
      broadcast();
    });

    layout();
    draw();
    if ('ResizeObserver' in window) new ResizeObserver(function () { layout(); if (!running) draw(); }).observe(canvas);
    else window.addEventListener('resize', function () { layout(); draw(); });
    watch(hero, function (v) { inView = v; update(); });
    visListeners.push(update);
    mqReduce.addEventListener && mqReduce.addEventListener('change', function (e) { RM = e.matches; packets = []; if (RM) seedStatic(); update(); draw(); });
    update();
  })();

  /* ================= architecture diagram ================= */
  (function () {
    var arch = $('#arch'), svg = $('#arch-links');
    if (!arch) return;
    var NS = 'http://www.w3.org/2000/svg';
    var INFO = {
      browser: ['使用方', '浏览器 · Web 控制台', '管理后台和远程工作台都在浏览器里：实时画面、鼠标触控、键盘输入，旁边就是控制、应用、文件、Shell、调试等工具。经 HTTPS 443 访问。', 'React 19 · shadcn/ui · Tailwind CSS'],
      app: ['使用方', '手机 App', 'Android 与 iOS 原生 App。在网页后台扫码配对；云手机的画面和声音经串流网关以 WebRTC 推到手机（UDP 40000），接口请求走 HTTPS 443。', 'Flutter'],
      dev: ['使用方', '开发者工具与 AI', 'adb、REST API、redroid 命令行、Python SDK 与 MCP。远程 ADB 由设备通道中继，端口在 7400–7499 之间按需打开，到期自动关闭。', 'adb · REST · CLI · Python SDK · MCP'],
      p443: ['对外端口', 'HTTPS 443', '控制台、App 接口、REST API 与 MCP HTTP 入口都从这一个端口进来。', 'TCP 443'],
      p40000: ['对外端口', 'UDP 40000', '手机 App 的实时画面与声音（WebRTC 媒体）。', 'UDP 40000'],
      p7400: ['对外端口', '7400–7499', '远程 ADB 端口段，只在有人为某台设备打开 ADB 时才使用，到期即关。', 'TCP 7400–7499'],
      gw: ['服务器', 'HTTPS 网关', '对外唯一的 HTTPS 入口，把请求分给平台服务、设备通道和串流网关。', 'nginx'],
      platform: ['服务器', '平台服务', '账号、权限、审计、设备占用、分组预约、自动化、AI Agent 与 MCP。权限在列表层就过滤：没有权限的菜单、按钮和工具根本不出现。', 'Node.js 22 · Hono · PostgreSQL'],
      bridge: ['服务器 · 唯一的设备通道', '设备通道', '所有设备操作的唯一出入口：画面与输入（scrcpy）、ADB 命令、文件、远程 ADB。只经 ADB 触达设备，云手机里不装任何 App。', 'Node.js 22 · scrcpy · ADB'],
      stream: ['服务器', '串流网关', '把云手机的画面和声音转成 WebRTC，推给手机 App；画质随网络自动调节。', 'Go · pion/webrtc'],
      ctrl: ['服务器', '实例管理 Controller', '云手机的创建、调整、销毁，磁盘配额，镜像，机型与网络出口。', 'Go · SQLite · Docker'],
      db: ['服务器', 'PostgreSQL', '平台数据：账号与角色、会话与租约、审计记录、自动化作业。', 'PostgreSQL'],
      phones: ['云手机', 'Android 12–16 云手机', '基于 reDroid 的 Docker 容器。同一台云手机同时只能被一个人或一个任务控制；人接手时，自动化自动暂停。', 'reDroid · Docker']
    };
    var LINKS = [
      ['browser', 'p443'], ['app', 'p443'], ['app', 'p40000', { port: 1 }], ['dev', 'p443'], ['dev', 'p7400', { port: 1 }],
      ['p443', 'gw'], ['p40000', 'stream', { port: 1 }], ['p7400', 'bridge', { port: 1 }],
      ['gw', 'platform'], ['gw', 'stream'], ['gw', 'bridge'],
      ['platform', 'db'], ['platform', 'ctrl'], ['stream', 'bridge', { bi: 1 }],
      ['ctrl', 'phones', { toY: 0.32, label: 'Docker' }], ['bridge', 'phones', { toY: 0.68, label: 'ADB', bi: 1 }]
    ];
    var nodes = {};
    $$('[data-node]', arch).forEach(function (n) { nodes[n.dataset.node] = n; });
    var paths = [], pkts = [], running = false, inView = false, raf = 0, last = 0, built = false;
    var pinned = null;

    function anchor(r, side, frac) {
      if (side === 'r') return { x: r.right, y: r.top + r.height * frac };
      if (side === 'l') return { x: r.left, y: r.top + r.height * frac };
      if (side === 't') return { x: r.left + r.width / 2, y: r.top };
      return { x: r.left + r.width / 2, y: r.bottom };
    }
    function build() {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      paths = []; pkts = [];
      built = getComputedStyle(svg).display !== 'none';
      if (!built) return;
      var base = arch.getBoundingClientRect();
      var rel = function (el) {
        var r = el.getBoundingClientRect();
        return { left: r.left - base.left, top: r.top - base.top, right: r.right - base.left, bottom: r.bottom - base.top, width: r.width, height: r.height };
      };
      svg.setAttribute('viewBox', '0 0 ' + base.width + ' ' + base.height);
      LINKS.forEach(function (L, idx) {
        var o = L[2] || {}, a = rel(nodes[L[0]]), b = rel(nodes[L[1]]);
        var acx = a.left + a.width / 2, acy = a.top + a.height / 2, bcx = b.left + b.width / 2, bcy = b.top + b.height / 2;
        var dx = bcx - acx, dy = bcy - acy, d;
        if (Math.abs(dx) > Math.abs(dy) * 0.6) {
          var s = anchor(a, dx > 0 ? 'r' : 'l', 0.5), e = anchor(b, dx > 0 ? 'l' : 'r', o.toY || 0.5);
          var k = Math.max(24, Math.abs(e.x - s.x) * 0.5) * (dx > 0 ? 1 : -1);
          d = 'M' + s.x + ',' + s.y + ' C' + (s.x + k) + ',' + s.y + ' ' + (e.x - k) + ',' + e.y + ' ' + e.x + ',' + e.y;
        } else {
          var s2 = anchor(a, dy > 0 ? 'b' : 't'), e2 = anchor(b, dy > 0 ? 't' : 'b');
          var k2 = Math.max(16, Math.abs(e2.y - s2.y) * 0.5) * (dy > 0 ? 1 : -1);
          d = 'M' + s2.x + ',' + s2.y + ' C' + s2.x + ',' + (s2.y + k2) + ' ' + e2.x + ',' + (e2.y - k2) + ' ' + e2.x + ',' + e2.y;
        }
        var p = document.createElementNS(NS, 'path');
        p.setAttribute('d', d);
        p.setAttribute('class', 'link' + (o.port ? ' link--port' : ''));
        svg.appendChild(p);
        var len = p.getTotalLength();
        var rec = { el: p, len: len, from: L[0], to: L[1] };
        paths.push(rec);
        if (o.label) {
          var mid = p.getPointAtLength(len * 0.42), t = document.createElementNS(NS, 'text');
          t.setAttribute('x', mid.x); t.setAttribute('y', mid.y - 8); t.setAttribute('text-anchor', 'middle');
          t.setAttribute('class', 'lbl'); t.textContent = o.label; svg.appendChild(t);
        }
        var count = o.bi ? 2 : 1;
        for (var c = 0; c < count; c++) {
          var circ = document.createElementNS(NS, 'circle');
          circ.setAttribute('r', '3.2');
          var up = o.bi && c === 1;
          circ.setAttribute('class', 'pkt' + (up ? ' pkt--up' : ''));
          svg.appendChild(circ);
          pkts.push({ el: circ, path: rec, t: ((idx * 0.37) + c * 0.5) % 1, dir: up ? -1 : 1, speed: 70 + (idx % 4) * 14 });
        }
      });
      place();
      applyFocus(currentFocus);
    }
    function place() {
      pkts.forEach(function (q) {
        var tt = q.dir === 1 ? q.t : 1 - q.t;
        var pt = q.path.el.getPointAtLength(q.path.len * tt);
        q.el.setAttribute('cx', pt.x.toFixed(1)); q.el.setAttribute('cy', pt.y.toFixed(1));
      });
    }
    function frame(t) {
      if (!running) return;
      var dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
      pkts.forEach(function (q) { q.t += q.speed * dt / Math.max(q.path.len, 1); if (q.t > 1) q.t -= 1; });
      place();
      raf = requestAnimationFrame(frame);
    }
    function update() {
      var should = inView && pageVisible && !RM && built;
      if (should && !running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
      else if (!should && running) { running = false; cancelAnimationFrame(raf); }
    }

    var currentFocus = null;
    var kicker = $('#arch-kicker'), title = $('#arch-title'), body = $('#arch-body'), tech = $('#arch-tech');
    var DEFAULT = [kicker.textContent, title.textContent, body.textContent, ''];
    function applyFocus(id) {
      currentFocus = id;
      arch.classList.toggle('has-focus', !!id);
      var near = {};
      paths.forEach(function (p) {
        var hot = id && (p.from === id || p.to === id);
        p.el.classList.toggle('is-hot', !!hot);
        if (hot) { near[p.from] = 1; near[p.to] = 1; }
      });
      pkts.forEach(function (q) { q.el.classList.toggle('is-hot', !!id && (q.path.from === id || q.path.to === id)); });
      Object.keys(nodes).forEach(function (k) {
        nodes[k].classList.toggle('is-active', k === id);
        nodes[k].classList.toggle('is-near', !!near[k]);
        nodes[k].setAttribute('aria-pressed', String(k === pinned));
      });
      var info = id ? INFO[id] : DEFAULT;
      kicker.textContent = info[0]; title.textContent = info[1]; body.textContent = info[2]; tech.textContent = info[3];
    }
    Object.keys(nodes).forEach(function (k) {
      var n = nodes[k];
      n.addEventListener('mouseenter', function () { applyFocus(k); });
      n.addEventListener('focus', function () { applyFocus(k); });
      n.addEventListener('click', function () { pinned = pinned === k ? null : k; applyFocus(pinned || k); });
    });
    arch.addEventListener('mouseleave', function () { applyFocus(pinned); });
    arch.addEventListener('focusout', function (e) { if (!arch.contains(e.relatedTarget)) applyFocus(pinned); });

    var schedule = 0;
    function rebuild() { cancelAnimationFrame(schedule); schedule = requestAnimationFrame(function () { build(); update(); }); }
    if ('ResizeObserver' in window) new ResizeObserver(rebuild).observe(arch); else window.addEventListener('resize', rebuild);
    watch(arch, function (v) { inView = v; if (v && !paths.length) build(); update(); }, '100px');
    visListeners.push(update);
  })();

  /* ================= mock Android screens (shared by demos) ================= */
  var APPS = {
    settings: { label: '设置', ic: 'gear', cls: 'ic-settings' },
    browser: { label: '浏览器', ic: 'globe', cls: 'ic-browser' },
    camera: { label: '相机', ic: 'camera', cls: 'ic-camera' },
    gallery: { label: '图库', ic: 'image', cls: 'ic-gallery' },
    files: { label: '文件', ic: 'folder', cls: 'ic-files' },
    contacts: { label: '通讯录', ic: 'contacts', cls: 'ic-contacts' },
    notes: { label: '便签', ic: 'note', cls: 'ic-notes' }
  };
  var WIFI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5 8.4 16.2a5.6 5.6 0 0 1 7.2 0zM3.2 10.8a13.4 13.4 0 0 1 17.6 0l-2.3 2.8a9.8 9.8 0 0 0-13 0z"/></svg>';
  var BATT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 2h6v2h1.5A1.5 1.5 0 0 1 18 5.5v15a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 20.5v-15A1.5 1.5 0 0 1 7.5 4H9z"/></svg>';
  var SETTINGS_ROWS = [
    ['network', '网络和互联网', 'WLAN、移动网络', 'globe'],
    ['devices', '已连接的设备', '蓝牙、投屏', 'phone'],
    ['apps', '应用', '最近打开的应用、默认应用', 'layers'],
    ['display', '显示', '深色主题、字体大小', 'eye'],
    ['sound', '声音和振动', '音量、勿扰', 'volume'],
    ['system', '系统', '语言、手势、日期和时间', 'gear']
  ];
  var SYSTEM_ROWS = [
    ['lang', '语言', '中文（简体）', 'lang'],
    ['keyboard', '键盘', '屏幕键盘、实体键盘', 'terminal'],
    ['gestures', '手势', '', 'hand'],
    ['datetime', '日期和时间', 'GMT+08:00', 'clock'],
    ['about', '关于手机', '型号、Android 版本', 'phone']
  ];
  var ADD_LANGS = ['English (United States)', 'Español', 'Français', 'Deutsch', '日本語', '한국어'];

  function rowHTML(r, hl) {
    return '<button type="button" class="approw' + (hl === r[0] ? ' is-tap' : '') + '" data-row="' + r[0] + '" data-label="' + esc(r[1]) + '">' +
      (r[3] ? '<span class="approw__ic">' + icon(r[3]) + '</span>' : '') +
      '<span>' + esc(r[1]) + (r[2] ? '<small>' + esc(r[2]) + '</small>' : '') + '</span>' + (r[4] || '') + '</button>';
  }
  function screenHTML(st) {
    var light = ['home', 'recents', 'camera'].indexOf(st.view) < 0;
    var out = '<div class="sb' + (light ? ' sb--light' : '') + '"><span>' + hhmm() + '</span><span class="sb__icons">' + WIFI + BATT + '</span></div>';
    var en = st.lang === 'en';
    switch (st.view) {
      case 'home':
        var keys = ['settings', 'browser', 'camera', 'gallery', 'files', 'contacts'];
        if (st.installed) keys.push('notes');
        out += '<div class="scr scr--home"><div class="home__clock">' + hhmm() + '</div><div class="home__date">' + dateStr() + '</div>' +
          '<div class="home__search">' + icon('search') + '搜索</div><div class="home__grid">' +
          keys.map(function (k) {
            var a = APPS[k];
            return '<button type="button" class="appicon' + (k === 'notes' && st.justInstalled ? ' is-new' : '') + (st.hl === k ? ' is-tap' : '') + '" data-app="' + k + '" data-label="' + a.label + '"><span class="appicon__img ' + a.cls + '">' + icon(a.ic) + '</span>' + a.label + '</button>';
          }).join('') + '</div></div>';
        break;
      case 'recents':
        out += '<div class="scr recents">' + (st.recents.length ? st.recents.slice(-3).reverse().map(function (k) {
          return '<div class="recents__card">' + APPS[k].label + '<i></i><i style="width:70%"></i><i style="width:50%"></i></div>';
        }).join('') : '<p class="recents__empty">最近没有应用</p>') + '</div>';
        break;
      case 'settings':
        out += '<div class="scr scr--app"><div class="appbar">设置</div><div class="applist">' + SETTINGS_ROWS.map(function (r) { return rowHTML(r, st.hl); }).join('') + '</div></div>';
        break;
      case 'system':
        out += '<div class="scr scr--app"><div class="appbar">' + icon('back') + '系统</div><div class="applist">' + SYSTEM_ROWS.map(function (r) { return rowHTML(r, st.hl); }).join('') + '</div></div>';
        break;
      case 'lang':
        var list = en ? [['l1', '1  English (United States)', '', ''], ['l2', '2  中文（简体）', '', '']] : [['l1', '1  中文（简体）', '', '']];
        out += '<div class="scr scr--app"><div class="appbar">' + icon('back') + (en ? 'Languages' : '语言') + '</div><div class="applist">' +
          list.map(function (r) { return rowHTML(r, st.hl); }).join('') +
          rowHTML(['add', en ? '+  Add a language' : '+  添加语言', '', ''], st.hl) + '</div>' +
          '<p class="scr__note">' + (en ? 'Apps use the first supported language in this list.' : '应用会使用列表中第一个受支持的语言。') + '</p></div>';
        break;
      case 'addlang':
        out += '<div class="scr scr--app"><div class="appbar">' + icon('back') + '添加语言</div><div class="urlbar">' + icon('search') + ' English</div><div class="applist">' +
          ADD_LANGS.map(function (l, i) { return rowHTML(['al' + i, l, '', '', st.hl === 'al' + i ? '<span class="chk">' + icon('check') + '</span>' : ''], st.hl); }).join('') + '</div></div>';
        break;
      case 'browser':
        var host = (st.url || '').replace(/^https?:\/\//, '').split('/')[0];
        var repo = /github\.com\/jacksonlin-labs\/redroid-cloud/.test(st.url || '');
        out += '<div class="scr scr--app"><div class="urlbar">' + esc(st.url || 'about:blank') + '</div><div class="webpage">' +
          (repo ? '<h4>jacksonlin-labs / redroid-cloud</h4><p>开源、可私有化部署的云手机平台</p>' : '<h4>' + esc(host || '新标签页') + '</h4><p>页面已在云手机的浏览器中打开</p>') +
          '<span class="skel skel--80"></span><span class="skel skel--60"></span><span class="skel skel--40"></span><div class="shotph"></div>' +
          '<span class="skel skel--80"></span><span class="skel skel--60"></span></div></div>';
        break;
      case 'camera':
        out += '<div class="scr camera"><span class="camera__shutter"></span></div>';
        break;
      case 'gallery':
        out += '<div class="scr scr--app"><div class="appbar">图库</div><div class="gallery">' + new Array(16).join('<i></i>') + '</div></div>';
        break;
      case 'files':
        out += '<div class="scr scr--app"><div class="appbar">文件</div><div class="applist">' +
          [['dl', 'Download', '3 项', 'folder'], ['pic', 'Pictures', '12 项', 'folder'], ['shot', 'Screenshots', st.shots + ' 项', 'folder'], ['mov', 'Movies', '空', 'folder']].map(function (r) { return rowHTML(r, st.hl); }).join('') + '</div></div>';
        break;
      case 'contacts':
        out += '<div class="scr scr--app"><div class="appbar">通讯录</div><p class="scr__note" style="margin-top:40%;text-align:center">还没有联系人</p></div>';
        break;
      case 'notes':
        out += '<div class="scr scr--app"><div class="appbar" style="color:#7a4a00">便签</div>' +
          rowHTML(['new', '新建便签', '', 'note'], st.hl) + '<div class="applist">' +
          rowHTML(['n1', '每日巡检', '刚刚 · 已保存', ''], st.hl) + '</div></div>';
        break;
    }
    out += '<div class="nb' + (light ? ' nb--light' : '') + '">' +
      '<button type="button" data-nav="back" aria-label="返回">' + icon('tri-back', 'i--fill') + '</button>' +
      '<button type="button" data-nav="home" aria-label="主页">' + icon('dot-home', 'i--fill') + '</button>' +
      '<button type="button" data-nav="recents" aria-label="多任务">' + icon('recents') + '</button></div>';
    return out;
  }
  function tapRing(screen, el, x, y) {
    var sr = screen.getBoundingClientRect();
    if (el) { var r = el.getBoundingClientRect(); x = r.left + r.width / 2 - sr.left; y = r.top + r.height / 2 - sr.top; }
    var ring = document.createElement('span');
    ring.className = 'tap-ring'; ring.style.left = x + 'px'; ring.style.top = y + 'px';
    screen.appendChild(ring);
    setTimeout(function () { ring.remove(); }, 700);
    return { x: Math.round(x / sr.width * 1080), y: Math.round(y / sr.height * 2400) };
  }
  function highlightJSON(text) {
    return esc(text).split('\n').map(function (line) {
      if (/^\s*\/\//.test(line)) return '<span class="t-c">' + line + '</span>';
      return line.replace(/(&quot;(?:[^&]|&(?!quot;))*?&quot;)(\s*:)?|\b(true|false|\d+)\b/g, function (m, str, colon, lit) {
        if (str) return '<span class="' + (colon ? 't-k' : 't-s') + '">' + str + '</span>' + (colon || '');
        return '<span class="t-n">' + lit + '</span>';
      });
    }).join('\n');
  }

  /* ================= demo a: remote workspace ================= */
  (function () {
    var screen = $('#ws-screen'), phone = $('#ws-phone'), log = $('#ws-log');
    if (!screen) return;
    var recBtn = $('#ws-rec'), endBtn = $('#ws-end'), live = $('#ws-live');
    var st = { view: 'home', history: [], installed: false, justInstalled: false, recents: [], shots: 0, url: '', lang: 'zh', hl: null };
    var rec = { on: false, steps: [], coord: [] };
    var released = false;

    function render() { screen.innerHTML = screenHTML(st); st.justInstalled = false; st.hl = null; }
    function addLog(msg, level) {
      var li = document.createElement('li');
      li.className = 'is-new';
      var lv = level === 'rec' ? '<span class="lv lv--rec">录制</span>' : level === 'warn' ? '<span class="lv lv--warn">提示</span>' : '<span class="lv">信息</span>';
      li.innerHTML = '<time>' + hhmmss() + '</time>' + lv + '<span>' + esc(msg) + '</span>';
      log.appendChild(li);
      while (log.children.length > 60) log.removeChild(log.firstChild);
      log.scrollTop = log.scrollHeight;
    }
    function record(step) {
      if (!rec.on) return;
      step.id = 's' + (rec.steps.length + 1);
      var ordered = { id: step.id };
      Object.keys(step).forEach(function (k) { if (k !== 'id') ordered[k] = step[k]; });
      rec.steps.push(ordered);
      recBtn.querySelector('span').textContent = '停止录制 · ' + rec.steps.length + ' 步';
    }
    function notRecorded() { if (rec.on) addLog('工具台操作不写入录制脚本', 'rec'); }
    function go(view, extra) {
      if (view === st.view && !extra) return;
      if (st.view !== 'home' && st.view !== 'recents') st.history.push(st.view);
      st.view = view;
      if (extra) Object.keys(extra).forEach(function (k) { st[k] = extra[k]; });
      render();
    }
    function openApp(key) {
      st.recents = st.recents.filter(function (k) { return k !== key; }); st.recents.push(key);
      st.history = [];
      st.view = key;
      render();
    }
    function key(k) {
      if (k === 'home') { st.view = 'home'; st.history = []; addLog('按键 HOME'); }
      else if (k === 'back') {
        addLog('按键 BACK');
        if (st.view === 'recents') st.view = 'home';
        else st.view = st.history.length ? st.history.pop() : 'home';
      } else if (k === 'recents') { st.view = st.view === 'recents' ? 'home' : 'recents'; addLog('按键 APP_SWITCH'); }
      record({ type: 'input.key', key: k });
      render();
    }

    screen.addEventListener('click', function (e) {
      if (released) return;
      var navBtn = e.target.closest('[data-nav]');
      if (navBtn) { tapRing(screen, navBtn); key(navBtn.dataset.nav); return; }
      var app = e.target.closest('[data-app]');
      if (app) {
        var c = tapRing(screen, app);
        addLog('点击 (' + c.x + ', ' + c.y + ') → 打开「' + app.dataset.label + '」');
        record({ type: 'ui.click', selector: { text: app.dataset.label } });
        var k = app.dataset.app;
        setTimeout(function () { openApp(k); }, RM ? 0 : 140);
        return;
      }
      var row = e.target.closest('[data-row]');
      if (row) {
        var c2 = tapRing(screen, row);
        var label = row.dataset.label;
        addLog('点击 (' + c2.x + ', ' + c2.y + ') →「' + label.replace(/^\+\s+/, '') + '」');
        record({ type: 'ui.click', selector: { text: label.replace(/^\+\s+/, '') } });
        row.classList.add('is-tap');
        var id = row.dataset.row;
        setTimeout(function () {
          if (id === 'system') go('system');
          else if (id === 'lang') go('lang');
          else if (id === 'add') go('addlang');
          else if (/^al\d/.test(id)) { st.hl = id; render(); }
          else if (id === 'new' && st.view === 'notes') addLog('便签：新建了一条空白便签');
          else row.classList.remove('is-tap');
        }, RM ? 0 : 160);
        return;
      }
      var c3 = tapRing(screen, null, e.clientX - screen.getBoundingClientRect().left, e.clientY - screen.getBoundingClientRect().top);
      addLog('点击 (' + c3.x + ', ' + c3.y + ')');
      if (rec.on) { record({ type: 'input.tap', x: c3.x, y: c3.y }); rec.coord.push(rec.steps[rec.steps.length - 1].id); }
    });

    $$('[data-ws]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (released) return;
        var a = b.dataset.ws;
        if (a === 'back' || a === 'home' || a === 'recents') key(a);
        else if (a === 'vol') { addLog('按键 VOLUME_UP'); record({ type: 'input.key', key: 'volume_up' }); }
        else if (a === 'rotate') {
          var land = phone.dataset.orient !== 'landscape';
          phone.dataset.orient = land ? 'landscape' : 'portrait';
          phone.classList.remove('is-rotating'); void phone.offsetWidth; phone.classList.add('is-rotating');
          addLog(land ? '旋转屏幕 → 横屏（2400 × 1080）' : '旋转屏幕 → 竖屏（1080 × 2400）');
          notRecorded();
        } else if (a === 'shot') shot();
      });
    });

    function shot() {
      screen.classList.remove('flash'); void screen.offsetWidth; screen.classList.add('flash');
      st.shots += 1;
      var land = phone.dataset.orient === 'landscape';
      addLog('截图已保存 screenshot-' + pad(st.shots) + '.png（' + (land ? '2400 × 1080' : '1080 × 2400') + '）');
      notRecorded();
      var box = $('#ws-shots');
      var empty = $('p', box); if (empty) empty.remove();
      var sr = screen.getBoundingClientRect();
      var tw = land ? 104 : 52, scale = tw / sr.width;
      var th = document.createElement('div');
      th.className = 'ws__thumb';
      th.style.width = tw + 'px'; th.style.height = Math.round(sr.height * scale) + 'px';
      var inner = document.createElement('div');
      inner.className = 'mphone__screen';
      inner.style.width = sr.width + 'px'; inner.style.height = sr.height + 'px';
      inner.style.transform = 'scale(' + scale + ')'; inner.style.borderRadius = '0';
      inner.innerHTML = screen.innerHTML;
      $$('.tap-ring', inner).forEach(function (r) { r.remove(); });
      inner.setAttribute('inert', ''); inner.setAttribute('aria-hidden', 'true');
      th.appendChild(inner);
      th.setAttribute('role', 'img'); th.setAttribute('aria-label', '截图 ' + st.shots);
      box.insertBefore(th, box.firstChild);
      $('#ws-shot-count').textContent = st.shots + ' 张';
    }

    $('#ws-url-form').addEventListener('submit', function (e) {
      e.preventDefault();
      if (released) return;
      var url = $('#ws-url').value.trim();
      if (!/^https?:\/\/\S+$/i.test(url)) { addLog('网址需要以 http:// 或 https:// 开头', 'warn'); return; }
      addLog('打开网址 ' + url);
      notRecorded();
      st.recents = st.recents.filter(function (k) { return k !== 'browser'; }); st.recents.push('browser');
      st.history = []; st.view = 'browser'; st.url = url; render();
    });

    var installBtn = $('#ws-install'), prog = $('#ws-apk-progress');
    installBtn.addEventListener('click', function () {
      if (released || st.installed) return;
      installBtn.disabled = true;
      prog.hidden = false;
      var bar = $('i', prog), p = 0;
      addLog('上传 notes-1.4.2.apk（6.8 MB）…');
      notRecorded();
      var iv = setInterval(function () {
        p += RM ? 100 : 9;
        bar.style.width = Math.min(100, p) + '%';
        if (p >= 100) {
          clearInterval(iv);
          addLog('安装成功 com.example.notes（便签 1.4.2）');
          st.installed = true; st.justInstalled = true;
          if (st.view === 'home') render();
          installBtn.innerHTML = icon('check') + '已安装';
          setTimeout(function () { prog.hidden = true; }, 600);
        }
      }, 90);
    });

    recBtn.addEventListener('click', function () {
      if (released) return;
      if (!rec.on) {
        rec.on = true; rec.steps = []; rec.coord = [];
        recBtn.setAttribute('aria-pressed', 'true');
        recBtn.querySelector('span').textContent = '停止录制 · 0 步';
        addLog('开始录制：之后在画面上的点击和按键会写进脚本', 'rec');
      } else {
        rec.on = false;
        recBtn.setAttribute('aria-pressed', 'false');
        recBtn.querySelector('span').textContent = '录制';
        addLog('停止录制，共 ' + rec.steps.length + ' 步', 'rec');
        showScript();
      }
    });

    function showScript() {
      var panel = $('#ws-script'), code = $('#ws-script-code');
      if (!rec.steps.length) { toast('没有录到操作：先点一下画面或「返回 / 主页」再停止'); return; }
      var marked = {};
      rec.coord.forEach(function (id) { marked[id] = 1; });
      var lines = rec.steps.map(function (s) {
        var body = JSON.stringify(s, null, 2).split('\n').map(function (l, i) { return i === 0 ? l : '    ' + l; }).join('\n');
        return (marked[s.id] ? '    // 坐标步骤，换机可能失效\n    ' : '    ') + body;
      });
      var text = '{\n  "name": "录制于 ' + hhmm() + '",\n  "params": [],\n  "steps": [\n' + lines.join(',\n') + '\n  ]\n}';
      code.innerHTML = highlightJSON(text);
      $('#ws-script-note').textContent = rec.steps.length + ' 步 · 点击会尽量记成按文字定位的选择器，换一台设备也能重放';
      panel.hidden = false;
      $('#ws-script-close').focus();
    }
    $('#ws-script-close').addEventListener('click', function () { $('#ws-script').hidden = true; recBtn.focus(); });

    endBtn.addEventListener('click', function () {
      if (released) return;
      released = true;
      if (rec.on) recBtn.click();
      $('#ws-released').hidden = false;
      live.textContent = '已释放'; live.classList.add('pill--off'); live.classList.remove('pill--live');
      addLog('结束使用：控制权已释放，设备回到可连接状态');
      $$('.ws__tools button, .ws__tools input, #ws-rec, #ws-end').forEach(function (b) { b.disabled = true; });
      $('#ws-reconnect').focus();
    });
    $('#ws-reconnect').addEventListener('click', function () {
      released = false;
      $('#ws-released').hidden = true;
      live.textContent = '实时连接'; live.classList.add('pill--live'); live.classList.remove('pill--off');
      $$('.ws__tools button, .ws__tools input, #ws-rec, #ws-end').forEach(function (b) { b.disabled = false; });
      if (st.installed) installBtn.disabled = true;
      addLog('已连接到目标实例');
      endBtn.focus();
    });

    // Ctrl+V while the phone area is focused: mimic "paste to device"
    phone.tabIndex = -1;
    document.addEventListener('paste', function (e) {
      if (released || !phone.contains(document.activeElement) && document.activeElement !== phone) return;
      var t = (e.clipboardData && e.clipboardData.getData('text')) || '';
      if (t) addLog('粘贴到设备：' + t.slice(0, 40) + (t.length > 40 ? '…' : ''));
    });
    screen.addEventListener('mousedown', function () { phone.focus({ preventScroll: true }); });

    render();
    addLog('已连接到目标实例 Android14-Finger-Gms-GPU');
  })();

  /* ================= QR pattern (decorative) ================= */
  (function () {
    var N = 29, grid = [], seed = 20261220;
    var rnd = function () { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    for (var y = 0; y < N; y++) { grid.push([]); for (var x = 0; x < N; x++) grid[y].push(rnd() < 0.48); }
    function finder(ox, oy) {
      for (var y = -1; y <= 7; y++) for (var x = -1; x <= 7; x++) {
        var gx = ox + x, gy = oy + y;
        if (gx < 0 || gy < 0 || gx >= N || gy >= N) continue;
        var ring = Math.max(Math.abs(x - 3), Math.abs(y - 3));
        grid[gy][gx] = ring === 3 || ring <= 1;
      }
    }
    finder(0, 0); finder(N - 7, 0); finder(0, N - 7);
    for (var i = 8; i < N - 8; i++) { grid[6][i] = i % 2 === 0; grid[i][6] = i % 2 === 0; }
    var rects = '';
    for (var yy = 0; yy < N; yy++) for (var xx = 0; xx < N; xx++) if (grid[yy][xx]) rects += '<rect x="' + xx + '" y="' + yy + '" width="1" height="1"/>';
    $$('svg.qr').forEach(function (s) { s.innerHTML = rects; s.setAttribute('aria-hidden', 'true'); });
  })();

  /* ================= demo b: pairing ================= */
  (function () {
    var panel = $('#panel-pair'), stage = $('#pair-stage');
    if (!stage) return;
    var btns = $$('#pair-steps button'), say = $('#pair-say'), prev = $('#pair-prev'), next = $('#pair-next'), autoBtn = $('#pair-auto');
    var qrnote = $('#pair-qrnote'), shot = $('.pscreen--shot', stage);
    var SAY = [
      '员工在网页后台点头像菜单里的「在手机上使用」。',
      '屏幕上出现配对二维码：5 分钟内有效，只能用一次。手机上打开 App，点「扫码接入」。',
      'App 扫描网页上的二维码（也可以直接用系统相机扫，会拉起 App）。',
      'App 自动添加服务器、校验证书并登录；网页上同时显示已在这台手机上登录。',
      '进入设备列表，点开一台云手机：画面、声音和触控都在手机上，画质随网络自动调节。'
    ];
    var cur = 0, token = 0, auto = false, autoTimer = 0, inView = false, started = false;

    async function go(n) {
      cur = Math.max(0, Math.min(4, n));
      var my = ++token;
      stage.dataset.step = String(cur);
      btns.forEach(function (b, i) {
        b.classList.toggle('is-done', i < cur);
        if (i === cur) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      });
      say.textContent = SAY[cur];
      prev.disabled = cur === 0;
      next.disabled = cur === 4 && !auto;
      qrnote.textContent = '用 App 扫码 · 5 分钟内有效，只能用一次';
      qrnote.classList.remove('is-ok');
      var cs = $$('.cstep li', stage);
      cs.forEach(function (li) { li.className = ''; });
      shot.classList.remove('is-live', 'is-tapping');
      if (cur === 3) {
        for (var i = 0; i < cs.length; i++) {
          cs[i].className = 'is-run';
          await sleep(650);
          if (my !== token) return;
          cs[i].className = 'is-ok';
        }
        qrnote.textContent = '已在「你的手机」上登录';
        qrnote.classList.add('is-ok');
      }
      if (cur === 4) {
        $$('img.lazy', shot).forEach(loadImg);
        await sleep(1300);
        if (my !== token) return;
        shot.classList.add('is-tapping');
        await sleep(450);
        if (my !== token) return;
        shot.classList.add('is-live');
      }
    }
    function setAuto(on) {
      auto = on;
      autoBtn.setAttribute('aria-pressed', String(on));
      $('span', autoBtn).textContent = on ? '暂停' : '自动播放';
      autoBtn.querySelector('use').setAttribute('href', on ? '#i-pause' : '#i-play');
      clearTimeout(autoTimer);
      if (on) tick();
      next.disabled = cur === 4 && !auto;
    }
    function tick() {
      clearTimeout(autoTimer);
      if (!auto) return;
      autoTimer = setTimeout(function () {
        if (!auto || !inView || panel.hidden || !pageVisible) { tick(); return; }
        go(cur === 4 ? 0 : cur + 1);
        tick();
      }, cur === 3 ? 3200 : cur === 4 ? 4200 : 2800);
    }
    btns.forEach(function (b, i) { b.addEventListener('click', function () { setAuto(false); go(i); }); });
    prev.addEventListener('click', function () { setAuto(false); go(cur - 1); });
    next.addEventListener('click', function () { setAuto(false); go(cur + 1); });
    autoBtn.addEventListener('click', function () { setAuto(!auto); });
    function maybeStart() {
      if (!started && inView && !panel.hidden && !RM) { started = true; setAuto(true); }
    }
    panel.addEventListener('tab:shown', maybeStart);
    panel.addEventListener('tab:hidden', function () { setAuto(false); });
    watch(stage, function (v) { inView = v; maybeStart(); });
    go(0);
  })();

  /* ================= demo c: batch automation ================= */
  (function () {
    var tilesEl = $('#batch-tiles'), tbody = $('#batch-table tbody');
    if (!tilesEl) return;
    var runBtn = $('#batch-run'), rerunBtn = $('#batch-rerun'), summary = $('#batch-summary'), title = $('#batch-title');
    var STEPS = ['s1 打开便签', 's2 点击「新建便签」', 's3 输入内容', 's4 OCR 点击「保存」', 's5 等待「已保存」', 's6 截图'];
    var DEVS = [
      ['测试机-01', 'Android 12'], ['测试机-02', 'Android 13'], ['测试机-03', 'Android 14'], ['测试机-04', 'Android 14'],
      ['测试机-05', 'Android 15'], ['测试机-06', 'Android 15'], ['测试机-07', 'Android 16'], ['测试机-08', 'Android 16']
    ];
    // first run: two devices fail at different steps; rerun: they pass
    var FAIL = { 2: [4, 's5 ui.waitFor：10 秒内没有出现「已保存」'], 6: [1, 's2 ui.click：没找到「新建便签」，界面停在首次启动引导'] };
    var state = DEVS.map(function () { return { res: null, secs: 0, note: '', attempt: 0 }; });
    var running = false, firstRunDone = false;
    var TRIG = { manual: '手动触发', cron: '每天 09:00 定时执行', ready: '新设备就绪后自动执行' };

    tilesEl.innerHTML = DEVS.map(function (d, i) {
      return '<li class="tile" id="tile-' + i + '"><span class="tile__name">' + d[0] + '</span><span class="tile__ver">' + d[1] + '</span>' +
        '<span class="tile__bar" aria-hidden="true">' + STEPS.map(function () { return '<i></i>'; }).join('') + '</span>' +
        '<span class="tile__st">等待运行</span></li>';
    }).join('');
    function renderTable() {
      var rows = state.map(function (s, i) {
        if (!s.res) return '';
        var res = s.res === 'ok' ? '<span class="res res--ok">' + icon('check') + '成功</span>'
          : s.res === 'fail' ? '<span class="res res--fail">' + icon('x') + '失败</span>' : '<span class="res res--run">运行中</span>';
        return '<tr><td class="rcell">' + DEVS[i][0] + '<small>' + DEVS[i][1] + '</small></td><td>' + res + '</td><td>' +
          (s.res === 'run' ? '—' : s.secs.toFixed(1) + ' s') + '</td><td>' + esc(s.note) + '</td></tr>';
      }).join('');
      tbody.innerHTML = rows || '<tr class="empty"><td colspan="4">点「运行」后，这里逐台列出结果</td></tr>';
    }
    function counts() {
      var ok = 0, fail = 0, done = 0;
      state.forEach(function (s) { if (s.res === 'ok') ok++; if (s.res === 'fail') fail++; if (s.res === 'ok' || s.res === 'fail') done++; });
      return { ok: ok, fail: fail, done: done };
    }
    async function runTile(i, delay, attempt) {
      var tile = $('#tile-' + i), bars = $$('.tile__bar i', tile), stEl = $('.tile__st', tile);
      var s = state[i];
      s.res = 'run'; s.secs = 0; s.note = ''; s.attempt = attempt;
      tile.className = 'tile';
      bars.forEach(function (b) { b.className = ''; });
      stEl.textContent = '排队中';
      renderTable();
      await sleep(delay);
      tile.className = 'tile is-run';
      var fail = attempt === 1 ? FAIL[i] : null;
      for (var k = 0; k < STEPS.length; k++) {
        bars[k].className = 'is-run';
        stEl.textContent = STEPS[k];
        var d = 260 + ((i * 7 + k * 13) % 9) * 45;
        if (fail && fail[0] === k) d = 1100;
        await sleep(d);
        s.secs += d / 100 * (fail && fail[0] === k ? 0.9 : 0.35);
        if (fail && fail[0] === k) {
          bars[k].className = 'is-fail';
          tile.className = 'tile is-fail';
          stEl.textContent = '失败于 ' + STEPS[k].split(' ')[0];
          s.res = 'fail'; s.note = fail[1];
          renderTable();
          return;
        }
        bars[k].className = 'is-ok';
      }
      tile.className = 'tile is-ok';
      stEl.textContent = attempt > 1 ? '重跑成功' : '成功';
      s.res = 'ok'; s.note = attempt > 1 ? '第 ' + attempt + ' 次运行成功' : '6/6 步通过';
      renderTable();
    }
    function setSummary(prefix) {
      var c = counts();
      summary.textContent = prefix + ' · 完成 ' + c.done + '/' + DEVS.length + ' · 成功 ' + c.ok + ' · 失败 ' + c.fail;
    }
    async function run(indices, attempt) {
      running = true;
      runBtn.disabled = true; rerunBtn.disabled = true;
      var iv = setInterval(function () { setSummary('运行中'); }, 200);
      await Promise.all(indices.map(function (i, n) { return runTile(i, n * 160, attempt); }));
      clearInterval(iv);
      running = false;
      var c = counts();
      summary.textContent = '已完成 · 成功 ' + c.ok + ' · 失败 ' + c.fail;
      runBtn.disabled = false;
      runBtn.innerHTML = icon('play') + '重新运行全部';
      rerunBtn.disabled = c.fail === 0;
      $('span', rerunBtn).textContent = c.fail ? '只重跑失败的（' + c.fail + '）' : '只重跑失败的';
      if (c.fail) toast(c.fail + ' 台失败：可以只重跑这几台');
    }
    runBtn.addEventListener('click', function () {
      if (running) return;
      firstRunDone = true;
      state.forEach(function (s) { s.res = null; });
      run(DEVS.map(function (_, i) { return i; }), 1);
    });
    rerunBtn.addEventListener('click', function () {
      if (running) return;
      var failed = [];
      state.forEach(function (s, i) { if (s.res === 'fail') failed.push(i); });
      if (failed.length) run(failed, 2);
    });
    $$('[data-trigger]').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('[data-trigger]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        title.textContent = '作业 · 8 台设备 · ' + TRIG[b.dataset.trigger];
        if (b.dataset.trigger !== 'manual') toast('演示：已设为「' + TRIG[b.dataset.trigger] + '」，也可以随时手动运行');
      });
    });
    title.textContent = '作业 · 8 台设备 · 手动触发';
    renderTable();
    void firstRunDone;
  })();

  /* ================= demo d: AI agent ================= */
  (function () {
    var panel = $('#panel-agent'), screen = $('#agent-screen');
    if (!screen) return;
    screen.setAttribute('inert', '');
    var feed = $('#agent-feed'), typed = $('#agent-typed'), runBtn = $('#agent-run'), take = $('#agent-takeover');
    var paused = $('#agent-paused'), saveBtn = $('#agent-save'), saveNote = $('#agent-save-note');
    var TASK = '打开设置，把语言改成英文';
    var STEPS = [
      { say: '先读一下屏幕：桌面上有「设置」图标。', act: 'ui_dump()', view: 'home', scan: true },
      { say: '点击「设置」。', act: 'tap(text="设置")', tap: '[data-app="settings"]', view: 'settings' },
      { say: '在设置列表里找到「系统」，点进去。', act: 'tap(text="系统")', tap: '[data-row="system"]', view: 'system' },
      { say: '点击「语言」。', act: 'tap(text="语言")', tap: '[data-row="lang"]', view: 'lang' },
      { say: '点「添加语言」，搜索并选择 English (United States)。', act: 'tap(text="添加语言") · tap(text="English (United States)")', tap: '[data-row="add"]', view: 'addlang', hl: 'al0' },
      { say: '把 English 拖到第一位，设为系统语言。', act: 'swipe(540,1006 → 540,742)', view: 'lang', lang: 'en', hl: 'l1' },
      { say: '再读一次屏幕确认：界面已经是英文了。', act: 'ui_dump()', view: 'lang', lang: 'en', scan: true }
    ];
    var st = { view: 'home', lang: 'zh', installed: false, recents: [], shots: 0, hl: null };
    var token = 0, running = false, isPaused = false, resumeFns = [], started = false, inView = false;

    function render(extra) {
      var s = { view: st.view, lang: st.lang, installed: false, recents: [], shots: 0, hl: extra && extra.hl };
      screen.innerHTML = screenHTML(s);
    }
    function msg(cls, html) {
      var li = document.createElement('li');
      li.className = 'msg ' + cls;
      li.innerHTML = html;
      feed.appendChild(li);
      feed.scrollTop = feed.scrollHeight;
      return li;
    }
    function waitResume() {
      if (!isPaused) return Promise.resolve();
      return new Promise(function (r) { resumeFns.push(r); });
    }
    take.addEventListener('change', function () {
      isPaused = take.checked;
      paused.hidden = !isPaused;
      if (isPaused) msg('msg--sys', '你取得了设备控制权，Agent 已暂停（一台设备只有一把锁）');
      else {
        msg('msg--sys is-ok', '控制权交还给 Agent，继续执行');
        resumeFns.splice(0).forEach(function (f) { f(); });
      }
    });
    async function run() {
      var my = ++token;
      running = true;
      runBtn.disabled = true;
      saveBtn.disabled = true; saveNote.textContent = '任务完成后可保存';
      feed.innerHTML = '';
      st.view = 'home'; st.lang = 'zh'; render();
      // typewriter
      typed.innerHTML = '<span class="tw"></span><span class="caret"></span>';
      var tw = $('.tw', typed);
      for (var i = 1; i <= TASK.length; i++) {
        tw.textContent = TASK.slice(0, i);
        await sleep(RM ? 0 : 70);
        if (my !== token) return;
      }
      await sleep(350);
      msg('msg--user', esc(TASK));
      typed.innerHTML = '<span class="placeholder">用一句话描述任务…</span>';
      await sleep(500);
      for (var n = 0; n < STEPS.length; n++) {
        await waitResume();
        if (my !== token) return;
        var s = STEPS[n];
        var li = msg('msg--agent', '<p class="msg__step">第 ' + (n + 1) + ' 步 <span class="res res--run">执行中</span></p>' + esc(s.say) + '<br><code class="msg__act">' + esc(s.act) + '</code>');
        if (s.scan) {
          var g = document.createElement('span'); g.className = 'scan-glow'; screen.appendChild(g);
          setTimeout(function () { g.remove(); }, 1300);
        }
        await sleep(700);
        if (s.tap) { var el = $(s.tap, screen); if (el) tapRing(screen, el); await sleep(260); }
        await waitResume();
        if (my !== token) return;
        st.view = s.view; if (s.lang) st.lang = s.lang;
        render({ hl: s.hl });
        $('.res', li).className = 'res res--ok';
        $('.res', li).textContent = '完成';
        await sleep(950);
      }
      msg('msg--sys is-ok', '任务完成：系统语言已切换为 English，共 ' + STEPS.length + ' 步');
      saveBtn.disabled = false;
      saveNote.textContent = '把这次成功的过程存成脚本';
      running = false;
      runBtn.disabled = false;
      $('span', runBtn).textContent = '重新运行';
    }
    runBtn.addEventListener('click', function () {
      if (running) return;
      if (take.checked) { take.checked = false; take.dispatchEvent(new Event('change')); }
      run();
    });
    saveBtn.addEventListener('click', function () {
      saveBtn.disabled = true;
      saveNote.textContent = '已保存为脚本「切换系统语言为英文」（' + STEPS.length + ' 步），以后重放不再调用模型。';
      toast('已保存为脚本');
    });
    function maybeStart() {
      if (!started && inView && !panel.hidden) { started = true; run(); }
    }
    panel.addEventListener('tab:shown', maybeStart);
    watch(panel, function (v) { inView = v; maybeStart(); });
    render();
  })();

  /* ================= demo e: RBAC & audit ================= */
  (function () {
    var menu = $('#rbac-menu');
    if (!menu) return;
    var A = 'admin', Q = 'qa', G = 'guest', ALL = [A, Q, G];
    var USERS = { admin: 'admin', qa: 'li.test', guest: 'visitor' };
    var MENU = [
      ['总览', ALL, true],
      ['云手机', null], ['云手机管理', ALL], ['ADB 连接', [A, Q]], ['分组管理', [A]], ['预约管理', [A, Q]],
      ['自动化', null], ['脚本', [A, Q]], ['作业记录', ALL], ['定时计划', [A, Q]], ['Agent 任务', [A, Q]], ['模型配置', [A]],
      ['镜像实例', null], ['Android 设备', [A]], ['Redroid 镜像', [A]], ['硬件配置', [A]], ['网络配置', [A]], ['设备参数', [A]],
      ['系统管理', null], ['用户管理', [A]], ['角色权限', [A]], ['菜单管理', [A]], ['变更记录', [A]], ['登录日志', [A]], ['授权', [A]], ['移动端', [A]]
    ];
    var ACTIONS = [
      ['connect', '连接', 'monitor', [A, Q], 'primary', '连接设备，进入远程工作台'],
      ['shell', '打开 Shell', 'terminal', [A, Q], 'outline', '打开 Shell'],
      ['adb', '开启 ADB', 'key', [A, Q], 'outline', '为设备打开远程 ADB 端口'],
      ['release', '结束使用', 'logout', [A, Q], 'outline', '结束使用，释放设备'],
      ['reset', '重置实例', 'refresh', [A], 'danger', '重置实例（危险操作，单独授权）'],
      ['delete', '删除实例', 'x', [A], 'danger', '删除实例（危险操作，单独授权）']
    ];
    var NOTES = {
      admin: '管理员拥有全部菜单；「重置」「删除」是危险操作，需要单独的权限码，执行前还会展示影响确认。',
      qa: '测试工程师可以连接和调试设备，但没有危险操作权限，所以这两个按钮根本不出现。',
      guest: '只读访客只能看到设备状态和作业记录，看不到任何操作按钮。'
    };
    var role = 'admin';
    var audit = $('#rbac-audit');
    function addAudit(time, who, what, sub, isNew) {
      var li = document.createElement('li');
      if (isNew) li.className = 'is-new';
      li.innerHTML = '<time>' + time + '</time><span><b>' + esc(who) + '</b> ' + esc(what) + '<small>' + esc(sub) + '</small></span>';
      audit.insertBefore(li, audit.firstChild);
    }
    [['09:12:04', 'admin', '新建实例', 'SR Android 16 · Web'],
     ['09:30:41', 'li.test', '连接设备', 'Android13-Finger-Gms-GPU · Web'],
     ['09:31:02', 'li.test', 'Agent 任务：点击「设置」', 'Android13-Finger-Gms-GPU · 发起人 li.test'],
     ['09:48:15', 'ci-bot', '作业 screenshot.capture × 8 台', '来源 API Token'],
     ['10:02:37', 'admin', '在手机 App 上连接设备', 'SR Android 16 · App']
    ].forEach(function (r) { addAudit(r[0], r[1], r[2], r[3]); });

    function render(animate) {
      var html = '', group = null, groupHas = false, buf = '';
      function flush() { if (group !== null && groupHas) html += buf; }
      MENU.forEach(function (m) {
        if (!m[1]) { flush(); group = m[0]; groupHas = false; buf = '<li class="grp">' + m[0] + '</li>'; return; }
        var ok = m[1].indexOf(role) >= 0;
        if (m[2]) { if (ok) html += '<li class="itm is-top">' + m[0] + '</li>'; return; }
        if (ok) { groupHas = true; buf += '<li class="itm' + (animate ? ' is-new' : '') + '">' + m[0] + '</li>'; }
      });
      flush();
      menu.innerHTML = html;
      $('#rbac-user').textContent = USERS[role];
      var acts = ACTIONS.filter(function (a) { return a[3].indexOf(role) >= 0; });
      $('#rbac-actions').innerHTML = acts.length ? acts.map(function (a) {
        var cls = a[4] === 'primary' ? 'btn--primary' : a[4] === 'danger' ? 'btn--outline btn--danger-ol' : 'btn--outline';
        return '<button type="button" class="btn btn--sm ' + cls + '" data-act="' + a[0] + '">' + icon(a[2]) + a[1] + '</button>';
      }).join('') : '<p class="small muted">（没有可用的操作）</p>';
      $('#rbac-note').textContent = NOTES[role];
    }
    $$('[data-role]').forEach(function (b, i, all) {
      b.addEventListener('click', function () {
        role = b.dataset.role;
        all.forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); x.tabIndex = x === b ? 0 : -1; });
        render(true);
      });
      b.tabIndex = i === 0 ? 0 : -1;
      b.addEventListener('keydown', function (e) {
        var j = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? (i + 1) % all.length : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? (i - 1 + all.length) % all.length : -1;
        if (j >= 0) { e.preventDefault(); all[j].focus(); all[j].click(); }
      });
    });
    $('#rbac-actions').addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b) return;
      var a = ACTIONS.filter(function (x) { return x[0] === b.dataset.act; })[0];
      addAudit(hhmmss().slice(0, 8), USERS[role], a[5], 'Android13-Finger-Gms-GPU · Web', true);
      if (a[4] === 'danger') toast('演示：真实环境会先展示影响确认（目标、在用的人、数据影响）');
    });
    render(false);
  })();

  /* ================= gallery lightbox ================= */
  (function () {
    var dlg = $('#lightbox');
    if (!dlg || typeof dlg.showModal !== 'function') return;
    var img = $('#lightbox-img'), cap = $('#lightbox-cap');
    var group = 'web', index = 0, opener = null;
    function items(g) { return $$('[data-lightbox="' + g + '"]'); }
    function show() {
      var list = items(group), b = list[index], im = $('img', b);
      img.src = im.dataset.src || im.currentSrc || im.src;
      img.alt = im.alt;
      var fc = b.closest('figure').querySelector('figcaption');
      var bt = fc.querySelector('b');
      cap.textContent = (index + 1) + ' / ' + list.length + ' · ' + (bt ? bt.textContent + '：' + fc.textContent.slice(bt.textContent.length) : fc.textContent);
    }
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-lightbox]');
      if (!b) return;
      opener = b; group = b.dataset.lightbox; index = Number(b.dataset.index);
      show(); dlg.showModal();
      $('#lightbox-close').focus();
    });
    function move(d) { var n = items(group).length; index = (index + d + n) % n; show(); }
    $('#lightbox-prev').addEventListener('click', function () { move(-1); });
    $('#lightbox-next').addEventListener('click', function () { move(1); });
    $('#lightbox-close').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); move(1); }
    });
    dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.classList.contains('lightbox__in')) dlg.close(); });
    dlg.addEventListener('close', function () { if (opener) opener.focus(); });
  })();

  /* ================= demo video with graceful fallback ================= */
  (function () {
    var video = $('#demo-video'), box = $('#video-box'), soon = $('#video-soon');
    if (!video) return;
    var source = $('source', video), checked = false;
    function missing() {
      if (box.classList.contains('is-missing')) return;
      box.classList.add('is-missing');
      video.removeAttribute('controls');
      video.setAttribute('aria-label', 'Redroid Cloud 产品演示（视频即将上线）');
      soon.hidden = false;
    }
    source.addEventListener('error', missing);
    video.addEventListener('error', missing);
    watch(box, function (v) {
      if (!v || checked) return;
      checked = true;
      if (location.protocol === 'file:') { missing(); return; }
      fetch(source.getAttribute('src'), { method: 'HEAD', cache: 'no-store' }).then(function (r) {
        var type = r.headers.get('content-type') || '';
        if (!r.ok || /text\/html/.test(type)) missing();
      }).catch(missing);
    }, '600px');
  })();

  /* ================= community constellation ================= */
  (function () {
    var canvas = $('#community-canvas'), sec = $('#community');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d'), W = 0, H = 0, pts = [], running = false, inView = false, raf = 0, last = 0;
    var ptr = { x: -9999, y: -9999 };
    function layout() {
      var r = canvas.getBoundingClientRect(); W = r.width; H = r.height;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(70, W * H / 16000));
      pts = [];
      for (var i = 0; i < n; i++) pts.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * 14, vy: (Math.random() - .5) * 14 });
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < pts.length; i++) {
        var a = pts[i];
        for (var j = i + 1; j < pts.length; j++) {
          var b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 130) { ctx.strokeStyle = 'rgba(84,216,244,' + ((1 - d / 130) * 0.16).toFixed(3) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
        }
        var dp = Math.hypot(a.x - ptr.x, a.y - ptr.y);
        if (dp < 170) { ctx.strokeStyle = 'rgba(147,239,255,' + ((1 - dp / 170) * 0.4).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(ptr.x, ptr.y); ctx.stroke(); }
        ctx.fillStyle = 'rgba(147,239,255,0.55)'; ctx.beginPath(); ctx.arc(a.x, a.y, 1.6, 0, 6.283); ctx.fill();
      }
    }
    function frame(t) {
      if (!running) return;
      var dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
      pts.forEach(function (p) {
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
      });
      draw(); raf = requestAnimationFrame(frame);
    }
    function update() {
      var should = inView && pageVisible && !RM;
      if (should && !running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
      else if (!should && running) { running = false; cancelAnimationFrame(raf); }
    }
    sec.addEventListener('pointermove', function (e) { var r = canvas.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; if (!running) draw(); });
    sec.addEventListener('pointerleave', function () { ptr.x = ptr.y = -9999; if (!running) draw(); });
    layout(); draw();
    if ('ResizeObserver' in window) new ResizeObserver(function () { layout(); draw(); }).observe(canvas);
    watch(sec, function (v) { inView = v; update(); });
    visListeners.push(update);
  })();
})();
