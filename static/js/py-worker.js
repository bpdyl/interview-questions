/**
 * py-worker.js: Web Worker that loads Pyodide and executes Python code.
 * Communicates with the main thread via postMessage.
 */

let pyodide = null;
let isInitialized = false;

/**
 * Initialize Pyodide from local static assets.
 */
async function initPyodide() {
  if (isInitialized) return;
  
  try {
    // Load Pyodide from local vendor directory
    const indexURL = '/static/vendor/pyodide/';
    
    // Import the loadPyodide function from the local distribution
    // The main pyodide.js file should be available at /static/vendor/pyodide/pyodide.js
    importScripts(indexURL + 'pyodide.js');
    
    // Now loadPyodide should be available
    if (typeof loadPyodide === 'undefined') {
      throw new Error('loadPyodide is not defined. Ensure Pyodide assets are at ' + indexURL);
    }
    
    pyodide = await loadPyodide({ indexURL });
    isInitialized = true;
    
    self.postMessage({ type: 'initialized', success: true });
  } catch (error) {
    self.postMessage({ 
      type: 'error', 
      message: `Failed to initialize Pyodide: ${error.message}`,
      details: error.toString()
    });
  }
}

/**
 * Execute Python code and capture output.
 */
async function executePython(code, timeout = 5000) {
  if (!isInitialized) {
    return {
      stdout: '',
      stderr: 'Error: Pyodide not initialized. Run setup first.',
      error: true
    };
  }
  
  try {
    // Capture stdout and stderr using Python's io module
    const setupCode = `
import sys
from io import StringIO

_stdout_capture = StringIO()
_stderr_capture = StringIO()
_old_stdout = sys.stdout
_old_stderr = sys.stderr
sys.stdout = _stdout_capture
sys.stderr = _stderr_capture
`;

    // Cleanup code
    const cleanupCode = `
sys.stdout = _old_stdout
sys.stderr = _old_stderr
_output_stdout = _stdout_capture.getvalue()
_output_stderr = _stderr_capture.getvalue()
`;

    // Run with timeout protection
    const wrappedCode = setupCode + code + cleanupCode;
    
    // Create a timeout promise
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Execution timeout (possible infinite loop)')), timeout);
    });
    
    // Run code with timeout
    const execPromise = (async () => {
      await pyodide.runPythonAsync(wrappedCode);
      const stdout = pyodide.globals.get('_output_stdout');
      const stderr = pyodide.globals.get('_output_stderr');
      return { stdout, stderr, error: false };
    })();
    
    const result = await Promise.race([execPromise, timeoutPromise]);
    return result;
  } catch (error) {
    // Capture exception traceback
    const traceback = error.message || error.toString();
    return {
      stdout: '',
      stderr: traceback,
      error: true
    };
  }
}

/**
 * Handle messages from the main thread.
 */
self.onmessage = async function(event) {
  const { type, code } = event.data;
  
  if (type === 'init') {
    await initPyodide();
  } else if (type === 'run') {
    const result = await executePython(code);
    self.postMessage({
      type: 'result',
      ...result
    });
  }
};
