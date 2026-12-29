(function () {
  'use strict';

  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function ready(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else {
      fn();
    }
  }

  function initSyncLab() {
    var box = document.getElementById('sync-lab-box');
    var range = document.getElementById('sync-range');
    if (!box || !range) return;
    var gauge = document.getElementById('sync-gauge');
    var readout = document.getElementById('sync-readout');
    var state = document.getElementById('sync-state');
    var conn = document.getElementById('sync-conn');
    var feedback = document.getElementById('sync-feedback');
    var protocol = document.getElementById('sync-protocol');
    var quote = document.getElementById('sync-quote');
    var wave = document.getElementById('sync-wave');
    var autoBtn = document.getElementById('sync-auto');
    var resetBtn = document.getElementById('sync-reset');
    var autoRaf = null;

    if (wave) {
      for (var i = 0; i < 28; i++) {
        var bar = document.createElement('span');
        bar.style.setProperty('--h', (0.25 + Math.random() * 0.75).toFixed(2));
        bar.style.animationDelay = (Math.random() * -1.2).toFixed(2) + 's';
        wave.appendChild(bar);
      }
    }

    function update() {
      var v = Math.max(0, Math.min(100, Number(range.value) || 0));
      if (gauge) gauge.style.setProperty('--sync', String(v));
      if (readout) readout.textContent = v + '%';
      var tier = 'stable';
      var st = 'STABLE';
      var cn = 'NEURAL LINK OK';
      var fb = 'LOW NOISE';
      var pr = 'NORMAL';
      var q = '不错嘛，这个同步率刚刚好。';
      if (v < 30) {
        tier = 'low';
        st = 'LOW LINK';
        cn = 'NO SIGNAL';
        fb = 'HIGH NOISE';
        pr = 'SEARCHING';
        q = '连接不稳定……再靠近一点。';
      } else if (v < 60) {
        tier = '';
        st = 'CONNECTING';
        cn = 'NEURAL LINK TRYING';
        fb = 'MEDIUM NOISE';
        pr = 'CALIBRATING';
        q = '神经同步中，别分心哦。';
      } else if (v < 80) {
        tier = 'stable';
        st = 'STABLE';
        cn = 'NEURAL LINK OK';
        fb = 'LOW NOISE';
        pr = 'NORMAL';
        q = '不错嘛，这个同步率刚刚好。';
      } else if (v < 95) {
        tier = 'high';
        st = 'HIGH SYNC';
        cn = 'NEURAL LINK LOCKED';
        fb = 'LOW NOISE';
        pr = 'HIGH OUTPUT';
        q = '四只眼都亮起来了，再来一点！';
      } else {
        tier = 'critical';
        st = 'CRITICAL';
        cn = 'OVERFLOW';
        fb = 'FEEDBACK LOOP';
        pr = 'OVERDRIVE';
        q = '就是现在——八号机，全速前进！';
      }
      box.setAttribute('data-tier', tier);
      if (state) state.textContent = st;
      if (conn) conn.textContent = cn;
      if (feedback) feedback.textContent = fb;
      if (protocol) protocol.textContent = pr;
      if (quote) quote.textContent = q;
      if (wave) wave.style.opacity = (0.35 + (v / 100) * 0.65).toFixed(2);
    }

    function stopAuto() {
      if (autoRaf) {
        window.cancelAnimationFrame(autoRaf);
        autoRaf = null;
      }
    }

    range.addEventListener('input', function () {
      stopAuto();
      update();
    });

    if (autoBtn) {
      autoBtn.addEventListener('click', function () {
        stopAuto();
        if (reduceMotion) {
          range.value = 100;
          update();
          return;
        }
        var from = Number(range.value) || 0;
        var start = null;
        function step(ts) {
          if (start === null) start = ts;
          var p = Math.min(1, (ts - start) / 1500);
          var eased = 1 - Math.pow(1 - p, 3);
          var val = Math.round(from + (100 - from) * eased);
          range.value = val;
          update();
          if (p < 1) {
            autoRaf = window.requestAnimationFrame(step);
          } else {
            autoRaf = null;
          }
        }
        autoRaf = window.requestAnimationFrame(step);
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        stopAuto();
        range.value = 68;
        update();
      });
    }

    update();
  }

  function initOverdrive() {
    var shell = document.getElementById('unit08-shell');
    var btn = document.getElementById('overdrive-toggle');
    if (!shell || !btn) return;
    function setMode(on) {
      shell.classList.toggle('overdrive', on);
      document.body.classList.toggle('unit08-overdrive', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.textContent = on ? 'OVERDRIVE // ACTIVE' : 'OVERDRIVE // 模拟';
    }
    btn.addEventListener('click', function () {
      setMode(btn.getAttribute('aria-pressed') !== 'true');
    });
  }

  function initQuotes() {
    var box = document.getElementById('mari-quote-box');
    if (!box) return;
    var quote = document.getElementById('mari-quote');
    var btns = Array.prototype.slice.call(box.querySelectorAll('.quote-btn'));
    btns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!quote) return;
        btns.forEach(function (b) { b.classList.toggle('active', b === btn); });
        quote.textContent = btn.getAttribute('data-line') || '';
        var small = document.createElement('small');
        small.textContent = btn.getAttribute('data-sub') || '';
        quote.appendChild(small);
        quote.classList.remove('pop');
        void quote.offsetWidth;
        quote.classList.add('pop');
      });
    });
  }

  function initTilt() {
    var visual = document.getElementById('unit08-visual');
    if (!visual || reduceMotion) return;
    if (window.matchMedia && !window.matchMedia('(hover: hover)').matches) return;
    var frame = visual.querySelector('.unit08-frame');
    if (!frame) return;
    visual.addEventListener('mousemove', function (e) {
      var r = visual.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      frame.style.setProperty('--ry', (x * 12).toFixed(1) + 'deg');
      frame.style.setProperty('--rx', (-y * 10).toFixed(1) + 'deg');
    });
    visual.addEventListener('mouseleave', function () {
      frame.style.setProperty('--ry', '0deg');
      frame.style.setProperty('--rx', '0deg');
    });
  }

  ready(function () {
    initSyncLab();
    initOverdrive();
    initQuotes();
    initTilt();
  });
})();
