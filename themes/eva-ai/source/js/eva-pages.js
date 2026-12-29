(function () {
  'use strict';

  function ready(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else {
      fn();
    }
  }

  function initPattern() {
    var panel = document.getElementById('pattern-panel');
    if (!panel) return;
    var btns = Array.prototype.slice.call(panel.querySelectorAll('.pattern-btn'));
    var code = document.getElementById('pattern-code');
    var desc = document.getElementById('pattern-desc');
    var status = document.getElementById('pattern-status');
    var action = document.getElementById('pattern-action');
    var data = {
      blue: {
        code: 'PATTERN: BLUE',
        desc: '一切正常。第三新东京市维持常规警戒，MAGI 系统持续监测神经信号与 Pattern 波动。',
        status: 'ALL SYSTEMS NOMINAL',
        action: 'ROUTINE MONITORING'
      },
      orange: {
        code: 'PATTERN: ORANGE',
        desc: '检测到不明 Pattern 波动。都市进入警戒状态，EVA 驾驶员待命，MAGI 开始追踪信号来源。',
        status: 'UNKNOWN PATTERN DETECTED',
        action: 'STANDBY / TRACKING'
      },
      red: {
        code: 'PATTERN: RED',
        desc: '非常事态。确认敌对目标接近，全部防御协议解锁，NERV 总部进入最高级别战备。',
        status: 'HOSTILE TARGET CONFIRMED',
        action: 'FULL DEFENSE / LAUNCH'
      }
    };
    function apply(p) {
      var info = data[p] || data.blue;
      panel.setAttribute('data-pattern', p);
      btns.forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-pattern') === p);
      });
      if (code) code.textContent = info.code;
      if (desc) desc.textContent = info.desc;
      if (status) status.textContent = info.status;
      if (action) action.textContent = info.action;
    }
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        apply(b.getAttribute('data-pattern'));
      });
    });
  }

  function initAtField() {
    var panel = document.getElementById('at-panel');
    var btn = document.getElementById('at-toggle');
    var stage = document.getElementById('at-stage');
    var label = document.getElementById('at-state-label');
    if (!panel || !btn) return;
    function setDeployed(on) {
      panel.classList.toggle('deployed', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.textContent = on ? '收起 A.T. FIELD' : '展开 A.T. FIELD';
      if (label) {
        label.textContent = on ? 'DEPLOYED' : 'STANDBY';
        label.classList.toggle('text-green', true);
      }
    }
    function toggle() {
      setDeployed(!panel.classList.contains('deployed'));
    }
    btn.addEventListener('click', toggle);
    if (stage) stage.addEventListener('click', toggle);
  }

  function initMagi() {
    var box = document.getElementById('magi-console-box');
    if (!box) return;
    var cores = Array.prototype.slice.call(box.querySelectorAll('.magi-core'));
    var log = document.getElementById('magi-log');
    var fill = document.getElementById('magi-fill');
    var verdictEl = document.getElementById('magi-verdict');
    var consensusEl = document.getElementById('magi-consensus-val');
    var presetBtns = Array.prototype.slice.call(box.querySelectorAll('.preset-btn'));
    var labels = { approve: 'APPROVE', hold: 'HOLD', reject: 'REJECT' };
    var cycle = { approve: 'hold', hold: 'reject', reject: 'approve' };
    var presets = {
      eva01: {
        votes: ['approve', 'approve', 'approve'],
        log: '> 议题「启动初号机」// MELCHIOR-1 / BALTHASAR-2 / CASPER-3 一致同意。决议通过：初号机启动许可已下发。'
      },
      archive: {
        votes: ['approve', 'approve', 'hold'],
        log: '> 议题「开放观测档案」// 2/3 赞成，决议通过：观测档案访问权限开放至 A-17。'
      },
      complement: {
        votes: ['approve', 'hold', 'reject'],
        log: '> 议题「人类补完计划」// CASPER-3 投下反对票，决议否决：协议已冻结。'
      }
    };

    function calc() {
      var approve = 0;
      var hold = 0;
      var reject = 0;
      cores.forEach(function (c) {
        var v = c.getAttribute('data-vote');
        if (v === 'approve') approve += 1;
        else if (v === 'hold') hold += 1;
        else reject += 1;
      });
      var pct = Math.round(((approve + hold * 0.5) / cores.length) * 100);
      var verdict = 'REJECTED';
      if (approve >= 2) verdict = 'APPROVED';
      else if (approve === 0 && reject >= 2) verdict = 'VETOED';
      return { approve: approve, hold: hold, reject: reject, pct: pct, verdict: verdict };
    }

    function render() {
      var s = calc();
      if (consensusEl) consensusEl.textContent = s.pct + '%';
      if (fill) {
        fill.style.width = s.pct + '%';
        fill.classList.toggle('reject', s.verdict !== 'APPROVED');
      }
      if (verdictEl) {
        verdictEl.textContent = s.verdict;
        verdictEl.classList.remove('magi-verdict-approved', 'magi-verdict-rejected', 'magi-verdict-vetoed');
        verdictEl.classList.add('magi-verdict-' + s.verdict.toLowerCase());
      }
      return s;
    }

    function setVote(core, vote) {
      core.setAttribute('data-vote', vote);
      var voteEl = core.querySelector('.core-vote');
      if (voteEl) voteEl.textContent = labels[vote];
    }

    cores.forEach(function (core) {
      core.addEventListener('click', function () {
        var cur = core.getAttribute('data-vote') || 'approve';
        var next = cycle[cur] || 'approve';
        setVote(core, next);
        core.classList.remove('flash');
        void core.offsetWidth;
        core.classList.add('flash');
        var s = render();
        var idEl = core.querySelector('.core-id');
        if (log) {
          log.textContent = '> ' + (idEl ? idEl.textContent : 'CORE') + ' 立场变更：' + labels[next] + ' · 共识 ' + s.pct + '% · 当前判定：' + s.verdict;
        }
      });
    });

    presetBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-preset');
        var preset = presets[key];
        if (!preset) return;
        cores.forEach(function (core, i) {
          setVote(core, preset.votes[i] || 'hold');
          core.classList.remove('flash');
          void core.offsetWidth;
          core.classList.add('flash');
        });
        render();
        if (log) log.textContent = preset.log;
        presetBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
      });
    });

    render();
  }

  function initGeofront() {
    var layers = Array.prototype.slice.call(document.querySelectorAll('.geo-layer'));
    if (!layers.length) return;
    var title = document.getElementById('geo-title');
    var code = document.getElementById('geo-code');
    var desc = document.getElementById('geo-desc');
    var depth = document.getElementById('geo-depth');
    var status = document.getElementById('geo-status');
    layers.forEach(function (layer) {
      layer.addEventListener('click', function () {
        layers.forEach(function (l) { l.classList.toggle('active', l === layer); });
        if (title) title.textContent = layer.getAttribute('data-title') || '';
        if (code) code.textContent = layer.getAttribute('data-code') || '';
        if (desc) desc.textContent = layer.getAttribute('data-desc') || '';
        if (depth) depth.textContent = layer.getAttribute('data-depth') || '';
        if (status) status.textContent = layer.getAttribute('data-status') || '';
      });
    });
  }

  ready(function () {
    initPattern();
    initAtField();
    initMagi();
    initGeofront();
  });
})();
