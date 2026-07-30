import React, { useState } from 'react';
import { X, Play, Code, Check, Copy, Terminal, RefreshCw } from 'lucide-react';

export default function CodeBoxEditorModal({ initialContent, onApply, onClose }) {
  const [language, setLanguage] = useState(initialContent?.language || 'javascript');
  const [code, setCode] = useState(initialContent?.code || '');
  const [output, setOutput] = useState(initialContent?.output || '');
  const [copied, setCopied] = useState(false);
  const [isRunning, setIsRunning] = useState(false);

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
            logs.push(`➡ Output: ${typeof result === 'object' ? JSON.stringify(result) : String(result)}`);
          }
          const finalOut = logs.length > 0 ? logs.join('\n') : 'Code executed successfully (no console output).';
          setOutput(finalOut);
        } else if (language === 'python') {
          logs.push('🐍 Python Runner Simulation:');
          logs.push('Executing: ' + code.split('\n')[0]);
          logs.push('Process completed with exit code 0.');
          setOutput(logs.join('\n'));
        } else if (language === 'html') {
          setOutput('🌐 Rendered HTML Document Frame');
        } else {
          setOutput('Code format logged.');
        }
      } catch (err) {
        setOutput(`💥 Syntax/Runtime Error: ${err.message}`);
      } finally {
        setIsRunning(false);
      }
    }, 150);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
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
      <div className="chart-builder-card max-w-4xl w-full flex flex-col gap-4 rounded-3xl p-6 shadow-2xl overflow-hidden max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--ui-border, rgba(255,255,255,0.15))' }}>
          <div className="flex items-center gap-3">
            <Code className="w-5 h-5 text-emerald-400" style={{ color: 'var(--ui-primary, #10b981)' }} />
            <div>
              <h3 className="font-display font-bold text-lg" style={{ color: 'var(--ui-text)' }}>
                Code Playground IDE
              </h3>
              <p className="text-xs" style={{ color: 'var(--ui-muted)' }}>
                Edit code snippets, execute scripts, and view terminal console output.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="text-xs font-mono font-bold px-3 py-1.5 rounded-xl outline-none border"
              style={{
                background: 'var(--ui-control)',
                borderColor: 'var(--ui-border)',
                color: 'var(--ui-text)'
              }}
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

        {/* Modal Main Body Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 overflow-y-auto pr-1">
          
          {/* Left Column: Code Editor */}
          <div className="md:col-span-7 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="chart-section-title">CODE EDITOR</span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="text-[11px] font-mono flex items-center gap-1 opacity-80 hover:opacity-100"
                style={{ color: 'var(--ui-text)' }}
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied!' : 'Copy Code'}
              </button>
            </div>

            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
              rows={14}
              placeholder="// Write code here..."
              className="w-full p-3 font-mono text-xs outline-none resize-none rounded-2xl border"
              style={{
                background: 'var(--ui-control, rgba(0,0,0,0.4))',
                borderColor: 'var(--ui-border, rgba(255,255,255,0.15))',
                color: 'var(--ui-text, #38bdf8)'
              }}
            />
          </div>

          {/* Right Column: Console & Execution Output */}
          <div className="md:col-span-5 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="chart-section-title">TERMINAL CONSOLE</span>
              <button
                type="button"
                onClick={handleRunCode}
                disabled={isRunning}
                className="px-3 py-1 rounded-xl text-xs font-display font-bold flex items-center gap-1.5 transition-all shadow-md hover:scale-105"
                style={{
                  background: 'var(--ui-primary, #10b981)',
                  color: '#ffffff',
                  border: 'none'
                }}
              >
                {isRunning ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                Run Code
              </button>
            </div>

            <div className="flex-1 min-h-[240px] p-3 rounded-2xl border flex flex-col gap-2 font-mono text-xs overflow-y-auto shadow-inner"
              style={{
                background: 'rgba(0, 0, 0, 0.65)',
                borderColor: 'var(--ui-border, rgba(255,255,255,0.15))',
                color: '#a7f3d0'
              }}
            >
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider font-bold opacity-60">
                <Terminal className="w-3.5 h-3.5 text-cyan-400" /> Console Logs
              </div>
              <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed">
                {output || 'Click "Run Code" above to execute script and view console logs.'}
              </pre>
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
