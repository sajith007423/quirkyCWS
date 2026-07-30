import React, { useState } from 'react';
import { Plus, Trash2, Sparkles, ArrowLeft } from 'lucide-react';

export default function SelectWorkspace({ 
  workspaces, 
  characters, // Fallback prop if passed as characters
  activeWorkspaceId, 
  activeCharacterId, // Fallback prop
  onSelect, 
  onDelete, 
  onCreateWorkspace,
  onCreateCharacter // Fallback prop
}) {
  const workspaceList = workspaces || characters || [];
  const currentActiveId = activeWorkspaceId || activeCharacterId || '';
  const handleCreate = onCreateWorkspace || onCreateCharacter;

  const [isCreating, setIsCreating] = useState(false);
  
  // Form states for creating a new workspace
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('📁');
  const [desc, setDesc] = useState('');
  const [color, setColor] = useState('#a78bfa');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (handleCreate) {
      handleCreate({
        name,
        avatar,
        description: desc || `A dedicated workspace for ${name}.`,
        color
      });
    }

    // Reset form
    setIsCreating(false);
    setName('');
    setDesc('');
  };

  // Convert Hex colors to RGB values for opacity shadows
  const getRGB = (hexColor) => {
    if (!hexColor) return '167, 139, 250';
    const hex = hexColor.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16) || 167;
    const g = parseInt(hex.substring(2, 4), 16) || 139;
    const b = parseInt(hex.substring(4, 6), 16) || 250;
    return `${r}, ${g}, ${b}`;
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 max-w-6xl mx-auto w-full flex flex-col gap-6 animate-fadeIn">
      
      {/* Page Title Header */}
      <div className="flex flex-col items-center text-center justify-center border-b border-slate-200/50 pb-5 w-full gap-2.5">
        <h2 className="font-display font-bold text-2xl md:text-3xl text-slate-800 tracking-wide flex items-center justify-center gap-2.5">
          <Sparkles className="w-7 h-7 text-indigo-500 animate-float" />
          GemSKW Workspaces
        </h2>
        <p className="text-xs md:text-sm text-slate-500 max-w-2xl">
          Select or create a workspace. Each workspace acts as an independent space for spatial notes, canvas boards, presentations, and knowledge graphs.
        </p>

        {isCreating && (
          <button
            onClick={() => setIsCreating(false)}
            className="liquid-pill btn-neutral-glass px-4 py-2 text-xs flex items-center gap-1 mt-1 transition-all animate-fadeIn"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Selection
          </button>
        )}
      </div>

      {isCreating ? (
        /* Workspace Creation Panel */
        <form onSubmit={handleSubmit} className="creation-form glass-panel">
          <div className="absolute top-0 left-0 w-full h-[3px]" style={{ background: `linear-gradient(90deg, transparent, ${color}, transparent)` }} />

          <div className="form-header">
            <h3>Create New Workspace</h3>
          </div>

          <div className="form-group">
            <label>Workspace Name</label>
            <input
              type="text"
              placeholder="e.g. Research Hub, Executive Studio, Daily Notes"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Workspace Icon</label>
            <select
              value={avatar}
              onChange={(e) => setAvatar(e.target.value)}
            >
              <option value="📁">📁 Main Workspace</option>
              <option value="🔬">🔬 Research Hub</option>
              <option value="💡">💡 Idea Lab</option>
              <option value="💼">💼 Projects</option>
              <option value="🎯">🎯 Strategy & Goals</option>
              <option value="📚">📚 Knowledge Base</option>
              <option value="🎨">🎨 Creative Studio</option>
              <option value="⚡">⚡ Execution Hub</option>
              <option value="🦉">🦉 Study & Reading</option>
            </select>
          </div>

          <div className="form-group">
            <label>Workspace focus & description</label>
            <textarea
              placeholder="What is this workspace's primary goal? (e.g. research, document drafting, visual presentations)"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Workspace Theme Color</label>
            <div className="color-selector-wrapper">
              {[
                '#a78bfa', // Purple
                '#fbbf24', // Yellow
                '#f43f5e', // Rose
                '#06b6d4', // Cyan
                '#10b981', // Emerald
                '#ec4899', // Pink
                '#f97316'  // Orange
              ].map((colorOption) => (
                <button
                  key={colorOption}
                  type="button"
                  onClick={() => setColor(colorOption)}
                  className="w-7 h-7 rounded-full border transition-all hover:scale-110 relative"
                  style={{ 
                    backgroundColor: colorOption,
                    borderColor: color === colorOption ? '#ffffff' : 'transparent',
                    boxShadow: color === colorOption ? `0 0 10px ${colorOption}` : 'none'
                  }}
                >
                  {color === colorOption && (
                    <span className="absolute inset-0 flex items-center justify-center text-[10px] text-white">✓</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="form-actions">
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              className="btn-cancel"
            >
              Cancel
            </button>
            
            <button
              type="submit"
              className="btn-submit"
            >
              Create Workspace
            </button>
          </div>
        </form>
      ) : (
        /* Workspace Card Deck */
        <div className="card-deck">
          {workspaceList.map((ws) => {
            const isActive = ws.id === currentActiveId;
            return (
              <div 
                key={ws.id}
                className={`character-card ${isActive ? 'active-card' : ''}`}
                style={{ 
                  '--accent-color': ws.color,
                  '--accent-rgb': getRGB(ws.color)
                }}
                onClick={() => onSelect(ws.id)}
              >
                {/* Icon Frame */}
                <div className="card-portrait-frame">
                  <div 
                    className="absolute w-28 h-28 rounded-full blur-2xl opacity-30 animate-pulse-glow"
                    style={{ backgroundColor: ws.color }}
                  />
                  <span className="text-6xl select-none z-10 animate-float">{ws.avatar || '📁'}</span>
                </div>

                {/* Workspace Title */}
                <div className="px-5 flex flex-col items-center gap-1 text-center w-full mb-2">
                  <h3 className="font-display font-bold text-base text-slate-800 uppercase tracking-wider text-center">
                    {ws.name || 'Untitled Workspace'}
                  </h3>
                </div>

                {/* Description */}
                <p className="text-[11px] text-slate-500 italic text-center px-6 mt-1 leading-relaxed line-clamp-3 w-full">
                  "{ws.description}"
                </p>

                {/* Actions Footer */}
                <div className="card-footer-controls">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelect(ws.id);
                    }}
                    className={`liquid-pill py-2 px-4 text-[10px] uppercase font-bold tracking-wider flex-1 text-center justify-center border-none ${
                      isActive ? 'btn-purple' : 'btn-neutral-glass text-slate-700'
                    }`}
                  >
                    {isActive ? 'Workspace Selected' : 'Open Workspace'}
                  </button>

                  {workspaceList.length > 1 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(ws.id, e);
                      }}
                      className="liquid-pill btn-neutral-glass p-2 text-rose-500 hover:text-rose-600 hover:bg-rose-50 border-none w-8 h-8 flex items-center justify-center shadow-sm flex-shrink-0"
                      title="Delete Workspace"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {/* Create New Workspace Card */}
          <div 
            onClick={() => setIsCreating(true)}
            className="dashed-card animate-fadeIn flex flex-col items-center justify-center"
            style={{ '--accent-color': '#6366f1' }}
          >
            <div className="p-4 rounded-full bg-white/70 border border-white text-slate-500 group-hover:text-slate-800 transition-all shadow-sm flex items-center justify-center">
              <Plus className="w-8 h-8" />
            </div>
            <div className="text-center mt-4 w-full flex flex-col items-center">
              <h3 className="font-display font-bold text-sm text-slate-700 text-center w-full">Create Workspace</h3>
              <p className="text-[10px] text-slate-500 font-display text-center max-w-[180px] mt-1.5 leading-relaxed mx-auto">
                Add a new workspace to organize separate spatial documents.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
