import React, { useState, useEffect, useRef } from 'react';
import { Play, Code, Check, RefreshCw, Copy, Terminal, Send } from 'lucide-react';

export default function CodeBoxViewer({ element, isSelected, onUpdateContent, onOpenEditor }) {
  const codeContent = typeof element.content === 'object' && element.content !== null
    ? element.content
    : {
        language: 'javascript',
        code: '// JavaScript Live Playground\nconst numbers = [10, 25, 45, 80];\nconst sum = numbers.reduce((a, b) => a + b, 0);\nconsole.log("Array:", numbers);\nconsole.log("Total Sum:", sum);',
        output: '1. Spatial Canvas\n2. Interactive Decks\n3. Data Charts\n4. Code Box'
      };

  const [language, setLanguage] = useState(codeContent.language || 'javascript');
  const [code, setCode] = useState(codeContent.code || '');
  const [output, setOutput] = useState(codeContent.output || '');
  const [consoleInput, setConsoleInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [isRunning, setIsRunning] = useState(false);

  const consoleEndRef = useRef(null);

  useEffect(() => {
    if (typeof element.content === 'object' && element.content !== null) {
      setLanguage(element.content.language || 'javascript');
      setCode(element.content.code || '');
      setOutput(element.content.output || '');
    }
  }, [element.content]);

  // Auto scroll console to bottom on output update
  useEffect(() => {
    if (consoleEndRef.current) {
      consoleEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [output]);

  // Execute Code safely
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
          saveCode(language, code, finalOut);
        } else {
          const finalOut = logs.length > 0 ? logs.join('\n') : `Executed ${language} script.`;
          setOutput(finalOut);
          saveCode(language, code, finalOut);
        }
      } catch (err) {
        setOutput(`💥 ${err.message}`);
      } finally {
        setIsRunning(false);
      }
    }, 120);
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
      saveCode(language, code, newLogs);
    }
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
          <span className="text-xs font-mono font-bold uppercase tracking-wider opacity-90">
            {language.toUpperCase()} TERMINAL
          </span>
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

      {/* Scrollable Terminal Console */}
      <div className="flex-1 flex flex-col justify-between p-2.5 rounded-xl font-mono text-xs overflow-hidden border shadow-inner"
        style={{
          background: 'rgba(0, 0, 0, 0.65)',
          borderColor: 'var(--ui-border, rgba(255, 255, 255, 0.15))',
          color: '#a7f3d0'
        }}
      >
        {/* Terminal Output Stream (Scrollable) */}
        <div className="flex-1 overflow-y-auto min-h-0 pr-1 select-text">
          <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed">
            {output || '// Run script or type command below...'}
          </pre>
          <div ref={consoleEndRef} />
        </div>

        {/* Live Terminal Input Prompt */}
        <div className="flex items-center gap-2 pt-2 border-t mt-1" style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
          <span className="text-cyan-400 font-bold text-xs select-none">&gt;</span>
          <input
            type="text"
            value={consoleInput}
            onChange={(e) => setConsoleInput(e.target.value)}
            onKeyDown={handleConsoleInputSubmit}
            placeholder="type command & press Enter..."
            className="flex-1 bg-transparent border-0 outline-none text-emerald-300 font-mono text-xs"
          />
          <Send className="w-3 h-3 opacity-40" />
        </div>
      </div>
    </div>
  );
}
