import React, { useState, useEffect, useMemo } from 'react';
import confetti from 'canvas-confetti';
import { 
  Users, Plus, Menu, BookOpen, Lightbulb, Heart, Compass, 
  Trash2, X, Sparkles, FolderOpen, ExternalLink, Calendar, CheckSquare,
  AlertTriangle, Cpu, Palette
} from 'lucide-react';

import {
  loadCharacters, saveCharacters,
  loadActiveCharacterId, saveActiveCharacterId,
  loadEntries, saveEntries
} from './utils/storage';

import Companion from './components/Companion';
import Editor from './components/Editor';
import GraphView from './components/GraphView';
import SelectCharacter from './components/SelectCharacter';
import AiLobby from './components/AiLobby';

export default function App() {
  const themes = [
    {
      id: 'light',
      name: 'Light',
      description: 'Soft warm workspace with calm blue-gray controls.',
      swatches: ['#efe8e2', '#eef4fa', '#5546e8', '#059669']
    },
    {
      id: 'dark',
      name: 'Dark',
      description: 'Low-glare slate interface for late work sessions.',
      swatches: ['#0f172a', '#1e293b', '#818cf8', '#22c55e']
    },
    {
      id: 'crimson',
      name: 'Crimson',
      description: 'Focused red-black palette with warm surfaces.',
      swatches: ['#1f0b12', '#3a111d', '#e11d48', '#f59e0b']
    },
    {
      id: 'amethyst',
      name: 'Amethyst',
      description: 'Deep violet workspace with luminous purple controls.',
      swatches: ['#1e1233', '#2e1a4f', '#a855f7', '#06b6d4']
    }
  ];

  // Database states
  const [characters, setCharacters] = useState([]);
  const [activeCharacterId, setActiveCharacterId] = useState('');
  const [entries, setEntries] = useState([]);

  // UI state
  const [activeTab, setActiveTab] = useState('select-character'); // select-character, write, graph, journal-list, idea-list, gratitude-list, affirmation-list
  const [selectedNode, setSelectedNode] = useState(null); // Node clicked from the Graph for previewing
  const [editingEntryId, setEditingEntryId] = useState(null); // Existing note being loaded on Canvas Editor
  const [themeId, setThemeId] = useState(() => localStorage.getItem('kinetic_app_theme') || 'light');

  // Mobile Drawer toggles
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [companionOpen, setCompanionOpen] = useState(false);
  
  // Custom Workspace Delete Confirmation State
  const [deleteConfirmationId, setDeleteConfirmationId] = useState(null);

  // Load database on mount
  useEffect(() => {
    const loadedChars = loadCharacters();
    const loadedActiveId = loadActiveCharacterId();
    const loadedEntries = loadEntries();
    
    setCharacters(loadedChars);
    setActiveCharacterId(loadedActiveId);
    setEntries(loadedEntries);
  }, []);

  useEffect(() => {
    localStorage.setItem('kinetic_app_theme', themeId);
    document.documentElement.dataset.theme = themeId;
  }, [themeId]);

  // Sync active character CSS variables on change
  const activeCharacter = useMemo(() => {
    if (!activeCharacterId || characters.length === 0) return null;
    return characters.find(c => c.id === activeCharacterId) || characters[0];
  }, [characters, activeCharacterId]);

  useEffect(() => {
    if (activeCharacter) {
      const root = document.documentElement;
      root.style.setProperty('--accent-color', activeCharacter.color);
      root.style.setProperty('--border-active', `${activeCharacter.color}66`);
      
      // Calculate RGB equivalent for opacity shadows
      const hex = activeCharacter.color.replace('#', '');
      const r = parseInt(hex.substring(0, 2), 16);
      const g = parseInt(hex.substring(2, 4), 16);
      const b = parseInt(hex.substring(4, 6), 16);
      root.style.setProperty('--accent-rgb', `${r}, ${g}, ${b}`);
      root.style.setProperty('--accent-glow', `rgba(${r}, ${g}, ${b}, 0.25)`);
    }
  }, [activeCharacter]);

  const renderCanvasSummary = (contentStr) => {
    try {
      if (typeof contentStr === 'string' && (contentStr.startsWith('[') || contentStr.startsWith('{'))) {
        const elements = JSON.parse(contentStr);
        if (Array.isArray(elements)) {
          const textParts = elements
            .filter(el => el.type === 'text')
            .map(el => el.content.replace(/<[^>]*>/g, ''))
            .filter(t => t.trim().length > 0);
          
          const imageCount = elements.filter(el => el.type === 'image').length;
          const shapeCount = elements.filter(el => el.type === 'shape').length;
          let summary = textParts.join(' | ');
          if (imageCount > 0 || shapeCount > 0) {
            const labels = [];
            if (imageCount > 0) labels.push(`${imageCount} Image${imageCount > 1 ? 's' : ''}`);
            if (shapeCount > 0) labels.push(`${shapeCount} Shape${shapeCount > 1 ? 's' : ''}`);
            const labelStr = ` [Contains ${labels.join(', ')}]`;
            summary = summary ? `${summary}${labelStr}` : labelStr;
          }
          return summary || 'Empty Canvas Board';
        }
      }
    } catch (e) {
      // Fallback
    }
    return null;
  };

  const renderEntryContent = (entry) => {
    const summary = renderCanvasSummary(entry.content);
    if (summary !== null) {
      return <div className="text-slate-600 italic font-medium">{summary}</div>;
    }
    return <div className="whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: entry.content }} />;
  };

  // Handle Workspace Switch
  const handleSelectCharacter = (id) => {
    setActiveCharacterId(id);
    saveActiveCharacterId(id);
    setSidebarOpen(false);
    setCompanionOpen(false);
    setSelectedNode(null);
  };

  // Add or update entry, handle XP triggers & Level ups for new entries only
  const handleSaveEntry = (newEntry) => {
    const existingIndex = entries.findIndex(e => e.id === newEntry.id);
    const isEditingExistingEntry = existingIndex !== -1;
    const updatedEntries = isEditingExistingEntry
      ? entries.map(e => e.id === newEntry.id ? newEntry : e)
      : [newEntry, ...entries];

    setEntries(updatedEntries);
    saveEntries(updatedEntries);

    if (isEditingExistingEntry) {
      return;
    }

    // Calculate level metrics before & after entry save
    const currentCharEntries = entries.filter(e => e.characterId === activeCharacter.id);
    const beforeCount = currentCharEntries.length;
    const afterCount = beforeCount + 1;

    // Check if level has upgraded (XP per entry = 10)
    const getLevel = (count) => {
      const xp = count * 10;
      let level = 1;
      let req = 30;
      let acc = 0;
      while (xp >= acc + req) {
        acc += req;
        level += 1;
        req = 30 + (level - 1) * 20;
      }
      return level;
    };

    const levelBefore = getLevel(beforeCount);
    const levelAfter = getLevel(afterCount);

    if (levelAfter > levelBefore) {
      // Trigger levels kinetic congrats
      confetti({
        particleCount: 150,
        spread: 80,
        origin: { y: 0.6 },
        colors: [activeCharacter.color, '#ffffff', '#fbbf24']
      });

      // Update characters list state with new level
      const updatedChars = characters.map(c => {
        if (c.id === activeCharacter.id) {
          return {
            ...c,
            level: levelAfter,
            experience: afterCount * 10
          };
        }
        return c;
      });
      setCharacters(updatedChars);
      saveCharacters(updatedChars);
    }
  };

  // Delete Entry
  const handleDeleteEntry = (entryId) => {
    const updatedEntries = entries.filter(e => e.id !== entryId);
    // Remove links connected to this node
    const cleanedEntries = updatedEntries.map(e => {
      if (e.links) {
        return {
          ...e,
          links: e.links.filter(id => id !== entryId)
        };
      }
      return e;
    });

    setEntries(cleanedEntries);
    saveEntries(cleanedEntries);
    setSelectedNode(null);
  };

  // Trigger Delete Confirmation dialog
  const handleDeleteCharacter = (id, e) => {
    e.stopPropagation(); // Prevent switching to character workspace before deletion
    
    if (characters.length <= 1) {
      alert("You must keep at least one active workspace.");
      return;
    }

    setDeleteConfirmationId(id);
  };

  // Perform actual Character Workspace Deletion
  const executeDeleteCharacter = () => {
    if (!deleteConfirmationId) return;
    const id = deleteConfirmationId;

    const updatedChars = characters.filter(c => c.id !== id);
    setCharacters(updatedChars);
    saveCharacters(updatedChars);

    // Clean up entries related to this character
    const updatedEntries = entries.filter(entry => entry.characterId !== id);
    setEntries(updatedEntries);
    saveEntries(updatedEntries);

    // If active character was deleted, switch to the first remaining character
    if (activeCharacterId === id) {
      const fallbackId = updatedChars[0].id;
      setActiveCharacterId(fallbackId);
      saveActiveCharacterId(fallbackId);
    }

    setDeleteConfirmationId(null);
  };

  // Create Custom Character Workspace
  const handleCreateCharacterData = (charData) => {
    const baseDialogues = {
      welcome: `Welcome to our new mental sanctuary! Let's cultivate growth.`,
      journal: `A powerful reflection logged. You are mapping your mind.`,
      idea: `An outstanding idea! Documenting it preserves the spark.`,
      gratitude: `Appreciating this detail fills our workspace with positivity.`,
      affirmation: `Recite and reflect. This belief builds your character.`,
      levelUp: `Level Up! Our workspace is stronger, wiser, and more focused!`
    };

    const newChar = {
      id: `char-${Date.now()}`,
      name: charData.name,
      description: charData.description,
      level: 1,
      experience: 0,
      color: charData.color,
      accentColor: charData.color,
      avatar: charData.avatar,
      dialogues: baseDialogues
    };

    const updatedChars = [...characters, newChar];
    setCharacters(updatedChars);
    saveCharacters(updatedChars);
    setActiveCharacterId(newChar.id);
    saveActiveCharacterId(newChar.id);
    setActiveTab('write'); // switch to editor automatically
  };

  // Filter entries specific to the selected workspace character
  const characterEntries = useMemo(() => {
    if (!activeCharacter) return [];
    return entries.filter(e => e.characterId === activeCharacter.id);
  }, [entries, activeCharacter]);

  // Node selected from GraphView mapping
  const handleSelectNode = (node) => {
    const matchingEntry = entries.find(e => e.id === node.id);
    if (matchingEntry) {
      setSelectedNode(matchingEntry);
    }
  };

  if (!activeCharacter) {
    return (
      <div className="flex items-center justify-center h-screen w-screen bg-[#090d16] font-display">
        <div className="text-center flex flex-col items-center gap-4">
          <Sparkles className="w-12 h-12 text-violet-400 animate-spin-slow" />
          <h2 className="text-xl font-bold tracking-wide">Syncing workspaces...</h2>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`app-container theme-${themeId}`}
      style={activeTab === 'write' ? { gridTemplateColumns: '290px 1fr' } : {}}
    >
      {/* Background Iridescent Glows */}
      <div className="glass-glow-light animate-spin-slow" style={{ top: '-10%', left: '10%', width: '400px', height: '400px', backgroundColor: 'rgba(167, 139, 250, 0.22)' }} />
      <div className="glass-glow-light" style={{ bottom: '-10%', right: '15%', width: '450px', height: '450px', backgroundColor: 'rgba(6, 182, 212, 0.22)' }} />
      <div className="glass-glow-light" style={{ top: '35%', right: '5%', width: '300px', height: '300px', backgroundColor: 'rgba(244, 63, 94, 0.18)' }} />
      <div className="glass-glow-light" style={{ bottom: '15%', left: '20%', width: '350px', height: '350px', backgroundColor: 'rgba(251, 191, 36, 0.15)' }} />
      
      {/* Mobile view Header */}
      <header className="mobile-header">
        <button className="nav-toggle-btn" onClick={() => setSidebarOpen(true)}>
          <Menu className="w-5 h-5" />
        </button>
        <span className="font-display font-bold text-sm tracking-widest text-slate-200">
          RECKLESS KNIGHT
        </span>
        <button 
          className="nav-toggle-btn" 
          onClick={() => setCompanionOpen(true)}
          style={{ color: activeCharacter.color }}
        >
          <span className="text-lg">{activeCharacter.avatar}</span>
        </button>
      </header>

      {/* Responsive Overlay Backdrops */}
      <div 
        className={`drawer-overlay ${(sidebarOpen || companionOpen) ? 'active' : ''}`}
        onClick={() => {
          setSidebarOpen(false);
          setCompanionOpen(false);
        }}
      />

      {/* Sidebar Section */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        
        {/* Active Character Profile Header */}
        <div className="flex flex-col gap-3 mb-6 pb-4 border-b border-slate-200/50">
          <h2 className="font-display font-bold text-[10px] text-slate-500 uppercase tracking-widest">
            Active Workspace
          </h2>
          <div
            onClick={() => { setActiveTab('select-character'); setSidebarOpen(false); }}
            className="character-pill active flex items-center justify-between"
            style={{ 
              '--accent-color': activeCharacter.color,
              '--accent-rgb': activeCharacter.color
            }}
            title="Switch Workspace Companion"
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl animate-float">{activeCharacter.avatar}</span>
              <div className="min-w-0 text-left">
                <p className="font-display font-bold text-xs tracking-wider text-slate-800 truncate">{activeCharacter.name}</p>
                <p className="text-[10px] text-slate-500 capitalize font-medium">Lvl {activeCharacter.level}</p>
              </div>
            </div>
            <span className="text-[10px] text-indigo-600 font-display font-bold hover:underline">Change</span>
          </div>
        </div>

        {/* Main Section Navigation */}
        <div className="flex flex-col gap-2 border-t border-slate-200/50 pt-5">
          <h4 className="text-[10px] font-display font-semibold text-slate-550 uppercase tracking-widest mb-1.5">Workspace views</h4>
          
          <button
            onClick={() => { setActiveTab('select-character'); setSidebarOpen(false); }}
            className={`sidebar-nav-btn ${activeTab === 'select-character' ? 'active-nav' : ''}`}
          >
            <Users className="w-4 h-4" />
            Select Character
          </button>

          <button
            onClick={() => { setActiveTab('write'); setSidebarOpen(false); }}
            className={`sidebar-nav-btn ${activeTab === 'write' ? 'active-nav' : ''}`}
          >
            <Plus className="w-4 h-4" />
            Creation Canvas
          </button>

          <button
            onClick={() => { setActiveTab('graph'); setSidebarOpen(false); }}
            className={`sidebar-nav-btn ${activeTab === 'graph' ? 'active-nav' : ''}`}
          >
            <Compass className="w-4 h-4" />
            Mental Graph
          </button>

          <button
            onClick={() => { setActiveTab('themes'); setSidebarOpen(false); }}
            className={`sidebar-nav-btn ${activeTab === 'themes' ? 'active-nav' : ''}`}
          >
            <Palette className="w-4 h-4" />
            Themes
          </button>

          <button
            onClick={() => { setActiveTab('ai-lobby'); setSidebarOpen(false); }}
            className={`sidebar-nav-btn ${activeTab === 'ai-lobby' ? 'active-nav' : ''}`}
          >
            <Cpu className="w-4 h-4 text-violet-400" />
            AI Lobby
          </button>
        </div>

        {/* Workspace Companion in Left Sidebar */}
        <div className="border-t border-slate-200/50 pt-4 mt-4">
          <Companion 
            activeCharacter={activeCharacter}
            entries={entries}
          />
        </div>

        {/* Categories entries history listing */}
        <div className="flex flex-col gap-2 border-t border-slate-200/50 pt-4 mt-4 flex-1 overflow-y-auto">
          <h4 className="text-[10px] font-display font-semibold text-slate-555 uppercase tracking-widest mb-1.5">Workspace Entries</h4>
          
          {[
            { id: 'journal-list', label: 'Journals', icon: BookOpen, colorClass: 'text-emerald-500', count: characterEntries.filter(e => e.type === 'journal').length },
            { id: 'idea-list', label: 'Ideas', icon: Lightbulb, colorClass: 'text-amber-500', count: characterEntries.filter(e => e.type === 'idea').length },
            { id: 'gratitude-list', label: 'Gratitudes', icon: Heart, colorClass: 'text-rose-500', count: characterEntries.filter(e => e.type === 'gratitude').length },
            { id: 'affirmation-list', label: 'Affirmations', icon: Compass, colorClass: 'text-cyan-500', count: characterEntries.filter(e => e.type === 'affirmation').length }
          ].map((cat) => {
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                onClick={() => { setActiveTab(cat.id); setSidebarOpen(false); }}
                className={`sidebar-entry-btn ${activeTab === cat.id ? 'active-entry' : ''}`}
              >
                <span className="flex items-center gap-2">
                  <Icon className={`w-3.5 h-3.5 ${cat.colorClass}`} />
                  {cat.label}
                </span>
                <span className="sidebar-badge-count">{cat.count}</span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main Content Pane */}
      <main className="main-content">
        
        {/* Select Workspace Character Screen */}
        {activeTab === 'select-character' && (
          <SelectCharacter
            characters={characters}
            activeCharacterId={activeCharacterId}
            onSelect={handleSelectCharacter}
            onDelete={handleDeleteCharacter}
            onCreateCharacter={handleCreateCharacterData}
          />
        )}

        {/* Editor Screen — Kept mounted in DOM to persist open canvas session across workspace view switches */}
        <div style={{ display: activeTab === 'write' ? 'block' : 'none', width: '100%', height: '100%' }}>
          <Editor 
            activeCharacter={activeCharacter}
            entries={entries}
            onSaveEntry={handleSaveEntry}
            editingEntryId={editingEntryId}
            onClearEditingEntry={() => setEditingEntryId(null)}
          />
        </div>

        {/* Graph Screen */}
        {activeTab === 'graph' && (
          <GraphView
            activeCharacter={activeCharacter}
            entries={entries}
            onSelectNode={handleSelectNode}
            onUpdateEntries={(updatedEntries) => {
              setEntries(updatedEntries);
              saveEntries(updatedEntries);
            }}
            onNavigateAiLobby={() => setActiveTab('ai-lobby')}
            onNavigateEditor={(nodeId) => {
              setEditingEntryId(nodeId || null);
              setActiveTab('write');
            }}
          />
        )}

        {/* AI Lobby Screen */}
        {activeTab === 'ai-lobby' && (
          <AiLobby />
        )}

        {/* Themes Screen */}
        {activeTab === 'themes' && (
          <div className="themes-page">
            <div className="themes-header">
              <div>
                <p className="themes-kicker">Appearance</p>
                <h2>Themes</h2>
                <p>Switch the full application palette across canvas, panels, forms, buttons, and workspace surfaces.</p>
              </div>
              <div className="themes-current-pill">
                <Palette className="w-4 h-4" />
                {themes.find(theme => theme.id === themeId)?.name || 'Light'}
              </div>
            </div>

            <div className="themes-grid">
              {themes.map((theme) => {
                const isActiveTheme = theme.id === themeId;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    className={`theme-card theme-card-${theme.id} ${isActiveTheme ? 'active' : ''}`}
                    onClick={() => setThemeId(theme.id)}
                  >
                    <div className="theme-preview">
                      <div className="theme-preview-sidebar" />
                      <div className="theme-preview-main">
                        <span />
                        <span />
                        <span />
                      </div>
                    </div>
                    <div className="theme-card-body">
                      <div>
                        <h3>{theme.name}</h3>
                        <p>{theme.description}</p>
                      </div>
                      <div className="theme-swatches">
                        {theme.swatches.map((swatch) => (
                          <span key={swatch} style={{ background: swatch }} />
                        ))}
                      </div>
                    </div>
                    <span className="theme-status">{isActiveTheme ? 'Selected' : 'Apply Theme'}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Entries list categories view */}
        {activeTab.endsWith('-list') && (
          <div className="flex-1 overflow-y-auto p-6 md:p-8 max-w-4xl mx-auto w-full flex flex-col gap-6">
            
            {/* Header info */}
            <div className="flex items-center justify-between border-b border-slate-850 pb-4">
              <div>
                <h2 className="font-display font-bold text-xl md:text-2xl capitalize">
                  {activeTab.replace('-list', 's')} Log
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Browse and manage logs for this specific archetype space.
                </p>
              </div>
              <button
                onClick={() => setActiveTab('write')}
                className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-display hover:text-slate-200 hover:border-slate-700 transition-all"
              >
                + New Log
              </button>
            </div>

            {/* List items */}
            <div className="flex flex-col gap-4">
              {characterEntries.filter(e => e.type === activeTab.replace('-list', '')).length === 0 ? (
                <div className="text-center py-12 glass-panel bg-slate-900/10 border-dashed rounded-xl">
                  <p className="text-sm text-slate-500 font-display">No entries recorded in this category yet.</p>
                </div>
              ) : (
                characterEntries
                  .filter(e => e.type === activeTab.replace('-list', ''))
                  .map((entry) => (
                    <div key={entry.id} className="glass-panel p-5 rounded-xl bg-slate-900/20 flex flex-col gap-3 relative animate-fadeIn">
                      
                      <div className="flex items-start justify-between">
                        <div className="flex flex-col gap-1">
                          <h3 className="font-display font-semibold text-base text-slate-200">{entry.title}</h3>
                          <span className="text-[10px] text-slate-500 font-mono flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(entry.createdAt).toLocaleDateString()} at {new Date(entry.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <button
                          onClick={() => handleDeleteEntry(entry.id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/20 transition-all"
                          title="Delete entry"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Content Renderers */}
                      <div className="text-sm text-slate-350 leading-relaxed font-sans mt-1">
                        {entry.type === 'gratitude' ? (
                          <ul className="list-none flex flex-col gap-1.5">
                            {JSON.parse(entry.content).map((bullet, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <span className="text-rose-500 font-bold font-mono text-xs mt-0.5">•</span>
                                {bullet}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          renderEntryContent(entry)
                        )}
                      </div>

                      {/* Tags list */}
                      {entry.tags && entry.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {entry.tags.map((tag, i) => (
                            <span key={i} className="px-2 py-0.5 rounded bg-slate-950/60 border border-slate-800 text-[10px] font-mono text-slate-450">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
              )}
            </div>
          </div>
        )}
      </main>

      {/* Active Companion Sidebar — hidden on Creation Canvas since Editor has its own right panel */}
      {activeTab !== 'write' && (
        <aside className={`companion-bar ${companionOpen ? 'open' : ''}`}>
          <Companion 
            activeCharacter={activeCharacter}
            entries={entries}
            onPoke={() => setCompanionOpen(false)}
          />
        </aside>
      )}


      {/* Workspace Deletion Warning Modal */}
      {deleteConfirmationId && (
        <div className="modal-overlay">
          <div className="modal-content border-rose-200 shadow-2xl relative overflow-hidden max-w-sm w-full text-center flex flex-col items-center gap-4 animate-slideUp">
            {/* Warning top border accent */}
            <div className="absolute top-0 left-0 w-full h-[4px] bg-rose-500" />
            
            <div className="w-12 h-12 rounded-full bg-rose-50 flex items-center justify-center text-rose-500 border border-rose-100 mt-2">
              <AlertTriangle className="w-6 h-6 animate-pulse" />
            </div>

            <div className="flex flex-col gap-1.5 mt-2">
              <h3 className="font-display font-bold text-lg text-slate-800">Delete Workspace?</h3>
              <p className="text-xs text-slate-500 leading-relaxed px-2">
                Are you sure you want to delete <strong>{characters.find(c => c.id === deleteConfirmationId)?.name}</strong>? This action is permanent and will delete all associated journals, ideas, gratitude lists, and affirmations.
              </p>
            </div>

            <div className="flex gap-3 w-full border-t border-slate-200/50 pt-5 mt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmationId(null)}
                className="liquid-pill btn-neutral-glass flex-1 py-2.5 text-xs text-slate-600 font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeDeleteCharacter}
                className="liquid-pill flex-1 py-2.5 text-xs font-semibold text-white"
                style={{ 
                  background: 'linear-gradient(180deg, #f43f5e 0%, #be123c 100%)',
                  boxShadow: '0 6px 18px rgba(225, 29, 72, 0.25)' 
                }}
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
