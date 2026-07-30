import React, { useState, useEffect, useRef } from 'react';
import { X, Play, Code, Check, Copy, RefreshCw, Send } from 'lucide-react';

// Shares the same Pyodide singleton as CodeBoxViewer
let pyodideInstance = null;
let pyodideLoading = false;
let pyodideCallbacks = [];

function loadPyodide() {
  if (pyodideInstance) return Promise.resolve(pyodideInstance);
  if (pyodideLoading) {
    return new Promise((resolve) => pyodideCallbacks.push(resolve));
  }
  pyodideLoading = true;
  return new Promise((resolve, reject) => {
    pyodideCallbacks.push(resolve);
    // Reuse existing script if already injected
    if (window.loadPyodide) {
      (async () => {
        try {
          const py = await window.loadPyodide({
            indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.25.1/full/'
          });
          pyodideInstance = py;
          pyodideLoading = false;
          pyodideCallbacks.forEach((cb) => cb(py));
          pyodideCallbacks = [];
        } catch (err) { reject(err); }
      })();
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/pyodide/v0.25.1/full/pyodide.js';
    script.onload = async () => {
      try {
        const py = await window.loadPyodide({
          indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.25.1/full/'
        });
        pyodideInstance = py;
        pyodideLoading = false;
        pyodideCallbacks.forEach((cb) => cb(py));
        pyodideCallbacks = [];
      } catch (err) { reject(err); }
    };
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

export default function CodeBoxEditorModal({ initialContent, onApply, onClose }) {
  const [code, setCode] = useState(initialContent?.code || '# Python 3 Live Playground\nnumbers = [10, 25, 45, 80]\ntotal = sum(numbers)\nprint("Numbers:", numbers)\nprint("Total:", total)');
  const [output, setOutput] = useState(initialContent?.output || '');
  const [consoleInput, setConsoleInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [pyStatus, setPyStatus] = useState('idle');

  const consoleContainerRef = useRef(null);

  useEffect(() => {
    if (consoleContainerRef.current && output) {
      consoleContainerRef.current.scrollTop = consoleContainerRef.current.scrollHeight;
    }
  }, [output]);

  const getPyodide = async () => {
    if (pyodideInstance) return pyodideInstance;
    setPyStatus('loading');
    try {
      const py = await loadPyodide();
      setPyStatus('ready');
      return py;
    } catch (err) {
      setPyStatus('error');
      throw err;
    }
  };

  const handleRunCode = async () => {
    setIsRunning(true);
    let logs = [];
    try {
      const py = await getPyodide();
      py.runPython(`
import sys, io
_stdout_capture = io.StringIO()
_stderr_capture = io.StringIO()
sys.stdout = _stdout_capture
sys.stderr = _stderr_capture
`);
      try { py.runPython(code); } catch (_) {}
      const stdout = py.runPython('_stdout_capture.getvalue()');
      const stderr = py.runPython('_stderr_capture.getvalue()');
      py.runPython(`sys.stdout = sys.__stdout__\nsys.stderr = sys.__stderr__`);
      if (stdout) logs.push(stdout.trim());
      if (stderr) logs.push('❌ ' + stderr.trim());
      if (!stdout && !stderr) logs.push('Script executed cleanly (no output).');
    } catch (err) {
      logs.push(`💥 Python Error: ${err.message}`);
    }
    const finalOut = logs.join('\n');
    setOutput(finalOut);
    setIsRunning(false);
    setPyStatus('ready');
  };

  const handleConsoleInputSubmit = async (e) => {
    if (e.key === 'Enter' && consoleInput.trim()) {
      e.preventDefault();
      const cmd = consoleInput.trim();
      setConsoleInput('');
      let newLogs = output ? `${output}\n>>> ${cmd}` : `>>> ${cmd}`;
      try {
        const py = await getPyodide();
        py.runPython(`
import sys, io
_stdout_capture = io.StringIO()
_stderr_capture = io.StringIO()
sys.stdout = _stdout_capture
sys.stderr = _stderr_capture
`);
        try { py.runPython(cmd); } catch (_) {}
        const stdout = py.runPython('_stdout_capture.getvalue()');
        const stderr = py.runPython('_stderr_capture.getvalue()');
        py.runPython(`sys.stdout = sys.__stdout__\nsys.stderr = sys.__stderr__`);
        if (stdout) newLogs += `\n${stdout.trim()}`;
        if (stderr) newLogs += `\n❌ ${stderr.trim()}`;
      } catch (err) {
        newLogs += `\n❌ ${err.message}`;
      }
      setOutput(newLogs);
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleSave = () => {
    onApply({ code, output });
  };

  return (
    <div className="webbox-editor-overlay animate-fadeIn">
      <div className="chart-builder-card max-w-5xl w-full flex flex-col gap-4 rounded-3xl p-6 shadow-2xl overflow-hidden max-h-[90vh]">

        {/* Modal Header */}
        <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--ui-border, rgba(255,255,255,0.15))' }}>
          <div className="flex items-center gap-3">
            <Code className="w-5 h-5" style={{ color: 'var(--ui-primary)' }} />
            <div>
              <h3 className="font-display font-bold text-lg" style={{ color: 'var(--ui-text)' }}>
                Python 3 Playground
              </h3>
              <p className="text-xs" style={{ color: 'var(--ui-muted)' }}>
                {pyStatus === 'loading'
                  ? '⏳ Loading Python 3 (Pyodide)...'
                  : pyStatus === 'error'
                    ? '❌ Python runtime unavailable — check network'
                    : 'Write Python, click Run to execute, use REPL below.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl border transition-all hover:scale-105"
            style={{
              background: 'var(--ui-control)',
              borderColor: 'var(--ui-border)',
              color: 'var(--ui-text)'
            }}
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 50-50 Left / Right Body */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 overflow-y-auto pr-1">

          {/* LEFT: CODE EDITOR */}
          <div className="md:col-span-6 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="chart-section-title">PYTHON CODE EDITOR</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="chart-palette-pill text-xs"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={handleRunCode}
                  disabled={isRunning}
                  className="chart-add-row-btn"
                >
                  {isRunning
                    ? <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    : <Play className="w-3.5 h-3.5 fill-current" />
                  }
                  {isRunning ? 'Running...' : 'Run Code'}
                </button>
              </div>
            </div>

            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
              rows={16}
              placeholder="# Write Python 3 code here..."
              className="w-full p-3.5 font-mono text-xs outline-none resize-none rounded-2xl border shadow-inner"
              style={{
                background: 'var(--ui-control, rgba(0,0,0,0.4))',
                borderColor: 'var(--ui-border, rgba(255,255,255,0.15))',
                color: 'var(--ui-text, #38bdf8)'
              }}
            />
          </div>

          {/* RIGHT: TERMINAL CONSOLE */}
          <div className="md:col-span-6 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="chart-section-title">PYTHON CONSOLE</span>
              <span className="text-[10px] font-mono opacity-60" style={{ color: 'var(--ui-muted)' }}>
                PYTHON 3 (Pyodide)
              </span>
            </div>

            <div
              className="flex-1 min-h-[300px] p-3.5 rounded-2xl border flex flex-col justify-between font-mono text-xs overflow-hidden shadow-inner"
              style={{
                background: 'rgba(0, 0, 0, 0.65)',
                borderColor: 'var(--ui-border, rgba(255, 255, 255, 0.15))',
                color: '#a7f3d0'
              }}
            >
              {/* Scrollable Console Output */}
              <div ref={consoleContainerRef} className="flex-1 overflow-y-auto min-h-0 pr-1 select-text">
                <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed">
                  {output || '# Terminal ready. Click "Run Code" to execute script.'}
                </pre>
              </div>

              {/* Python REPL Input Line */}
              <div
                className="flex items-center gap-2 pt-2 border-t mt-2"
                style={{ borderColor: 'rgba(255,255,255,0.12)' }}
              >
                <span className="text-cyan-400 font-bold text-xs select-none">&gt;&gt;&gt;</span>
                <input
                  type="text"
                  value={consoleInput}
                  onChange={(e) => setConsoleInput(e.target.value)}
                  onKeyDown={handleConsoleInputSubmit}
                  placeholder="type python expression & press Enter..."
                  className="flex-1 bg-transparent border-0 outline-none text-emerald-300 font-mono text-xs"
                />
                <Send className="w-3.5 h-3.5 opacity-50 text-emerald-400" />
              </div>
            </div>
          </div>

        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-3 border-t pt-3" style={{ borderColor: 'var(--ui-border, rgba(255,255,255,0.15))' }}>
          <button type="button" onClick={onClose} className="chart-action-btn secondary">
            Cancel
          </button>
          <button type="button" onClick={handleSave} className="chart-action-btn primary">
            <Check className="w-4 h-4" /> Apply to Canvas
          </button>
        </div>

      </div>
    </div>
  );
}
