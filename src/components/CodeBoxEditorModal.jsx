import React, { useState, useEffect, useRef } from 'react';
import { X, Play, Code2, Check, Copy, RefreshCw, Send } from 'lucide-react';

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
      <div 
        className="chart-builder-card glass-panel max-w-5xl w-full flex flex-col gap-5 rounded-3xl p-6 md:p-8 shadow-2xl overflow-hidden max-h-[92vh]"
        style={{
          background: 'var(--theme-panel-bg, rgba(30, 18, 51, 0.96))',
          borderColor: 'var(--ui-border, rgba(255, 255, 255, 0.2))',
          color: 'var(--ui-text, #f8fafc)'
        }}
      >

        {/* Modal Header */}
        <div className="flex items-center justify-between border-b pb-4 gap-4" style={{ borderColor: 'var(--ui-border, rgba(255,255,255,0.15))' }}>
          <div className="flex items-center gap-3">
            <div 
              className="w-10 h-10 rounded-2xl flex items-center justify-center border flex-shrink-0"
              style={{ 
                background: 'rgba(168, 85, 247, 0.12)', 
                borderColor: 'rgba(168, 85, 247, 0.25)' 
              }}
            >
              <Code2 className="w-5 h-5" style={{ color: 'var(--accent-color, #a855f7)' }} />
            </div>
            <div>
              <h3 className="font-display font-bold text-xl tracking-wide" style={{ color: 'var(--ui-text, #f8fafc)' }}>
                Python 3 Playground
              </h3>
              <p className="text-xs mt-0.5" style={{ color: 'var(--ui-muted, #94a3b8)' }}>
                {pyStatus === 'loading'
                  ? '⏳ Loading Python 3 (Pyodide)...'
                  : pyStatus === 'error'
                    ? '❌ Python runtime unavailable — check network'
                    : 'Write Python, click Run Code to execute script, use REPL below.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="liquid-pill btn-neutral-glass p-2 rounded-xl text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-all flex-shrink-0"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 2-Column Body */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 flex-1 min-h-0 overflow-hidden">

          {/* LEFT: CODE EDITOR */}
          <div className="md:col-span-6 flex flex-col gap-3 min-h-0">
            <div className="flex items-center justify-between">
              <span className="font-display font-bold text-[10px] tracking-widest uppercase" style={{ color: 'var(--ui-label, #94a3b8)' }}>
                PYTHON CODE EDITOR
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="liquid-pill px-3 py-1.5 text-xs font-display font-semibold flex items-center gap-1.5 border transition-all hover:scale-105"
                  style={{
                    background: 'var(--ui-control, rgba(255,255,255,0.08))',
                    borderColor: 'var(--ui-border, rgba(255,255,255,0.2))',
                    color: 'var(--ui-text, #f8fafc)'
                  }}
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={handleRunCode}
                  disabled={isRunning}
                  className="liquid-pill px-4 py-1.5 text-xs font-display font-bold flex items-center gap-1.5 text-white transition-all hover:scale-105 shadow-lg"
                  style={{
                    background: 'var(--accent-color, #a855f7)',
                    border: 'none'
                  }}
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
              placeholder="# Write Python 3 code here..."
              className="w-full flex-1 p-4 font-mono text-xs outline-none resize-none rounded-2xl border shadow-inner transition-all focus:border-violet-500 min-h-[300px]"
              style={{
                background: 'var(--ui-control, rgba(0,0,0,0.35))',
                borderColor: 'var(--ui-border, rgba(255,255,255,0.15))',
                color: 'var(--ui-text, #f8fafc)'
              }}
            />
          </div>

          {/* RIGHT: TERMINAL CONSOLE */}
          <div className="md:col-span-6 flex flex-col gap-3 min-h-0">
            <div className="flex items-center justify-between">
              <span className="font-display font-bold text-[10px] tracking-widest uppercase" style={{ color: 'var(--ui-label, #94a3b8)' }}>
                PYTHON CONSOLE
              </span>
              <span 
                className="text-[10px] font-mono px-2.5 py-0.5 rounded-lg border font-semibold"
                style={{ 
                  background: 'rgba(168, 85, 247, 0.12)', 
                  borderColor: 'rgba(168, 85, 247, 0.25)', 
                  color: 'var(--accent-color, #a855f7)' 
                }}
              >
                PYTHON 3 (Pyodide)
              </span>
            </div>

            <div
              className="flex-1 min-h-[300px] p-4 rounded-2xl border flex flex-col justify-between font-mono text-xs overflow-hidden shadow-inner"
              style={{
                background: 'var(--ui-control, rgba(0, 0, 0, 0.45))',
                borderColor: 'var(--ui-border, rgba(255, 255, 255, 0.15))',
                color: 'var(--ui-text, #f8fafc)'
              }}
            >
              {/* Scrollable Console Output */}
              <div ref={consoleContainerRef} className="flex-1 overflow-y-auto min-h-0 pr-1 select-text">
                <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-emerald-300">
                  {output || '# Terminal ready. Click "Run Code" to execute script.'}
                </pre>
              </div>

              {/* Python REPL Input Line */}
              <div
                className="flex items-center gap-2 pt-2.5 border-t mt-2"
                style={{ borderColor: 'var(--ui-border, rgba(255,255,255,0.12))' }}
              >
                <span className="font-bold text-xs select-none" style={{ color: 'var(--accent-color, #a855f7)' }}>&gt;&gt;&gt;</span>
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
        <div className="flex items-center justify-end gap-3 border-t pt-4" style={{ borderColor: 'var(--ui-border, rgba(255,255,255,0.15))' }}>
          <button 
            type="button" 
            onClick={onClose} 
            className="liquid-pill btn-neutral-glass px-5 py-2.5 text-xs font-display font-semibold text-slate-300 hover:text-slate-100 transition-all"
          >
            Cancel
          </button>
          <button 
            type="button" 
            onClick={handleSave} 
            className="liquid-pill px-6 py-2.5 text-xs font-display font-bold text-white flex items-center gap-2 hover:scale-105 transition-all shadow-xl"
            style={{
              background: 'var(--accent-color, #a855f7)',
              border: 'none'
            }}
          >
            <Check className="w-4 h-4" /> Apply to Canvas
          </button>
        </div>

      </div>
    </div>
  );
}
