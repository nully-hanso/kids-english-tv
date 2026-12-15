// 손글씨 이름이 붓으로 써지는 로딩 화면. titles.js(window.TITLES)가 먼저 있어야 해요.
// TitleSplash.show({ title: 'teumteum', bg, ink, art, ready, onDone })
//  - title: TITLES의 이름 id (teumteum, globe, chess, youtube, morning, maze)
//  - bg: 바탕(색 또는 CSS background), ink: 글씨 색, art: 바탕에 깔 그림 HTML(선택), emblem: 글씨 위에 둘 그림 주소(선택)
//  - ready: 진짜 로딩이 끝나면 풀리는 Promise(선택). 없으면 페이지 load
// 모션(motion-design): 붓은 '유체' 재질 → 획마다 천천히 시작해 천천히 멈춤(사인 곡선), 다음 획은 앞 획 65%에서 시작.
//  주 동작 = 획 드러남, 보조 = 먹이 스미듯 진해짐 + 글씨 전체가 6px 떠오르며 자리 잡음, 배경 = 아주 옅은 빛이 번짐.
//  아무 데나 누르면 바로 넘어가요. 움직임 줄이기를 켠 기기는 다 써진 글씨만 잠깐 보여요.
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var sine = function (t) { return -(Math.cos(Math.PI * t) - 1) / 2; };          // 붓이 지나가는 속도
  var outBack = function (t) { var c = 1.2; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }; // 5% 남짓 넘쳤다 자리 잡기

  function svgTitle(id) {
    var t = window.TITLES && window.TITLES[id];
    if (!t) return null;
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + t.w + ' ' + t.h);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', t.name);
    var defs = document.createElementNS(NS, 'defs');
    svg.appendChild(defs);
    var parts = t.strokes.map(function (s, i) {
      var cid = 'ts-' + id + '-' + i + '-' + Math.random().toString(36).slice(2, 7);
      var cp = document.createElementNS(NS, 'clipPath'); cp.id = cid;
      var r = document.createElementNS(NS, 'rect');
      // 붓 끝이 획 밖으로 조금 나가도 잘리지 않게 여유를 둠
      var x = s.x - 4, y = s.y - 4, w = s.w + 8, h = s.h + 8;
      r.setAttribute('x', x); r.setAttribute('y', y);
      r.setAttribute('width', s.dir === 'x' ? 0 : w); r.setAttribute('height', s.dir === 'y' ? 0 : h);
      cp.appendChild(r); defs.appendChild(cp);
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('d', s.d); p.setAttribute('fill', 'currentColor'); p.setAttribute('clip-path', 'url(#' + cid + ')');
      svg.appendChild(p);
      return { s: s, rect: r, path: p, full: s.dir === 'x' ? w : h, len: Math.max(s.w, s.h) };
    });
    return { svg: svg, parts: parts, t: t };
  }

  // 획마다 언제 시작해 얼마나 걸리는지. 긴 획은 길게, 전체는 1.9초 안
  function plan(parts) {
    var at = 0, out = [];
    parts.forEach(function (p) {
      var d = 150 + Math.min(1, p.len / 300) * 170;
      out.push({ p: p, start: at, dur: d });
      at += d * 0.65;
    });
    var end = out.length ? out[out.length - 1].start + out[out.length - 1].dur : 0;
    var k = end > 1900 ? 1900 / end : 1;
    out.forEach(function (o) { o.start *= k; o.dur *= k; });
    return { list: out, end: end * k };
  }

  function show(opt) {
    opt = opt || {};
    var reduce = false;
    try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* 그대로 */ }
    var made = svgTitle(opt.title || 'teumteum');
    if (!made) { if (opt.onDone) opt.onDone(); return; }

    var el = document.createElement('div');
    el.className = 'ts-layer';
    el.setAttribute('role', 'progressbar');
    el.setAttribute('aria-label', made.t.name + ' 여는 중');
    el.innerHTML = '<style>' +
      '.ts-layer{position:fixed;inset:0;z-index:2147483601;display:grid;place-items:center;overflow:hidden;transition:opacity .28s cubic-bezier(.3,0,1,1),transform .28s cubic-bezier(.3,0,1,1)}' +
      '.ts-layer.out{opacity:0;transform:scale(1.02)}' +
      '.ts-art{position:absolute;inset:0}.ts-art>*{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}' +
      '.ts-glow{position:absolute;inset:-20%;background:radial-gradient(closest-side,rgba(255,240,215,.13),transparent 70%);opacity:0;transition:opacity 1.6s cubic-bezier(.4,0,.2,1)}' +
      '.ts-word{position:relative;width:min(62vw,620px);will-change:transform}' +
      '.ts-word svg{display:block;width:100%;height:auto;overflow:visible}' +
      '.ts-bar{position:relative;margin:clamp(20px,4vh,36px) auto 0;width:42%;height:4px;border-radius:2px;background:color-mix(in srgb,currentColor 20%,transparent)}' +
      '.ts-fill{position:absolute;left:0;top:0;bottom:0;width:0;border-radius:2px;background:currentColor}' +
      '.ts-emblem{display:block;height:min(30vh,260px);width:auto;margin:0 auto clamp(16px,3vh,28px)}' +
      '</style><div class="ts-art"></div><div class="ts-glow"></div><div class="ts-word"></div>';
    el.style.background = opt.bg || '#141A2A';
    el.style.color = opt.ink || '#F3E9D6';
    if (opt.art) el.querySelector('.ts-art').innerHTML = opt.art;
    var word = el.querySelector('.ts-word');
    if (opt.emblem) { var em = new Image(); em.className = 'ts-emblem'; em.alt = ''; em.src = opt.emblem; word.appendChild(em); }
    word.appendChild(made.svg);
    var bar = document.createElement('div'); bar.className = 'ts-bar';
    var fill = document.createElement('div'); fill.className = 'ts-fill';
    bar.appendChild(fill); word.appendChild(bar);
    document.body.appendChild(el);

    var glow = el.querySelector('.ts-glow');
    requestAnimationFrame(function () { glow.style.opacity = '1'; }); // 배경 층: 옅은 빛이 번짐

    var P = plan(made.parts), t0 = performance.now(), done = false, loaded = false, raf = 0;
    var ready = opt.ready || new Promise(function (res) {
      if (document.readyState === 'complete') res(); else addEventListener('load', res, { once: true });
    });
    ready.then(function () { loaded = true; }, function () { loaded = true; });

    function finish() {
      if (done) return; done = true; cancelAnimationFrame(raf);
      if (reduce) { el.remove(); if (opt.onDone) opt.onDone(); return; }
      el.classList.add('out');
      setTimeout(function () { el.remove(); if (opt.onDone) opt.onDone(); }, 300);
    }
    el.addEventListener('pointerdown', finish);

    if (reduce) {
      made.parts.forEach(function (p) { p.rect.setAttribute(p.s.dir === 'x' ? 'width' : 'height', p.full); });
      fill.style.width = '100%';
      ready.then(function () { setTimeout(finish, 500); }, finish);
      return;
    }

    var HOLD = 450, MAX = 6000; // 다 쓴 뒤 잠깐 머묾, 아무리 늦어도 6초
    function frame(now) {
      var t = now - t0;
      P.list.forEach(function (o) {
        var k = Math.max(0, Math.min(1, (t - o.start) / o.dur));
        o.p.rect.setAttribute(o.p.s.dir === 'x' ? 'width' : 'height', (o.p.full * sine(k)).toFixed(1));
        o.p.path.setAttribute('fill-opacity', (0.55 + 0.45 * sine(Math.min(1, k * 1.4))).toFixed(2)); // 먹이 스미듯
      });
      var w = Math.min(1, t / (P.end + 200));
      word.style.transform = 'translateY(' + (6 * (1 - outBack(w))).toFixed(2) + 'px)';
      // 진행 막대: 글씨 쓰는 동안 90%까지, 진짜 로딩이 끝나야 100%
      var prog = Math.min(0.9, t / (P.end + HOLD)) + (loaded ? 0.1 : 0);
      fill.style.width = (Math.min(1, prog) * 100).toFixed(1) + '%';
      if ((t > P.end + HOLD && loaded) || t > MAX) { fill.style.width = '100%'; setTimeout(finish, 120); return; }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
  }

  // 정적인 손글씨 이름(입구 화면의 이름표 등)
  function staticTitle(id, cls) {
    var t = window.TITLES && window.TITLES[id];
    if (!t) return '';
    return '<svg class="' + (cls || '') + '" viewBox="0 0 ' + t.w + ' ' + t.h + '" role="img" aria-label="' + t.name + '">' +
      t.strokes.map(function (s) { return '<path d="' + s.d + '" fill="currentColor"/>'; }).join('') + '</svg>';
  }

  window.TitleSplash = { show: show, title: staticTitle };
})();
