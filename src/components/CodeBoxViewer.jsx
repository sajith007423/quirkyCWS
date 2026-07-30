import React, { useState, useEffect, useRef } from 'react';
import { Play, Code2, Check, RefreshCw, Copy, Send } from 'lucide-react';

// Pyodide is loaded once globally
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
      } catch (err) {
        reject(err);
      }
    };
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

export default function CodeBoxViewer({ element, isSelected, onUpdateContent, onOpenEditor, onDragStart }) {
  const codeContent = typeof element.content === 'object' && element.content !== null
    ? element.content
    : {
        code: '# Python Live Playground\nnumbers = [10, 25, 45, 80]\ntotal = sum(numbers)\nprint("Numbers:", numbers)\nprint("Total:", total)',
        output: ''
      };

  const [code, setCode] = useState(codeContent.code || '');
  const [output, setOutput] = useState(codeContent.output || '');
  const [consoleInput, setConsoleInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [pyStatus, setPyStatus] = useState('idle'); // idle | loading | ready | error

  const consoleContainerRef = useRef(null);

  useEffect(() => {
    if (typeof element.content === 'object' && element.content !== null) {
      setCode(element.content.code || '');
      setOutput(element.content.output || '');
    }
  }, [element.content]);

  // Auto scroll inner terminal without window layout shift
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
import sys
import io
_stdout_capture = io.StringIO()
_stderr_capture = io.StringIO()
sys.stdout = _stdout_capture
sys.stderr = _stderr_capture
`);

      try {
        py.runPython(code);
      } catch (err) {
        // Syntax or runtime error
      }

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
    saveContent(code, finalOut);
  };

  const saveContent = (newCode, newOut) => {
    if (onUpdateContent) {
      onUpdateContent({ code: newCode, output: newOut });
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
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
      saveContent(code, newLogs);
    }
  };

  const statusLabel = pyStatus === 'loading'
    ? '⏳ Loading...'
    : pyStatus === 'error'
      ? '❌ Error'
      : '';

  return (
    <div
      className="spatial-codebox-container glass-panel"
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '18px',
        background: 'var(--ui-surface, rgba(30, 18, 51, 0.95))',
        borderColor: 'var(--ui-border, rgba(255, 255, 255, 0.2))',
        color: 'var(--ui-text, #f8fafc)',
        overflow: 'hidden',
        padding: '12px',
        boxSizing: 'border-box'
      }}
    >
      {/* Drag Handle Header */}
      <div
        className="codebox-drag-handle flex items-center justify-between border-b pb-2.5 mb-2.5 gap-2"
        onMouseDown={(e) => { if (onDragStart) onDragStart(e); }}
        style={{
          borderColor: 'var(--ui-border, rgba(255, 255, 255, 0.15))',
          cursor: 'move',
          userSelect: 'none',
          flexShrink: 0
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Code2 className="w-4 h-4 flex-shrink-0" style={{ color: 'var(--accent-color, #a855f7)' }} />
          <span className="font-display font-bold text-xs uppercase tracking-wider text-slate-200 truncate">
            PYTHON 3 TERMINAL
          </span>
          {statusLabel && (
            <span className="text-[10px] font-mono opacity-60 flex-shrink-0">{statusLabel}</span>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0" onMouseDown={(e) => e.stopPropagation()}>
          {onOpenEditor && (
            <button
              type="button"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); onOpenEditor(); }}
              className="liquid-pill px-2.5 py-1 text-[10px] font-display font-semibold border transition-all hover:scale-105"
              style={{
                background: 'var(--ui-control, rgba(255,255,255,0.08))',
                borderColor: 'var(--ui-border, rgba(255,255,255,0.2))',
                color: 'var(--ui-text, #f8fafc)'
              }}
            >
              Edit Code
            </button>
          )}
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); handleCopyCode(); }}
            className="liquid-pill p-1.5 text-[10px] border transition-all hover:scale-105"
            style={{
              background: 'var(--ui-control, rgba(255,255,255,0.08))',
              borderColor: 'var(--ui-border, rgba(255,255,255,0.2))',
              color: 'var(--ui-text, #f8fafc)'
            }}
            title="Copy Code"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); handleRunCode(); }}
            disabled={isRunning}
            className="liquid-pill px-3 py-1 text-[11px] font-display font-bold flex items-center gap-1.5 transition-all hover:scale-105 shadow-md"
            style={{
              background: 'var(--accent-color, #a855f7)',
              color: '#ffffff',
              border: 'none'
            }}
          >
            {isRunning ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3 fill-current" />}
            Run
          </button>
        </div>
      </div>

      {/* Terminal Console Window */}
      <div
        className="flex-1 flex flex-col justify-between p-3 rounded-xl font-mono text-xs overflow-hidden border shadow-inner"
        style={{
          background: 'var(--ui-control, rgba(0, 0, 0, 0.45))',
          borderColor: 'var(--ui-border, rgba(255, 255, 255, 0.15))',
          color: 'var(--ui-text, #f8fafc)'
        }}
      >
        <div
          ref={consoleContainerRef}
          onMouseDown={(e) => e.stopPropagation()}
          className="flex-1 overflow-y-auto min-h-0 pr-1 select-text"
        >
          <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-emerald-300">
            {output || '# Click Run to execute Python or type below...'}
          </pre>
        </div>

        {/* Live Python REPL Input */}
        <div
          onMouseDown={(e) => e.stopPropagation()}
          className="flex items-center gap-2 pt-2 border-t mt-1.5"
          style={{ borderColor: 'var(--ui-border, rgba(255,255,255,0.12))' }}
        >
          <span className="font-bold text-xs select-none" style={{ color: 'var(--accent-color, #a855f7)' }}>&gt;&gt;&gt;</span>
          <input
            type="text"
            value={consoleInput}
            onChange={(e) => setConsoleInput(e.target.value)}
            onKeyDown={handleConsoleInputSubmit}
            onMouseDown={(e) => e.stopPropagation()}
            placeholder="type python expression & press Enter..."
            className="flex-1 bg-transparent border-0 outline-none text-emerald-300 font-mono text-xs"
          />
          <Send className="w-3 h-3 opacity-40 text-emerald-400" />
        </div>
      </div>
    </div>
  );
}
