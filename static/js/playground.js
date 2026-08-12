/**
 * playground.js: Main UI for the Python Playground.
 * Manages the editor, output panel, and Web Worker communication.
 */

(function () {
  'use strict';

  // ==================== DOM Elements ====================
  const codeEditor = document.getElementById('codeEditor');
  const runBtn = document.getElementById('runBtn');
  const clearBtn = document.getElementById('clearBtn');
  const resetBtn = document.getElementById('resetBtn');
  const outputPanel = document.getElementById('outputPanel');
  const statusLabel = document.getElementById('statusLabel');

  // ==================== Defaults ====================
  const DEFAULT_CODE = `# Welcome to Python Playground!
# Write and run Python code here.

print("Hello, Python!")
`;

  const STORAGE_KEY = 'playground:code';
  const PREFILL_KEY = 'playground:prefill';

  // ==================== Worker ====================
  let worker = null;

  function initWorker() {
    if (worker) return;
    worker = new Worker('/static/js/py-worker.js');
    
    worker.onmessage = function(event) {
      const { type, success, message, details, stdout, stderr, error } = event.data;
      
      if (type === 'initialized') {
        if (success) {
          setStatus('Ready', 'ready');
        } else {
          setStatus('Error: Pyodide failed to load', 'error');
        }
      } else if (type === 'result') {
        displayOutput(stdout, stderr, error);
        setStatus('Executed', 'done');
      } else if (type === 'error') {
        displayOutput('', message, true);
        setStatus('Error', 'error');
      }
    };
    
    worker.onerror = function(error) {
      displayOutput('', `Worker error: ${error.message}`, true);
      setStatus('Error', 'error');
    };

    // Initialize Pyodide
    setStatus('Loading Pyodide...', 'loading');
    worker.postMessage({ type: 'init' });
  }

  // ==================== UI Functions ====================

  function setStatus(text, state) {
    statusLabel.textContent = text;
    statusLabel.className = `playground-status playground-status--${state}`;
  }

  function displayOutput(stdout, stderr, isError) {
    outputPanel.innerHTML = '';
    
    if (!stdout && !stderr) {
      outputPanel.innerHTML = '<div class="playground-output-empty">No output.</div>';
      return;
    }

    if (stdout) {
      const stdoutEl = document.createElement('pre');
      stdoutEl.className = 'playground-output-line playground-output-stdout';
      stdoutEl.textContent = stdout;
      outputPanel.appendChild(stdoutEl);
    }

    if (stderr) {
      const stderrEl = document.createElement('pre');
      stderrEl.className = `playground-output-line ${isError ? 'playground-output-error' : 'playground-output-stderr'}`;
      stderrEl.textContent = stderr;
      outputPanel.appendChild(stderrEl);
    }
  }

  function runCode() {
    if (!worker || !codeEditor) return;
    
    const code = codeEditor.value;
    setStatus('Running...', 'running');
    displayOutput('', '', false);
    
    worker.postMessage({
      type: 'run',
      code: code
    });
    
    // Save code to localStorage
    saveCode(code);
  }

  function clearOutput() {
    outputPanel.innerHTML = '<div class="playground-output-empty">Output cleared.</div>';
    setStatus('Ready', 'ready');
  }

  function resetCode() {
    codeEditor.value = DEFAULT_CODE;
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(PREFILL_KEY);
    clearOutput();
    setStatus('Reset', 'ready');
  }

  // ==================== Storage ====================

  function saveCode(code) {
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch (_) {
      // localStorage full or disabled
    }
  }

  function loadCode() {
    // First check for prefill (from on-the-spot question)
    const prefill = localStorage.getItem(PREFILL_KEY);
    if (prefill) {
      codeEditor.value = prefill;
      localStorage.removeItem(PREFILL_KEY);
      return;
    }

    // Then check for saved code
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      codeEditor.value = saved;
      return;
    }

    // Use default
    codeEditor.value = DEFAULT_CODE;
  }

  // ==================== Event Listeners ====================

  if (runBtn) {
    runBtn.addEventListener('click', runCode);
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', clearOutput);
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', resetCode);
  }

  // Ctrl/Cmd + Enter to run
  if (codeEditor) {
    codeEditor.addEventListener('keydown', function(e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        runCode();
      }
    });
  }

  // ==================== Init ====================

  window.addEventListener('load', function() {
    loadCode();
    initWorker();
  });

  // Expose functions globally for debugging
  window.playground = {
    runCode,
    clearOutput,
    resetCode,
    getCode: () => codeEditor.value,
    setCode: (code) => { codeEditor.value = code; saveCode(code); }
  };

})();
