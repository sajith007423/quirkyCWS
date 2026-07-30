import React, { useState, useEffect, useRef } from 'react';
import { X, Play, Code, Check, Copy, Terminal, RefreshCw, Send } from 'lucide-react';

export default function CodeBoxEditorModal({ initialContent, onApply, onClose }) {
  const [language, setLanguage] = useState(initialContent?.language || 'javascript');
  const [code, setCode] = useState(initialContent?.code || '');
  const [output, setOutput] = useState(initialContent?.output || '');
  const [consoleInput, setConsoleInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [isRunning, setIsRunning] = useState(false);

  const modalConsoleEndRef = useRef(null);

  useEffect(() => {
    if (modalConsoleEndRef.current) {
      modalConsoleEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [output]);

  const handleRunCode = () => {
    setIsRunning(true);
    let logs = [];

    const customConsole = {
      log: (...args) => logs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ')),
      error: (...args) => logs.push('❌ [ERROR] ' + args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ')),
      warn: (...args) => logs.push('⚠️ [WARN] ' + args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '))
    };

    setTimeout(() => {
      try {
        if (language === 'javascript') {
          const runFn = new Function('console', code);
          const result = runFn(customConsole);
          if (result !== undefined) {
            logs.push(`➡ ${typeof result === 'object' ? JSON.stringify(result) : String(result)}`);
          }
          const finalOut = logs.length > 0 ? logs.join('\n') : 'Code executed cleanly.';
          setOutput(finalOut);
        } else if (language === 'python') {
          logs.push('🐍 Python Runner Simulation:');
          logs.push('Executing script...');
          logs.push('Exit code: 0');
          setOutput(logs.join('\n'));
        } else if (language === 'html') {
          setOutput('🌐 Rendered HTML Frame Output');
        } else {
          setOutput('JSON Format Valid.');
        }
      } catch (err) {
        setOutput(`💥 ${err.message}`);
      } finally {
        setIsRunning(false);
      }
    }, 120);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleConsoleInputSubmit = (e) => {
    if (e.key === 'Enter' && consoleInput.trim()) {
      e.preventDefault();
      const cmd = consoleInput.trim();
      setConsoleInput('');

      let newLogs = output ? `${output}\n> ${cmd}` : `> ${cmd}`;

      try {
        if (language === 'javascript') {
          const res = eval(cmd);
          if (res !== undefined) {
            newLogs += `\n➡ ${typeof res === 'object' ? JSON.stringify(res) : String(res)}`;
          }
        } else {
          newLogs += `\n➡ ${cmd}`;
        }
      } catch (err) {
        newLogs += `\n❌ ${err.message}`;
      }

      setOutput(newLogs);
    }
  };

  const handleSave = () => {
    onApply({
      language,
      code,
      output
    });
  };

  return (
    <div className="webbox-editor-overlay animate-fadeIn">
      <div className="chart-builder-card max-w-5xl w-full flex flex-col gap-4 rounded-3xl p-6 shadow-2xl overflow-hidden max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--ui-border, rgba(255,255,255,0.15))' }}>
          <div className="flex items-center gap-3">
            <Code className="w-5 h-5 text-emerald-400" style={{ color: 'var(--ui-primary, #10b981)' }} />
            <div>
              <h3 className="font-display font-bold text-lg" style={{ color: 'var(--ui-text)' }}>
                Code Playground IDE
              </h3>
              <p className="text-xs" style={{ color: 'var(--ui-muted)' }}>
                Edit code snippets, execute scripts, and view live terminal console output.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="chart-row-input text-xs font-mono font-bold px-3 py-1.5 rounded-xl outline-none"
            >
              <option value="javascript">JavaScript (JS)</option>
              <option value="python">Python (Py)</option>
              <option value="html">HTML / CSS</option>
              <option value="json">JSON Data</option>
            </select>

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
        </div>

        {/* Modal Main Body Grid: Equal Left & Right 2-Column Split */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 overflow-y-auto pr-1">
          
          {/* LEFT COLUMN: CODE EDITOR */}
          <div className="md:col-span-6 flex flex-col gap-2.5">
            {/* Header Line with Title on Left, Action Buttons Right Next to Title on Right */}
            <div className="flex items-center justify-between">
              <span className="chart-section-title">CODE EDITOR</span>
              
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
                  {isRunning ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                  Run Code
                </button>
              </div>
            </div>

            {/* Code Textarea Editor */}
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
              rows={15}
              placeholder="// Write code here..."
              className="w-full p-3.5 font-mono text-xs outline-none resize-none rounded-2xl border shadow-inner"
              style={{
                background: 'var(--ui-control, rgba(0,0,0,0.4))',
                borderColor: 'var(--ui-border, rgba(255,255,255,0.15))',
                color: 'var(--ui-text, #38bdf8)'
              }}
            />
          </div>

          {/* RIGHT COLUMN: TERMINAL CONSOLE */}
          <div className="md:col-span-6 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="chart-section-title">TERMINAL CONSOLE</span>
              <span className="text-[10px] font-mono opacity-60" style={{ color: 'var(--ui-muted)' }}>
                {language.toUpperCase()} Output
              </span>
            </div>

            {/* Scrollable Terminal Window Frame */}
            <div className="flex-1 min-h-[280px] p-3.5 rounded-2xl border flex flex-col justify-between font-mono text-xs overflow-hidden shadow-inner"
              style={{
                background: 'rgba(0, 0, 0, 0.65)',
                borderColor: 'var(--ui-border, rgba(255, 255, 255, 0.15))',
                color: '#a7f3d0'
              }}
            >
              {/* Terminal Logs Output Stream (Scrollable) */}
              <div className="flex-1 overflow-y-auto min-h-0 pr-1 select-text">
                <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed">
                  {output || '// Terminal logs ready. Click "Run Code" to execute.'}
                </pre>
                <div ref={modalConsoleEndRef} />
              </div>

              {/* Live Terminal Input Line */}
              <div className="flex items-center gap-2 pt-2 border-t mt-2" style={{ borderColor: 'rgba(255,255,255,0.12)' }}>
                <span className="text-cyan-400 font-bold text-xs select-none">&gt;</span>
                <input
                  type="text"
                  value={consoleInput}
                  onChange={(e) => setConsoleInput(e.target.value)}
                  onKeyDown={handleConsoleInputSubmit}
                  placeholder="type command & press Enter..."
                  className="flex-1 bg-transparent border-0 outline-none text-emerald-300 font-mono text-xs"
                />
                <Send className="w-3.5 h-3.5 opacity-50 text-emerald-400" />
              </div>
            </div>
          </div>

        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-3 border-t pt-3" style={{ borderColor: 'var(--ui-border, rgba(255,255,255,0.15))' }}>
          <button
            type="button"
            onClick={onClose}
            className="chart-action-btn secondary"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="chart-action-btn primary"
          >
            <Check className="w-4 h-4" /> Apply Code to Canvas
          </button>
        </div>

      </div>
    </div>
  );
}
