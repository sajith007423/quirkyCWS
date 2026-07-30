import React, { useState, useEffect } from 'react';
import { Sparkles, Compass } from 'lucide-react';

export default function Companion({ activeCharacter, entries, onPoke }) {
  const [bubbleText, setBubbleText] = useState('');
  const [isAnimating, setIsAnimating] = useState(false);

  const charEntries = entries.filter(e => e.characterId === activeCharacter.id);
  const totalEntries = charEntries.length;

  // Reaction to events
  useEffect(() => {
    setBubbleText(activeCharacter.dialogues.welcome);
  }, [activeCharacter.id]);

  useEffect(() => {
    if (totalEntries === 0) return;
    
    const sorted = [...charEntries].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    if (sorted.length > 0) {
      const latest = sorted[0];
      let msg = '';
      switch (latest.type) {
        case 'journal': msg = activeCharacter.dialogues.journal; break;
        case 'idea': msg = activeCharacter.dialogues.idea; break;
        case 'gratitude': msg = activeCharacter.dialogues.gratitude; break;
        case 'affirmation': msg = activeCharacter.dialogues.affirmation; break;
        default: msg = "GemSKW spatial workspace is ready. Let us organize your ideas.";
      }
      
      triggerDialogue(msg);
    }
  }, [totalEntries, charEntries.length]);

  const triggerDialogue = (text) => {
    setBubbleText(text);
    setIsAnimating(true);
    setTimeout(() => setIsAnimating(false), 800);
  };

  const handleCompanionClick = () => {
    setIsAnimating(true);
    const prompts = [
      `"GemSKW spatial canvas is active. What shall we construct next?"`,
      `"Every note and PDF box on your canvas builds a structured knowledge graph."`,
      `"Ready to draft documents, brainstorm, or present in Canvas Show mode!"`,
      `"Organizing ideas spatially unlocks deeper clarity."`
    ];
    const randomPrompt = prompts[Math.floor(Math.random() * prompts.length)];
    triggerDialogue(randomPrompt);
    if (onPoke) onPoke();
  };

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Title */}
      <div className="flex items-center justify-between">
        <h3 className="font-display font-semibold text-lg text-glow flex items-center gap-2" style={{ color: activeCharacter.color }}>
          <Sparkles className="w-5 h-5" />
          AI Workspace Persona
        </h3>
      </div>

      {/* Interactive Display */}
      <div className="relative flex flex-col items-center justify-center py-6 px-4 glass-panel bg-slate-900/30 overflow-visible rounded-2xl">
        {/* Glow backdrop */}
        <div 
          className="absolute w-32 h-32 rounded-full blur-3xl opacity-20 transition-all duration-700"
          style={{ 
            backgroundColor: activeCharacter.color,
            boxShadow: `0 0 40px 10px ${activeCharacter.color}` 
          }}
        />

        {/* Dialog bubble */}
        <div className={`relative mb-6 p-4 rounded-2xl bg-slate-950/70 border border-slate-800 text-sm max-w-[280px] leading-relaxed transition-all duration-300 ${
          isAnimating ? 'scale-105 border-indigo-500' : ''
        }`}>
          <div className="absolute bottom-[-8px] left-[50%] -translate-x-[50%] w-4 h-4 rotate-45 bg-slate-950 border-r border-b border-slate-800" />
          <p className="text-center font-medium text-slate-200">
            {bubbleText}
          </p>
        </div>

        {/* Avatar figure */}
        <div 
          onClick={handleCompanionClick}
          className={`text-7xl cursor-pointer select-none relative z-10 transition-all duration-500 hover:scale-110 ${
            isAnimating ? 'animate-bounce' : 'animate-float'
          }`}
          style={{ textShadow: `0 0 20px ${activeCharacter.color}66` }}
        >
          {activeCharacter.avatar}
        </div>

        {/* Persona Title */}
        <div className="text-center mt-4 z-10">
          <h4 className="font-display font-semibold text-xl tracking-wide">{activeCharacter.name}</h4>
          <p className="text-xs text-slate-400 mt-1 px-4 italic leading-relaxed">{activeCharacter.description}</p>
        </div>
      </div>

      {/* Workspace Stats Summary */}
      <div className="glass-panel p-5 flex flex-col gap-3 rounded-2xl bg-slate-950/40">
        <div className="flex items-center justify-between font-display">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-indigo-400" />
            <span className="font-bold text-slate-200 text-sm">Spatial Workspace</span>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            {totalEntries} Documents
          </span>
        </div>
      </div>
    </div>
  );
}
