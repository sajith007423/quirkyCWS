import React, { useState, useEffect } from 'react';
import { Sparkles, Award } from 'lucide-react';

export default function Companion({ activeCharacter, entries, onPoke }) {
  const [bubbleText, setBubbleText] = useState('');
  const [isAnimating, setIsAnimating] = useState(false);

  const charEntries = entries.filter(e => e.characterId === activeCharacter.id);

  // Level and XP Calculations
  // Total entries determines overall XP (10 XP per entry)
  const totalEntries = charEntries.length;
  const xpPerEntry = 10;
  const totalXP = totalEntries * xpPerEntry;
  
  // Exponential levels: Level 1 needs 20XP, Level 2 needs 40XP, Level 3 needs 80XP...
  const getLevelInfo = (xp) => {
    let level = 1;
    let xpRequiredForNext = 30;
    let accumulatedXP = 0;
    
    while (xp >= accumulatedXP + xpRequiredForNext) {
      accumulatedXP += xpRequiredForNext;
      level += 1;
      xpRequiredForNext = 30 + (level - 1) * 20; // 30, 50, 70, 90...
    }
    
    const xpInCurrentLevel = xp - accumulatedXP;
    const progressPercent = Math.min(100, (xpInCurrentLevel / xpRequiredForNext) * 100);
    
    return { level, xpInCurrentLevel, xpRequiredForNext, progressPercent };
  };

  const levelInfo = getLevelInfo(totalXP);

  // Reaction to events
  useEffect(() => {
    // Character welcomes on load
    setBubbleText(activeCharacter.dialogues.welcome);
  }, [activeCharacter.id]);

  useEffect(() => {
    if (totalEntries === 0) return;
    
    // Check the latest entry to display appropriate dialogue
    const sorted = [...charEntries].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    if (sorted.length > 0) {
      const latest = sorted[0];
      let msg = '';
      switch (latest.type) {
        case 'journal': msg = activeCharacter.dialogues.journal; break;
        case 'idea': msg = activeCharacter.dialogues.idea; break;
        case 'gratitude': msg = activeCharacter.dialogues.gratitude; break;
        case 'affirmation': msg = activeCharacter.dialogues.affirmation; break;
        default: msg = "You are doing great! Let's keep writing.";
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
    const pokes = [
      `*giggles* "Hey! That tickled, let's keep working!"`,
      `"I'm here with you. What shall we achieve next?"`,
      `"Every small entry is a brick in your fortress of growth."`,
      `"Feel the breath, center yourself, and let's construct our mind."`,
      `"Our synergy is currently level ${levelInfo.level}. Outstanding!"`
    ];
    const randomPoke = pokes[Math.floor(Math.random() * pokes.length)];
    triggerDialogue(randomPoke);
    if (onPoke) onPoke();
  };

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Title */}
      <div className="flex items-center justify-between">
        <h3 className="font-display font-semibold text-lg text-glow flex items-center gap-2" style={{ color: activeCharacter.color }}>
          <Sparkles className="w-5 h-5" />
          Workspace Companion
        </h3>
      </div>

      {/* Interactive Floating Avatar Display */}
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

        {/* Character Title */}
        <div className="text-center mt-4 z-10">
          <h4 className="font-display font-semibold text-xl tracking-wide">{activeCharacter.name}</h4>
          <p className="text-xs text-slate-400 mt-1 px-4 italic leading-relaxed">{activeCharacter.description}</p>
        </div>
      </div>

      {/* Level and Experience Progression */}
      <div className="glass-panel p-5 flex flex-col gap-3 rounded-2xl bg-slate-950/40">
        <div className="flex items-center justify-between font-display">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-400" />
            <span className="font-bold text-slate-200 text-sm">Level {levelInfo.level}</span>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            {levelInfo.xpInCurrentLevel} / {levelInfo.xpRequiredForNext} XP
          </span>
        </div>
        
        {/* Progress Bar */}
        <div className="progress-bar-bg">
          <div 
            className="progress-bar-fill" 
            style={{ 
              width: `${levelInfo.progressPercent}%`,
              backgroundColor: activeCharacter.color
            }}
          />
        </div>
        <p className="text-[11px] text-slate-500 font-mono text-center">Each entry awards +10 XP. Keep growing!</p>
      </div>


    </div>
  );
}
