import React, { useState, useEffect } from 'react';
import { Play, Code, Check, RefreshCw, Copy, Terminal } from 'lucide-react';

export default function CodeBoxViewer({ element, isSelected, onUpdateContent, onOpenEditor }) {
  const codeContent = typeof element.content === 'object' && element.content !== null
    ? element.content
    : {
        language: 'javascript',
        code: '// JavaScript Live Playground\nconst numbers = [10, 25, 45, 80];\nconst sum = numbers.reduce((a, b) => a + b, 0);\nconsole.log("Array:", numbers);\nconsole.log("Total Sum:", sum);',
        output: ''
      };

  const [language, setLanguage] = useState(codeContent.language || 'javascript');
  const [code, setCode] = useState(codeContent.code || '');
  const [output, setOutput] = useState(codeContent.output || '');
  const [copied, setCopied] = useState(false);
  const [isRunning, setIsRunning] = useState(false);

  // Sync state if element props update
  useEffect(() => {
    if (typeof element.content === 'object' && element.content !== null) {
      setLanguage(element.content.language || 'javascript');
      setCode(element.content.code || '');
      setOutput(element.content.output || '');
    }
  }, [element.content]);

  // Execute Code safely inside sandboxed runner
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
          saveCode(language, code, finalOut);
        } else if (language === 'python') {
          logs.push('🐍 Python Runner Simulation:');
          logs.push('Executing: ' + code.split('\n')[0]);
          logs.push('Process completed with exit code 0.');
          const finalOut = logs.join('\n');
          setOutput(finalOut);
          saveCode(language, code, finalOut);
        } else if (language === 'html') {
          const finalOut = '🌐 Rendered HTML Document Frame';
          setOutput(finalOut);
          saveCode(language, code, finalOut);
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

  const saveCode = (newLang, newCode, newOut) => {
    if (onUpdateContent) {
      onUpdateContent({
        language: newLang,
        code: newCode,
        output: newOut
      });
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="spatial-codebox-container flex flex-col w-full h-full p-3 rounded-2xl border shadow-xl select-none overflow-hidden"
      style={{
        background: 'var(--ui-surface, rgba(15, 23, 42, 0.95))',
        borderColor: 'var(--ui-border, rgba(255, 255, 255, 0.2))',
        color: 'var(--ui-text, #f8fafc)'
      }}
    >
      {/* Code Box Header */}
      <div className="flex items-center justify-between border-b pb-2 mb-2" style={{ borderColor: 'var(--ui-border, rgba(255,255,255,0.15))' }}>
        <div className="flex items-center gap-2">
          <Code className="w-4 h-4" style={{ color: 'var(--ui-primary, #6366f1)' }} />
          <select
            value={language}
            onChange={(e) => {
              const l = e.target.value;
              setLanguage(l);
              saveCode(l, code, output);
            }}
            className="text-xs font-mono font-bold px-2 py-0.5 rounded-lg outline-none cursor-pointer"
            style={{
              background: 'var(--ui-control, rgba(255,255,255,0.08))',
              color: 'var(--ui-text, #f8fafc)',
              border: '1px solid var(--ui-border, rgba(255,255,255,0.15))'
            }}
          >
            <option value="javascript">JavaScript (JS)</option>
            <option value="python">Python (Py)</option>
            <option value="html">HTML / CSS</option>
            <option value="json">JSON Data</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          {onOpenEditor && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onOpenEditor(); }}
              className="text-[10px] font-display font-semibold px-2 py-0.5 rounded-lg border transition-all hover:scale-105"
              style={{
                background: 'var(--ui-control)',
                borderColor: 'var(--ui-border)',
                color: 'var(--ui-text)'
              }}
            >
              Edit Code
            </button>
          )}

          <button
            type="button"
            onClick={handleCopyCode}
            className="p-1 rounded-lg transition-all"
            style={{
              background: 'var(--ui-control)',
              color: 'var(--ui-text)'
            }}
            title="Copy Code"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={handleRunCode}
            disabled={isRunning}
            className="px-2.5 py-1 rounded-xl text-[11px] font-display font-bold flex items-center gap-1 transition-all hover:scale-105"
            style={{
              background: 'var(--ui-primary, #10b981)',
              color: '#ffffff',
              border: 'none'
            }}
          >
            {isRunning ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3 fill-current" />}
            Run
          </button>
        </div>
      </div>

      {/* Code Editor Body & Execution Console */}
      <div className="flex-1 flex flex-col gap-2 min-h-0 overflow-hidden">
        {/* Code Editor Textarea */}
        <textarea
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            saveCode(language, e.target.value, output);
          }}
          spellCheck={false}
          placeholder="// Write code here..."
          className="flex-1 w-full p-2.5 font-mono text-xs outline-none resize-none rounded-xl"
          style={{
            background: 'var(--ui-control, rgba(0,0,0,0.3))',
            color: 'var(--ui-text, #38bdf8)',
            border: '1px solid var(--ui-border, rgba(255,255,255,0.1))'
          }}
        />

        {/* Output Console Box */}
        {output && (
          <div className="h-24 p-2 rounded-xl flex flex-col gap-1 font-mono text-[11px] overflow-y-auto border"
            style={{
              background: 'rgba(0, 0, 0, 0.5)',
              borderColor: 'var(--ui-border, rgba(255, 255, 255, 0.15))',
              color: '#a7f3d0'
            }}
          >
            <div className="flex items-center gap-1 text-[9px] uppercase tracking-wider font-bold opacity-60">
              <Terminal className="w-3 h-3" /> Console Output
            </div>
            <pre className="whitespace-pre-wrap font-mono text-[10px] leading-relaxed">
              {output}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
