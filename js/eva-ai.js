(function () {
  'use strict';

  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var docEl = document.documentElement;

  // Add the js class before first paint so reveal animations do not flash.
  if (!reduceMotion) {
    docEl.classList.add('js');
  }

  function ready(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else {
      fn();
    }
  }

  function initHeader() {
    var header = document.getElementById('site-header');
    var toggle = document.getElementById('nav-toggle');
    if (!header || !toggle) return;
    function closeNav() {
      header.classList.remove('nav-open');
      toggle.setAttribute('aria-expanded', 'false');
    }
    toggle.addEventListener('click', function () {
      var open = header.classList.toggle('nav-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeNav();
    });
    var nav = document.getElementById('site-nav');
    if (nav) {
      nav.addEventListener('click', function (e) {
        if (e.target && e.target.tagName === 'A') closeNav();
      });
    }
  }

  function initReveal() {
    var els = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
    if (!els.length) return;
    if (reduceMotion || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('reveal-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('reveal-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    els.forEach(function (el) { io.observe(el); });
  }

  function initTerminal() {
    var target = document.getElementById('terminal-typing');
    if (!target) return;
    var lines = (window.EVA_THEME && Array.isArray(window.EVA_THEME.terminalLines) && window.EVA_THEME.terminalLines.length)
      ? window.EVA_THEME.terminalLines
      : ['INITIALIZING MAGI SYSTEM ... OK'];
    if (reduceMotion) {
      target.textContent = String(lines[0]);
      return;
    }
    var li = 0;
    var ci = 0;
    var deleting = false;
    function tick() {
      var line = String(lines[li]);
      if (!deleting) {
        ci += 1;
        target.textContent = line.slice(0, ci);
        if (ci >= line.length) {
          deleting = true;
          window.setTimeout(tick, 1900);
          return;
        }
        window.setTimeout(tick, 32 + Math.random() * 36);
      } else {
        ci -= 3;
        if (ci <= 0) {
          ci = 0;
          deleting = false;
          li = (li + 1) % lines.length;
          target.textContent = '';
          window.setTimeout(tick, 420);
          return;
        }
        target.textContent = line.slice(0, ci);
        window.setTimeout(tick, 16);
      }
    }
    window.setTimeout(tick, 450);
  }

  function initClock() {
    var clock = document.getElementById('hero-clock');
    if (!clock) return;
    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    function update() {
      var d = new Date();
      clock.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
    }
    update();
    window.setInterval(update, 1000);
  }

  function fallbackCopy(text, done) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      done(!!ok);
    } catch (err) {
      done(false);
    }
  }

  function initCodeBlocks() {
    var figures = Array.prototype.slice.call(document.querySelectorAll('figure.highlight'));
    figures.forEach(function (fig) {
      if (fig.querySelector('.code-toolbar')) return;
      var lang = 'code';
      var classes = Array.prototype.slice.call(fig.classList);
      for (var i = 0; i < classes.length; i++) {
        var c = classes[i];
        if (c !== 'highlight' && c !== 'line-numbers' && c !== 'js-render') {
          lang = c;
          break;
        }
      }
      var bar = document.createElement('div');
      bar.className = 'code-toolbar';
      var label = document.createElement('span');
      label.className = 'code-lang';
      label.textContent = '// ' + lang.toUpperCase();
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'code-copy';
      btn.textContent = 'COPY';
      btn.setAttribute('aria-label', '复制代码');
      btn.addEventListener('click', function () {
        var codeEl = fig.querySelector('td.code') || fig.querySelector('pre');
        var text = codeEl ? codeEl.textContent : '';
        text = text.replace(/\n$/, '');
        function finish(ok) {
          btn.textContent = ok ? 'COPIED' : 'FAILED';
          btn.classList.toggle('copied', !!ok);
          window.setTimeout(function () {
            btn.textContent = 'COPY';
            btn.classList.remove('copied');
          }, 1600);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () { finish(true); }).catch(function () { fallbackCopy(text, finish); });
        } else {
          fallbackCopy(text, finish);
        }
      });
      bar.appendChild(label);
      bar.appendChild(btn);
      fig.insertBefore(bar, fig.firstChild);
    });
  }

  function initScroll() {
    var fill = document.getElementById('sync-fill');
    var syncLabel = document.getElementById('sync-value');
    var readFill = document.getElementById('read-fill');
    var postSync = document.getElementById('post-sync');
    var readout = document.getElementById('eva-readout');
    var toTop = document.getElementById('eva-to-top');
    var content = document.getElementById('post-content');
    var ticking = false;

    function pad3(n) {
      var s = String(n);
      while (s.length < 3) s = '0' + s;
      return s;
    }
    function pad2(n) {
      var s = String(n);
      while (s.length < 2) s = '0' + s;
      return s;
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        ticking = false;
        var doc = document.documentElement;
        var max = Math.max(1, doc.scrollHeight - window.innerHeight);
        var y = window.scrollY || doc.scrollTop || 0;
        var pct = Math.min(100, Math.max(0, (y / max) * 100));
        if (fill) fill.style.width = pct.toFixed(1) + '%';
        if (syncLabel) syncLabel.textContent = 'SYNC ' + pad2(Math.round(pct)) + '%';
        if (readout) readout.textContent = 'SYS://ONLINE · SCROLL ' + pad3(Math.round(pct)) + '%';
        if (toTop) toTop.classList.toggle('show', y > 420);
        if (content && (readFill || postSync)) {
          var rect = content.getBoundingClientRect();
          var total = Math.max(1, rect.height - window.innerHeight * 0.55);
          var read = Math.min(1, Math.max(0, (window.innerHeight * 0.45 - rect.top) / total));
          var rp = read * 100;
          if (readFill) readFill.style.width = rp.toFixed(1) + '%';
          if (postSync) postSync.textContent = rp.toFixed(1) + '%';
        }
      });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();

    if (toTop) {
      toTop.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      });
    }
  }

  function initCanvas() {
    var canvas = document.getElementById('neural-canvas');
    if (!canvas || reduceMotion) return;
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return;

    var W = 0;
    var H = 0;
    var DPR = Math.min(2, window.devicePixelRatio || 1);
    var nodes = [];
    var raf = null;
    var running = false;
    var mouse = { x: -9999, y: -9999 };

    function makeNode() {
      return {
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        r: 1 + Math.random() * 1.8,
        hue: Math.random() < 0.62 ? 'purple' : 'green',
        phase: Math.random() * Math.PI * 2
      };
    }

    function resize() {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.floor(W * DPR);
      canvas.height = Math.floor(H * DPR);
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      var targetCount = Math.max(22, Math.min(64, Math.round((W * H) / 28000)));
      while (nodes.length < targetCount) nodes.push(makeNode());
      if (nodes.length > targetCount) nodes.length = targetCount;
    }

    function draw(t) {
      if (!running) return;
      ctx.clearRect(0, 0, W, H);
      var linkDist = Math.min(170, Math.max(110, W * 0.11));
      var i;
      var j;
      for (i = 0; i < nodes.length; i++) {
        var a = nodes[i];
        a.x += a.vx;
        a.y += a.vy;
        if (a.x < -20) a.x = W + 20;
        if (a.x > W + 20) a.x = -20;
        if (a.y < -20) a.y = H + 20;
        if (a.y > H + 20) a.y = -20;
        var dxm = mouse.x - a.x;
        var dym = mouse.y - a.y;
        var dm = Math.sqrt(dxm * dxm + dym * dym);
        if (dm < 140 && dm > 0.1) {
          a.x += (dxm / dm) * 0.18;
          a.y += (dym / dm) * 0.18;
        }
        for (j = i + 1; j < nodes.length; j++) {
          var b = nodes[j];
          var dx = b.x - a.x;
          var dy = b.y - a.y;
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d < linkDist) {
            var alpha = (1 - d / linkDist) * 0.22;
            ctx.strokeStyle = (a.hue === 'green' || b.hue === 'green')
              ? 'rgba(107,255,143,' + alpha.toFixed(3) + ')'
              : 'rgba(155,92,255,' + alpha.toFixed(3) + ')';
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
      for (i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        var pulse = 0.65 + Math.sin(t * 0.001 + n.phase) * 0.35;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = n.hue === 'green'
          ? 'rgba(107,255,143,' + (0.55 * pulse).toFixed(3) + ')'
          : 'rgba(185,140,255,' + (0.55 * pulse).toFixed(3) + ')';
        ctx.fill();
      }
      raf = window.requestAnimationFrame(draw);
    }

    function start() {
      if (running) return;
      running = true;
      raf = window.requestAnimationFrame(draw);
    }
    function stop() {
      running = false;
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = null;
      }
    }

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', function (e) {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    }, { passive: true });
    window.addEventListener('mouseleave', function () {
      mouse.x = -9999;
      mouse.y = -9999;
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });
    start();
  }

  ready(function () {
    initHeader();
    initReveal();
    initTerminal();
    initClock();
    initCodeBlocks();
    initScroll();
    initCanvas();
  });
})();
