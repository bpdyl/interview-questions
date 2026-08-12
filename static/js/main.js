(function () {
  'use strict';

  // ---------- Theme toggle ----------
  var root = document.documentElement;
  var btn = document.getElementById('themeToggle');

  function setLabel() {
    if (!btn) return;
    var current = root.getAttribute('data-theme') || 'light';
    var label = btn.querySelector('.theme-toggle-label');
    if (label) label.textContent = current === 'dark' ? 'Dark' : 'Light';
  }

  if (btn) {
    setLabel();
    btn.addEventListener('click', function () {
      var next = (root.getAttribute('data-theme') === 'dark') ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (_) {}
      setLabel();
    });
  }

  // ---------- Filter ----------
  var filter = document.getElementById('qFilter');
  var cards = document.querySelectorAll('.question-card');

  if (filter && cards.length) {
    filter.addEventListener('input', function () {
      var q = filter.value.trim().toLowerCase();
      cards.forEach(function (c) {
        if (!q) {
          c.classList.remove('hidden-by-filter');
          return;
        }
        var t = (c.getAttribute('data-text') || '').toLowerCase();
        if (t.indexOf(q) >= 0) {
          c.classList.remove('hidden-by-filter');
        } else {
          c.classList.add('hidden-by-filter');
        }
      });
    });
  }

  // ---------- Expand / collapse all ----------
  var expandBtn = document.getElementById('expandAll');
  var collapseBtn = document.getElementById('collapseAll');

  if (expandBtn) {
    expandBtn.addEventListener('click', function () {
      cards.forEach(function (c) {
        if (!c.classList.contains('hidden-by-filter')) c.setAttribute('open', '');
      });
    });
  }
  if (collapseBtn) {
    collapseBtn.addEventListener('click', function () {
      cards.forEach(function (c) { c.removeAttribute('open'); });
    });
  }

  // ---------- Pomodoro Timer ----------
  (function () {
    var DURATION = 25 * 60 * 1000;
    var display  = document.getElementById('timerDisplay');
    var startBtn = document.getElementById('timerStart');
    var resetBtn = document.getElementById('timerReset');
    if (!display || !startBtn || !resetBtn) return;

    var ticker = null;

    function fmt(ms) {
      if (ms <= 0) return '0s';
      var s = Math.ceil(ms / 1000);
      var m = Math.floor(s / 60);
      s = s % 60;
      return m + ':' + (s < 10 ? '0' : '') + s;
    }

    function applyState() {
      var running = localStorage.getItem('timerRunning') === 'true';
      var end     = parseInt(localStorage.getItem('timerEnd') || '0', 10);
      var left    = end - Date.now();

      if (running && end && left > 0) {
        display.textContent = fmt(left);
        display.className   = 'timer-display timer-running';
        startBtn.style.display = 'none';
      } else if (end && left <= 0 && localStorage.getItem('timerEnd')) {
        display.textContent = '0s';
        display.className   = 'timer-display timer-expired';
        startBtn.style.display = 'none';
        localStorage.setItem('timerRunning', 'false');
      } else {
        display.textContent = '25:00';
        display.className   = 'timer-display';
        startBtn.style.display = '';
      }
    }

    function tick() {
      var end  = parseInt(localStorage.getItem('timerEnd') || '0', 10);
      var left = end - Date.now();
      if (left <= 0) {
        display.textContent = '0s';
        display.className   = 'timer-display timer-expired';
        localStorage.setItem('timerRunning', 'false');
        startBtn.style.display = 'none';
        clearInterval(ticker);
        ticker = null;
        return;
      }
      display.textContent = fmt(left);
      display.className   = 'timer-display timer-running';
    }

    startBtn.addEventListener('click', function () {
      var end = Date.now() + DURATION;
      localStorage.setItem('timerEnd', end.toString());
      localStorage.setItem('timerRunning', 'true');
      startBtn.style.display = 'none';
      clearInterval(ticker);
      ticker = setInterval(tick, 500);
      tick();
    });

    resetBtn.addEventListener('click', function () {
      clearInterval(ticker);
      ticker = null;
      localStorage.removeItem('timerEnd');
      localStorage.setItem('timerRunning', 'false');
      display.textContent = '25:00';
      display.className   = 'timer-display';
      startBtn.style.display = '';
    });

    // Restore on load
    applyState();
    if (localStorage.getItem('timerRunning') === 'true') {
      var end = parseInt(localStorage.getItem('timerEnd') || '0', 10);
      if (end - Date.now() > 0) {
        ticker = setInterval(tick, 500);
      }
    }
  })();

  // ---------- Keyboard: '/' focuses filter ----------
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement !== filter) {
      if (filter) {
        e.preventDefault();
        filter.focus();
      }
    }
  });

  // ---------- Playground button handler ----------
  var playgroundBtns = document.querySelectorAll('.playground-link-btn');
  if (playgroundBtns.length) {
    playgroundBtns.forEach(function(btn) {
      btn.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        
        var code = btn.getAttribute('data-code');
        if (code) {
          // Store code in localStorage with prefill key
          try {
            localStorage.setItem('playground:prefill', code);
          } catch (_) {
            console.warn('Failed to save code to localStorage');
          }
          
          // Navigate to playground
          window.location.href = '/playground';
        }
      });
    });
  }
})();
