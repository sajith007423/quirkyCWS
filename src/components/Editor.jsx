import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  BookOpen, Lightbulb, Heart, Compass, Plus, X, Link2, Wind,
  Bold, Italic, Underline, Strikethrough, AlignLeft, AlignCenter, 
  AlignRight, AlignJustify, List, ListOrdered, Palette, Eraser, 
  Type, Download, ChevronDown, Check, FileText, FileSpreadsheet, FileCode,
  Trash2, Image as ImageIcon, Save, Square, Circle, Triangle, ArrowRight, FolderOpen, Edit3, Globe2, Box, Maximize2, Sparkles, BarChart2, PieChart, TrendingUp, Code2, Clock
} from 'lucide-react';
import { Video as VideoIcon, Music as MusicIcon } from 'lucide-react';
import Pocket3DBox from './Pocket3DBox';
import ChartBoxViewer from './ChartBoxViewer';
import ChartEditorModal from './ChartEditorModal';
import CodeBoxViewer from './CodeBoxViewer';
import CodeBoxEditorModal from './CodeBoxEditorModal';
import ChronoBoxViewer from './ChronoBoxViewer';
import VideoBoxViewer from './VideoBoxViewer';
import AudioBoxViewer from './AudioBoxViewer';
import PdfBoxViewer from './PdfBoxViewer';

export default function Editor({ activeWorkspace, activeCharacter, entries, onSaveEntry, editingEntryId, onClearEditingEntry }) {
  const currentWorkspace = activeWorkspace || activeCharacter;
  const [activeTab, setActiveTab] = useState('journal'); // journal, idea, gratitude, affirmation
  const [currentEditingId, setCurrentEditingId] = useState(editingEntryId || null);
  
  // Form states
  const [title, setTitle] = useState('');
  const [content, setContent] = useState(''); // Stores raw HTML (fallback or serializations)
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [selectedLinks, setSelectedLinks] = useState([]); 
  
  // Rich Editor config states
  const [activeFont, setActiveFont] = useState('sans-serif');
  const [activeSize, setActiveSize] = useState('3'); 
  const [activeLineHeight, setActiveLineHeight] = useState('1.6');
  const [activeColor, setActiveColor] = useState('#1e293b'); 

  // Export dropdown state
  const [exportOpen, setExportOpen] = useState(false);
  
  // Custom Color dropdown picker state
  const [colorDropdownOpen, setColorDropdownOpen] = useState(false);

  // Gratitude list state
  const [gratitudeList, setGratitudeList] = useState(['', '', '']);
  


  // Spatial Canvas Board states
  const [elements, setElements] = useState([]);
  const [activeElementId, setActiveElementId] = useState(null);
  const [boardHeight, setBoardHeight] = useState(550);
  const [contextMenu, setContextMenu] = useState(null);
  const [clipboard, setClipboard] = useState(null);
  const [bubbleToolbar, setBubbleToolbar] = useState({ visible: false, x: 0, y: 0 });
  const [editingWebBoxId, setEditingWebBoxId] = useState(null);
  const [webBoxDraft, setWebBoxDraft] = useState(null);
  const [isCanvasShowOpen, setIsCanvasShowOpen] = useState(false);
  const canvasShowStageRef = useRef(null);
  
  const [loadingModal, setLoadingModal] = useState({
    visible: false,
    title: '',
    subtitle: '',
    progress: 0
  });

  // Chart JSON editor state
  const [editingChartId, setEditingChartId] = useState(null);
  const [chartJsonDraft, setChartJsonDraft] = useState('');

  // Code Box modal editor state
  const [editingCodeBoxId, setEditingCodeBoxId] = useState(null);

  const triggerLoadingSequence = (title, subtitle, onComplete) => {
    setLoadingModal({ visible: true, title, subtitle, progress: 15 });
    
    setTimeout(() => {
      setLoadingModal(prev => ({ ...prev, progress: 60 }));
    }, 180);

    setTimeout(() => {
      setLoadingModal(prev => ({ ...prev, progress: 92 }));
    }, 380);

    setTimeout(() => {
      setLoadingModal(prev => ({ ...prev, progress: 100 }));
      if (onComplete) onComplete();
      setTimeout(() => {
        setLoadingModal({ visible: false, title: '', subtitle: '', progress: 0 });
      }, 220);
    }, 550);
  };

  const breathTimerRef = useRef(null);
  const editorRef = useRef(null);
  const exportDropdownRef = useRef(null);
  const colorDropdownRef = useRef(null);
  const fileInputRef = useRef(null);
  const isResizingRef = useRef(false);
  const isDraggingRef = useRef(false);
  const isRotatingRef = useRef(false);
  const boardRef = useRef(null);
  const boardWrapperRef = useRef(null);
  const savedSelectionRef = useRef(null);
  const historyRef = useRef([[]]);
  const historyIndexRef = useRef(0);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const dragStartRef = useRef({ x: 0, y: 0, elementX: 0, elementY: 0 });
  const resizeStartRef = useRef({ x: 0, y: 0, width: 0, height: 0 });

  // Load existing file/entry if editingEntryId is passed
  useEffect(() => {
    if (editingEntryId) {
      const entryToEdit = entries.find(e => e.id === editingEntryId);
      if (entryToEdit) {
        triggerLoadingSequence(
          `Loading "${entryToEdit.title || 'Untitled'}"...`,
          'Parsing workspace canvas elements and metadata',
          () => {
            setCurrentEditingId(entryToEdit.id);
            setTitle(entryToEdit.title || '');
            setActiveTab(entryToEdit.type || 'journal');
            setTags(entryToEdit.tags || []);
            setSelectedLinks(entryToEdit.links || []);

            if (entryToEdit.type === 'gratitude') {
              try {
                const parsedList = JSON.parse(entryToEdit.content);
                if (Array.isArray(parsedList)) {
                  setGratitudeList(parsedList);
                }
              } catch (e) {}
            } else if (entryToEdit.content) {
              const rawContent = String(entryToEdit.content).trim();
              if (rawContent.startsWith('[') || rawContent.startsWith('{')) {
                try {
                  const parsedElements = JSON.parse(rawContent);
                  if (Array.isArray(parsedElements) && parsedElements.length > 0) {
                    setElements(parsedElements);
                    setActiveElementId(parsedElements[0].id);
                    return;
                  }
                } catch (e) {}
              }
              
              // Plain HTML or text content
              setContent(rawContent);
              const initId = `el-init-${Date.now()}`;
              setElements([{
                id: initId,
                type: 'text',
                content: rawContent,
                x: 40,
                y: 40,
                w: 280,
                h: 140,
                rotation: 0
              }]);
              setActiveElementId(initId);
            }
          }
        );
      }
    } else {
      setCurrentEditingId(null);
      // New file default textbox
      if (elements.length === 0 && (activeTab === 'journal' || activeTab === 'idea')) {
        const initId = `el-text-init-${Date.now()}`;
        setElements([{
          id: initId,
          type: 'text',
          content: '',
          x: 40,
          y: 40,
          w: 280,
          h: 140,
          rotation: 0
        }]);
        setActiveElementId(initId);
      }
    }
  }, [editingEntryId, entries, activeTab]);

  // Load existing entries in the workspace for linking
  const workspaceEntries = entries.filter(e => (e.workspaceId || e.characterId) === currentWorkspace?.id);

  // Close export dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (exportDropdownRef.current && !exportDropdownRef.current.contains(event.target)) {
        setExportOpen(false);
      }
      if (colorDropdownRef.current && !colorDropdownRef.current.contains(event.target)) {
        setColorDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close context menu on window click
  useEffect(() => {
    const handleCloseMenu = () => setContextMenu(null);
    window.addEventListener('click', handleCloseMenu);
    return () => window.removeEventListener('click', handleCloseMenu);
  }, []);

  // Keyboard shortcuts: Ctrl+Z = Undo, Ctrl+Y / Ctrl+Shift+Z = Redo
  useEffect(() => {
    const handleKeyDown = (e) => {
      const isCanvas = activeTab === 'journal' || activeTab === 'idea';
      if (!isCanvas) return;
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (
        (e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))
      ) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTab, canUndo, canRedo]);

  // Canvas Show helpers
  const openCanvasShow = () => {
    setActiveElementId(null);
    triggerLoadingSequence(
      'Preparing Canvas Presentation...',
      'Calculating screen alignment, centering elements, and starting fullscreen mode',
      () => {
        setIsCanvasShowOpen(true);
      }
    );
  };

  const closeCanvasShow = () => {
    setIsCanvasShowOpen(false);
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      (document.exitFullscreen || document.webkitExitFullscreen || (() => {})).call(document);
    }
  };

  // Request / exit OS-level fullscreen + toggle body class whenever Canvas Show opens or closes
  useEffect(() => {
    if (isCanvasShowOpen) {
      document.body.classList.add('canvas-show-active');
      const target = document.documentElement;
      if (target.requestFullscreen) {
        target.requestFullscreen().catch(() => {});
      } else if (target.webkitRequestFullscreen) {
        target.webkitRequestFullscreen();
      }
    } else {
      document.body.classList.remove('canvas-show-active');
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        (document.exitFullscreen || document.webkitExitFullscreen || (() => {})).call(document);
      }
    }
    return () => {
      document.body.classList.remove('canvas-show-active');
    };
  }, [isCanvasShowOpen]);

  // Sync React state when user exits fullscreen via Esc key (browser-native exit)
  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        setIsCanvasShowOpen(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);

  // Canvas Show: ArrowUp opens fullscreen canvas mode; ArrowUp/ArrowDown scroll inside Canvas Show; Escape exits.
  useEffect(() => {
    const handleCanvasShowKeys = (e) => {
      const isCanvas = activeTab === 'journal' || activeTab === 'idea';
      if (!isCanvas) return;

      const target = e.target;
      const isTypingTarget = target && (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable
      );

      if (isCanvasShowOpen) {
        if (e.key === 'Escape') {
          // Escape is handled by native fullscreen API automatically, but we also close state
          closeCanvasShow();
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (canvasShowStageRef.current) {
            canvasShowStageRef.current.scrollBy({ top: 300, behavior: 'smooth' });
          }
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (canvasShowStageRef.current) {
            canvasShowStageRef.current.scrollBy({ top: -300, behavior: 'smooth' });
          }
        }
      } else {
        if (e.key === 'ArrowUp' && !isTypingTarget) {
          e.preventDefault();
          openCanvasShow();
        }
      }
    };

    window.addEventListener('keydown', handleCanvasShowKeys);
    return () => window.removeEventListener('keydown', handleCanvasShowKeys);
  }, [activeTab, isCanvasShowOpen]);



  const handleTabChange = (tab) => {
    setActiveTab(tab);
    resetForm();
  };

  const resetForm = () => {
    const initId = `el-text-init-${Date.now()}`;
    setTitle('');
    setContent('');
    setElements([{
      id: initId,
      type: 'text',
      content: '',
      x: 40,
      y: 40,
      w: 280,
      h: 140,
      rotation: 0
    }]);
    setActiveElementId(initId);
    setBoardHeight(550);
    setTags([]);
    setTagInput('');
    setSelectedLinks([]);
    setGratitudeList(['', '', '']);
    stopBreathing();
  };

  // WYSIWYG command execution — always restores saved text selection first
  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedSelectionRef.current = sel.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    const sel = window.getSelection();
    if (savedSelectionRef.current && sel) {
      sel.removeAllRanges();
      sel.addRange(savedSelectionRef.current);
    }
  };

  const showBubbleToolbar = () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      setBubbleToolbar(prev => ({ ...prev, visible: false }));
      return;
    }
    saveSelection();
    const rect = sel.getRangeAt(0).getBoundingClientRect();
    if (!rect || (rect.width === 0 && rect.height === 0)) {
      setBubbleToolbar(prev => ({ ...prev, visible: false }));
      return;
    }
    setBubbleToolbar({
      visible: true,
      x: rect.left + rect.width / 2,
      y: rect.top - 10
    });
  };

  const hideBubbleToolbar = () => {
    setBubbleToolbar(prev => ({ ...prev, visible: false }));
  };

  const execCmd = (command, value = null) => {
    restoreSelection();
    document.execCommand(command, false, value);
    // Re-save after command so next command also works
    saveSelection();
  };

  // ── History (Undo / Redo) ────────────────────────────────────────────────
  const pushHistory = (newElements) => {
    const trimmed = historyRef.current.slice(0, historyIndexRef.current + 1);
    trimmed.push(JSON.parse(JSON.stringify(newElements)));
    historyRef.current = trimmed;
    historyIndexRef.current = trimmed.length - 1;
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(false);
  };

  const handleUndo = () => {
    if (historyIndexRef.current <= 0) return;
    historyIndexRef.current -= 1;
    const snapshot = historyRef.current[historyIndexRef.current];
    setElements(JSON.parse(JSON.stringify(snapshot)));
    setActiveElementId(null);
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(true);
  };

  const handleRedo = () => {
    if (historyIndexRef.current >= historyRef.current.length - 1) return;
    historyIndexRef.current += 1;
    const snapshot = historyRef.current[historyIndexRef.current];
    setElements(JSON.parse(JSON.stringify(snapshot)));
    setActiveElementId(null);
    setCanUndo(true);
    setCanRedo(historyIndexRef.current < historyRef.current.length - 1);
  };

  // Add text element to spatial canvas
  const handleAddTextbox = () => {
    const newEl = {
      id: `el-text-${Date.now()}`,
      type: 'text',
      content: 'New Text Box... Click to edit.',
      x: 80,
      y: 80,
      w: 240,
      h: 120,
      rotation: 0
    };
    setElements(prev => {
      const next = [...prev, newEl];
      pushHistory(next);
      return next;
    });
    setActiveElementId(newEl.id);
  };

  // Add image element to spatial canvas
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUri = event.target.result;
      const img = new Image();
      img.onload = () => {
        const maxDim = 320;
        let w = img.width || maxDim;
        let h = img.height || maxDim;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h / w) * maxDim);
            w = maxDim;
          } else {
            w = Math.round((w / h) * maxDim);
            h = maxDim;
          }
        }
        const newEl = {
          id: `el-img-${Date.now()}`,
          type: 'image',
          content: dataUri,
          x: 120,
          y: 120,
          w: w,
          h: h,
          rotation: 0
        };
        setElements(prev => {
          const next = [...prev, newEl];
          pushHistory(next);
          return next;
        });
        setActiveElementId(newEl.id);
      };
      img.src = dataUri;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddShape = (shapeType) => {
    const newEl = {
      id: `el-shape-${Date.now()}`,
      type: 'shape',
      shapeType: shapeType,
      content: activeColor,
      x: 100,
      y: 100,
      w: 120,
      h: 120,
      rotation: 0
    };
    setElements(prev => {
      const next = [...prev, newEl];
      pushHistory(next);
      return next;
    });
    setActiveElementId(newEl.id);
  };

  const handleAdd3DBox = () => {
    const newEl = {
      id: `el-3dbox-${Date.now()}`,
      type: 'box3d',
      content: {
        modelData: '',
        modelName: '',
        zoom: 1,
        modelRotation: 0,
        animate: false
      },
      x: 160,
      y: 160,
      w: 320,
      h: 220,
      rotation: 0
    };
    setElements(prev => {
      const next = [...prev, newEl];
      pushHistory(next);
      return next;
    });
    setActiveElementId(newEl.id);
  };

  const handleUpdate3DBox = (id, patch) => {
    setElements(prev => {
      const next = prev.map(el => {
        if (el.id !== id) return el;
        const currentContent = typeof el.content === 'object' && el.content !== null ? el.content : {};
        return {
          ...el,
          content: {
            modelData: '',
            modelName: '',
            zoom: 1,
            modelRotation: 0,
            animate: false,
            ...currentContent,
            ...patch
          }
        };
      });
      pushHistory(next);
      return next;
    });
  };

  const handleAddChartBox = (chartType = 'bar') => {
    const defaultContent = {
      title: `${chartType.toUpperCase()} Performance Data`,
      chartType: chartType, // 'bar', 'line', 'pie'
      labels: ['Q1', 'Q2', 'Q3', 'Q4'],
      values: [45, 80, 95, 125],
      colors: ['#6366f1', '#06b6d4', '#10b981', '#fbbf24']
    };

    const newEl = {
      id: `el-chart-${Date.now()}`,
      type: 'chart',
      content: defaultContent,
      x: 140,
      y: 140,
      w: 360,
      h: 260,
      rotation: 0
    };

    setElements(prev => {
      const next = [...prev, newEl];
      pushHistory(next);
      return next;
    });
    setActiveElementId(newEl.id);
  };

  const handleAddCodeBox = () => {
    const newEl = {
      id: `el-code-${Date.now()}`,
      type: 'codebox',
      content: {
        code: '# Python 3 Live Playground\nnumbers = [10, 25, 45, 80]\ntotal = sum(numbers)\nprint("Numbers:", numbers)\nprint("Total:", total)',
        output: ''
      },
      x: 150,
      y: 150,
      w: 380,
      h: 280,
      rotation: 0
    };
    setElements(prev => {
      const next = [...prev, newEl];
      pushHistory(next);
      return next;
    });
    setActiveElementId(newEl.id);
  };

  const handleAddChronoBox = () => {
    const now = new Date();
    const monthNames = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
    const newEl = {
      id: `el-chrono-${Date.now()}`,
      type: 'chronobox',
      content: {
        isRunning: true,
        mode: 'digital',
        format24h: false,
        month: monthNames[now.getMonth()],
        day: now.getDate(),
        year: now.getFullYear(),
        hours: now.getHours(),
        minutes: now.getMinutes(),
        seconds: now.getSeconds()
      },
      x: 180,
      y: 120,
      w: 300,
      h: 360,
      rotation: 0
    };
    setElements(prev => {
      const next = [...prev, newEl];
      pushHistory(next);
      return next;
    });
    setActiveElementId(newEl.id);
  };

  const handleAddVideoBox = () => {
    const newEl = {
      id: `el-video-${Date.now()}`,
      type: 'videobox',
      content: {
        url: '',
        title: 'Video Player',
        isLoop: false,
        isMuted: false
      },
      x: 150,
      y: 100,
      w: 380,
      h: 260,
      rotation: 0
    };
    setElements(prev => {
      const next = [...prev, newEl];
      pushHistory(next);
      return next;
    });
    setActiveElementId(newEl.id);
  };

  const handleAddAudioBox = () => {
    const newEl = {
      id: `el-audio-${Date.now()}`,
      type: 'audiobox',
      content: {
        url: '',
        title: 'Audio Track',
        artist: 'Unknown Artist'
      },
      x: 160,
      y: 120,
      w: 340,
      h: 180,
      rotation: 0
    };
    setElements(prev => {
      const next = [...prev, newEl];
      pushHistory(next);
      return next;
    });
    setActiveElementId(newEl.id);
  };

  const handleOpenChartEditor = (el) => {
    setEditingChartId(el.id);
    const contentData = typeof el.content === 'object' && el.content !== null ? el.content : {};
    setChartJsonDraft(JSON.stringify(contentData, null, 2));
  };

  const handleApplyChartJson = () => {
    if (!editingChartId) return;
    try {
      const parsed = JSON.parse(chartJsonDraft);
      setElements(prev => {
        const next = prev.map(el => el.id === editingChartId ? { ...el, content: parsed } : el);
        pushHistory(next);
        return next;
      });
      setEditingChartId(null);
      setChartJsonDraft('');
    } catch (err) {
      alert(`Invalid JSON format: ${err.message}`);
    }
  };

  const getDefaultWebBoxContent = () => ({
    html: '<main>\n  <h1>Hello Web Box</h1>\n  <p>Edit the HTML, CSS, and JS to build a mini page here.</p>\n  <button id="demoBtn">Click me</button>\n</main>',
    css: 'body {\n  margin: 0;\n  min-height: 100vh;\n  display: grid;\n  place-items: center;\n  font-family: system-ui, sans-serif;\n  background: linear-gradient(135deg, #eef2ff, #ecfeff);\n  color: #1e293b;\n}\nmain {\n  text-align: center;\n  padding: 24px;\n}\nbutton {\n  border: 0;\n  border-radius: 8px;\n  padding: 10px 16px;\n  background: #5546e8;\n  color: white;\n  font-weight: 700;\n  cursor: pointer;\n}',
    js: 'document.getElementById("demoBtn")?.addEventListener("click", () => {\n  document.querySelector("h1").textContent = "It works!";\n});'
  });

  const buildWebBoxSrcDoc = (content) => {
    const source = typeof content === 'object' && content !== null ? content : getDefaultWebBoxContent();
    return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>${source.css || ''}</style>
  </head>
  <body>
    ${source.html || ''}
    <script>${source.js || ''}<\/script>
  </body>
</html>`;
  };

  const getWebBoxContent = (el) => (
    el && typeof el.content === 'object' && el.content !== null
      ? { ...getDefaultWebBoxContent(), ...el.content }
      : getDefaultWebBoxContent()
  );

  const openWebBoxEditor = (id) => {
    const target = elements.find(el => el.id === id);
    if (!target) return;
    setEditingWebBoxId(id);
    setWebBoxDraft(getWebBoxContent(target));
  };

  const handleAddWebBox = () => {
    const defaultContent = getDefaultWebBoxContent();
    const newEl = {
      id: `el-webbox-${Date.now()}`,
      type: 'webbox',
      content: defaultContent,
      x: 140,
      y: 140,
      w: 420,
      h: 280,
      rotation: 0
    };
    setElements(prev => {
      const next = [...prev, newEl];
      pushHistory(next);
      return next;
    });
    setActiveElementId(newEl.id);
    setEditingWebBoxId(newEl.id);
    setWebBoxDraft(defaultContent);
  };

  const handleApplyWebBoxContent = () => {
    if (!editingWebBoxId || !webBoxDraft) return;
    setElements(prev => {
      const next = prev.map(el => {
        if (el.id !== editingWebBoxId) return el;
        return { ...el, content: webBoxDraft };
      });
      pushHistory(next);
      return next;
    });
    setEditingWebBoxId(null);
    setWebBoxDraft(null);
  };

  const handleBringToFront = (id) => {
    setElements(prev => {
      const idx = prev.findIndex(el => el.id === id);
      if (idx === -1 || idx === prev.length - 1) return prev;
      const next = [...prev];
      const [el] = next.splice(idx, 1);
      next.push(el);
      return next;
    });
  };

  const handleSendToBack = (id) => {
    setElements(prev => {
      const idx = prev.findIndex(el => el.id === id);
      if (idx === -1 || idx === 0) return prev;
      const next = [...prev];
      const [el] = next.splice(idx, 1);
      next.unshift(el);
      return next;
    });
  };

  const handleBringForward = (id) => {
    setElements(prev => {
      const idx = prev.findIndex(el => el.id === id);
      if (idx === -1 || idx === prev.length - 1) return prev;
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[idx + 1];
      next[idx + 1] = temp;
      return next;
    });
  };

  const handleSendBackward = (id) => {
    setElements(prev => {
      const idx = prev.findIndex(el => el.id === id);
      if (idx === -1 || idx === 0) return prev;
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[idx - 1];
      next[idx - 1] = temp;
      return next;
    });
  };

  const handleTextChange = (id, html) => {
    setElements(prev => {
      const next = prev.map(el => {
        if (el.id === id) return { ...el, content: html };
        return el;
      });
      pushHistory(next);
      return next;
    });
  };

  const handleDeleteElement = (id) => {
    setElements(prev => {
      const next = prev.filter(el => el.id !== id);
      pushHistory(next);
      return next;
    });
    if (activeElementId === id) setActiveElementId(null);
    setContextMenu(null);
  };

  const handleBoardClick = () => {
    setActiveElementId(null);
    setContextMenu(null);
  };

  const handleBoardContextMenu = (e) => {
    e.preventDefault();
    let canvasX = 100;
    let canvasY = 100;
    if (boardRef.current) {
      const rect = boardRef.current.getBoundingClientRect();
      canvasX = Math.max(10, Math.round(e.clientX - rect.left));
      canvasY = Math.max(10, Math.round(e.clientY - rect.top));
    }
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      canvasX: canvasX,
      canvasY: canvasY,
      elementId: null
    });
  };

  const handleElementContextMenu = (e, elId) => {
    e.preventDefault();
    e.stopPropagation();
    let canvasX = 100;
    let canvasY = 100;
    if (boardRef.current) {
      const rect = boardRef.current.getBoundingClientRect();
      canvasX = Math.max(10, Math.round(e.clientX - rect.left));
      canvasY = Math.max(10, Math.round(e.clientY - rect.top));
    }
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      canvasX: canvasX,
      canvasY: canvasY,
      elementId: elId
    });
  };

  const persistCurrentElements = (currentElements) => {
    pushHistory(currentElements);
    if (currentEditingId) {
      const entryToEdit = entries.find(e => e.id === currentEditingId);
      if (entryToEdit) {
        onSaveEntry({
          ...entryToEdit,
          content: JSON.stringify(currentElements),
          tags: tags,
          links: selectedLinks,
          title: title
        });
      }
    }
  };

  // Element Drag repositioning
  const handleDragStart = (e, el) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveElementId(el.id);
    isDraggingRef.current = true;
    const webBoxFrames = Array.from(document.querySelectorAll('.spatial-webbox-frame, .pocket-3d-stage canvas, .spatial-pdfbox-frame, .spatial-pdfbox-container object'));
    webBoxFrames.forEach((frame) => {
      frame.style.pointerEvents = 'none';
    });
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      elementX: el.x,
      elementY: el.y
    };
    let didFinishDrag = false;
    
    const handleMouseMove = (moveEvent) => {
      if (!isDraggingRef.current) return;
      const deltaX = moveEvent.clientX - dragStartRef.current.x;
      const deltaY = moveEvent.clientY - dragStartRef.current.y;
      
      setElements(prev => prev.map(element => {
        if (element.id === el.id) {
          let nextX = dragStartRef.current.elementX + deltaX;
          let nextY = dragStartRef.current.elementY + deltaY;
          if (nextX < 0) nextX = 0;
          if (nextY < 0) nextY = 0;
          return { ...element, x: nextX, y: nextY };
        }
        return element;
      }));
    };
    
    const handleMouseUp = () => {
      if (didFinishDrag) return;
      didFinishDrag = true;
      isDraggingRef.current = false;
      webBoxFrames.forEach((frame) => {
        frame.style.pointerEvents = '';
      });
      // Auto persist positions after drag ends
      setElements(current => { persistCurrentElements(current); return current; });
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('blur', handleMouseUp);
    };
    
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('blur', handleMouseUp);
  };

  // Bounding box resizing
  const handleResizeStart = (e, el, handle) => {
    e.preventDefault();
    e.stopPropagation();
    isResizingRef.current = true;
    const webBoxFrames = Array.from(document.querySelectorAll('.spatial-webbox-frame, .pocket-3d-stage canvas, .spatial-pdfbox-frame, .spatial-pdfbox-container object'));
    webBoxFrames.forEach((frame) => {
      frame.style.pointerEvents = 'none';
    });
    let didFinishResize = false;
    
    resizeStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      width: el.w,
      height: el.h
    };
    
    const handleMouseMove = (moveEvent) => {
      if (!isResizingRef.current) return;
      const deltaX = moveEvent.clientX - resizeStartRef.current.x;
      const deltaY = moveEvent.clientY - resizeStartRef.current.y;
      
      setElements(prev => prev.map(element => {
        if (element.id === el.id) {
          let newW = resizeStartRef.current.width;
          let newH = resizeStartRef.current.height;
          
          if (handle === 'br') {
            newW = resizeStartRef.current.width + deltaX;
            newH = resizeStartRef.current.height + deltaY;
          } else if (handle === 'bl') {
            newW = resizeStartRef.current.width - deltaX;
            newH = resizeStartRef.current.height + deltaY;
          } else if (handle === 'tr') {
            newW = resizeStartRef.current.width + deltaX;
            newH = resizeStartRef.current.height - deltaY;
          } else if (handle === 'tl') {
            newW = resizeStartRef.current.width - deltaX;
            newH = resizeStartRef.current.height - deltaY;
          } else if (handle === 'mr') {
            newW = resizeStartRef.current.width + deltaX;
          } else if (handle === 'ml') {
            newW = resizeStartRef.current.width - deltaX;
          } else if (handle === 'bm') {
            newH = resizeStartRef.current.height + deltaY;
          } else if (handle === 'tm') {
            newH = resizeStartRef.current.height - deltaY;
          }
          
          if (newW < 80) newW = 80;
          if (newH < 60) newH = 60;
          
          return { ...element, w: newW, h: newH };
        }
        return element;
      }));
    };
    
    const handleMouseUp = () => {
      if (didFinishResize) return;
      didFinishResize = true;
      isResizingRef.current = false;
      webBoxFrames.forEach((frame) => {
        frame.style.pointerEvents = '';
      });
      // Auto persist positions after resize ends
      setElements(current => { persistCurrentElements(current); return current; });
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('blur', handleMouseUp);
    };
    
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('blur', handleMouseUp);
  };

  // Rotation ring knob dragging
  const handleRotateStart = (e, el) => {
    e.preventDefault();
    e.stopPropagation();
    isRotatingRef.current = true;
    const webBoxFrames = Array.from(document.querySelectorAll('.spatial-webbox-frame, .pocket-3d-stage canvas, .spatial-pdfbox-frame, .spatial-pdfbox-container object'));
    webBoxFrames.forEach((frame) => {
      frame.style.pointerEvents = 'none';
    });
    let didFinishRotate = false;
    
    const elementNode = document.getElementById(el.id);
    if (!elementNode) {
      webBoxFrames.forEach((frame) => {
        frame.style.pointerEvents = '';
      });
      return;
    }
    
    const rect = elementNode.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    
    const startAngle = Math.atan2(e.clientY - centerY, e.clientX - centerX);
    const initialRotation = el.rotation || 0;
    
    const handleMouseMove = (moveEvent) => {
      if (!isRotatingRef.current) return;
      const currentAngle = Math.atan2(moveEvent.clientY - centerY, moveEvent.clientX - centerX);
      const angleDiff = currentAngle - startAngle;
      
      let deg = initialRotation + angleDiff * (180 / Math.PI);
      if (moveEvent.shiftKey) {
        deg = Math.round(deg / 15) * 15;
      }
      
      setElements(prev => prev.map(element => {
        if (element.id === el.id) {
          return { ...element, rotation: deg };
        }
        return element;
      }));
    };
    
    const handleMouseUp = () => {
      if (didFinishRotate) return;
      didFinishRotate = true;
      isRotatingRef.current = false;
      webBoxFrames.forEach((frame) => {
        frame.style.pointerEvents = '';
      });
      // Auto persist positions after rotation ends
      setElements(current => { persistCurrentElements(current); return current; });
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('blur', handleMouseUp);
    };
    
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('blur', handleMouseUp);
  };

  // EXPORT UTILITIES
  const handleExportRKT = () => {
    const documentData = {
      version: '1.0.0',
      title: title || 'Untitled Workspace',
      tags: tags,
      elements: elements,
      boardHeight: boardHeight
    };
    const jsonString = JSON.stringify(documentData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title || 'untitled'}.rkt`;
    link.click();
    URL.revokeObjectURL(url);
    setExportOpen(false);
  };

  const handleExportPDF = () => {
    if (elements.length === 0) {
      alert("Please add some elements before exporting.");
      return;
    }
    
    const printWindow = window.open('', '_blank', 'width=900,height=800');
    
    const elementsHtml = elements.map(el => {
      if (el.type === 'text') {
        return `
          <div style="position: absolute; left: ${el.x}px; top: ${el.y}px; width: ${el.w}px; height: ${el.h}px; transform: rotate(${el.rotation || 0}deg); border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; background: #ffffff; font-family: sans-serif; font-size: 13px; line-height: 1.5; overflow: hidden; box-sizing: border-box;">
            ${el.content}
          </div>
        `;
      } else if (el.type === 'image') {
        return `
          <div style="position: absolute; left: ${el.x}px; top: ${el.y}px; width: ${el.w}px; height: ${el.h}px; transform: rotate(${el.rotation || 0}deg); border: 1px solid #e2e8f0; border-radius: 8px; background: #ffffff; overflow: hidden; box-sizing: border-box; display: flex; align-items: center; justify-content: center;">
            <img src="${el.content}" style="max-width: 100%; max-height: 100%; object-fit: contain;" />
          </div>
        `;
      } else {
        let shapeSvg = '';
        if (el.shapeType === 'rectangle') {
          shapeSvg = `<rect x="2" y="2" width="96" height="96" fill="${el.content || '#3b82f6'}" rx="4" />`;
        } else if (el.shapeType === 'circle') {
          shapeSvg = `<circle cx="50" cy="50" r="46" fill="${el.content || '#3b82f6'}" />`;
        } else if (el.shapeType === 'triangle') {
          shapeSvg = `<polygon points="50,4 96,92 4,92" fill="${el.content || '#3b82f6'}" />`;
        } else if (el.shapeType === 'arrow') {
          shapeSvg = `<polygon points="4,40 60,40 60,16 96,50 60,84 60,60 4,60" fill="${el.content || '#3b82f6'}" />`;
        }
        return `
          <div style="position: absolute; left: ${el.x}px; top: ${el.y}px; width: ${el.w}px; height: ${el.h}px; transform: rotate(${el.rotation || 0}deg); box-sizing: border-box; display: flex; align-items: center; justify-content: center; background: transparent; border: none;">
            <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
              ${shapeSvg}
            </svg>
          </div>
        `;
      }
    }).join('\n');

    printWindow.document.write(`
      <html>
        <head>
          <title>${title || 'Untitled Board'}</title>
          <style>
            body {
              background: #ffffff;
              margin: 0;
              padding: 20px;
              font-family: system-ui, -apple-system, sans-serif;
            }
            .print-container {
              position: relative;
              width: 100%;
              height: ${boardHeight}px;
              background-color: #ffffff;
              box-sizing: border-box;
            }
            h1 {
              font-size: 24px;
              color: #0f172a;
              border-bottom: 2px solid #e2e8f0;
              padding-bottom: 10px;
              margin-bottom: 20px;
            }
          </style>
        </head>
        <body>
          <h1>${title || 'Untitled Board'}</h1>
          <div class="print-container">
            ${elementsHtml}
          </div>
          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 500);
            };
          </script>
        </body>
      </html>
    `);
    
    printWindow.document.close();
    setExportOpen(false);
  };

  // Tag helpers
  const handleAddTag = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const tag = tagInput.trim().toLowerCase().replace('#', '');
      if (tag && !tags.includes(tag)) {
        setTags([...tags, tag]);
      }
      setTagInput('');
    }
  };

  const handleRemoveTag = (indexToRemove) => {
    setTags(tags.filter((_, i) => i !== indexToRemove));
  };

  const handleToggleLink = (entryId) => {
    if (selectedLinks.includes(entryId)) {
      setSelectedLinks(selectedLinks.filter(id => id !== entryId));
    } else {
      setSelectedLinks([...selectedLinks, entryId]);
    }
  };

  const handleGratitudeChange = (index, value) => {
    const newList = [...gratitudeList];
    newList[index] = value;
    setGratitudeList(newList);
  };

  const handleAddGratitudeField = () => {
    setGratitudeList([...gratitudeList, '']);
  };

  const handleRemoveGratitudeField = (index) => {
    if (gratitudeList.length > 1) {
      setGratitudeList(gratitudeList.filter((_, i) => i !== index));
    }
  };



  const handleSubmit = (e) => {
    if (e && e.preventDefault) e.preventDefault();

    let entryContent = content;
    let entryTitle = title;

    if (activeTab === 'journal' || activeTab === 'idea') {
      entryContent = JSON.stringify(elements);
    } else if (activeTab === 'gratitude') {
      const filtered = gratitudeList.filter(item => item.trim() !== '');
      if (filtered.length === 0) return;
      entryContent = JSON.stringify(filtered);
      entryTitle = `Gratitude List - ${new Date().toLocaleDateString()}`;
    } else if (activeTab === 'affirmation') {
      if (!content.trim()) return;
      entryTitle = content.slice(0, 30) + (content.length > 30 ? '...' : '');
    }

    if (!entryTitle.trim() && activeTab !== 'gratitude' && activeTab !== 'affirmation') return;

    const existingEntry = currentEditingId ? entries.find(e => e.id === currentEditingId) : null;

    const cleanSlug = entryTitle.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    const rktFileName = `${cleanSlug || 'note'}.rkt`;

    const newEntry = {
      id: existingEntry ? existingEntry.id : `entry-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      workspaceId: currentWorkspace?.id,
      characterId: currentWorkspace?.id,
      type: activeTab,
      title: entryTitle,
      content: entryContent,
      tags: tags,
      links: selectedLinks,
      fileName: rktFileName,
      format: 'rkt',
      createdAt: existingEntry ? existingEntry.createdAt : new Date().toISOString(),
    };

    onSaveEntry(newEntry);
    if (onClearEditingEntry) onClearEditingEntry();
    resetForm();
  };

  const handleNewFile = () => {
    resetForm();
    setCurrentEditingId(null);
    if (onClearEditingEntry) onClearEditingEntry();
  };

  const handleOpenRktPicker = () => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.rkt';
    inp.onchange = (e) => {
      const f = e.target.files[0];
      if (!f) return;
      
      triggerLoadingSequence(
        `Opening ${f.name}...`,
        'Parsing .rkt elements, tags, and spatial coordinate data',
        () => {
          const r = new FileReader();
          r.onload = (ev) => {
            try {
              const d = JSON.parse(ev.target.result);
              if (d.elements) {
                setTitle(d.title || '');
                setTags(d.tags || []);
                setElements(d.elements);
                setBoardHeight(d.boardHeight || 550);
              }
            } catch(err) {}
          };
          r.readAsText(f);
        }
      );
    };
    inp.click();
  };

  const pdfBlobCacheRef = useRef({});

  const getPdfViewUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('blob:')) return url;
    if (pdfBlobCacheRef.current[url]) return pdfBlobCacheRef.current[url];

    if (url.startsWith('data:application/pdf')) {
      try {
        const parts = url.split(',');
        const mime = parts[0].match(/:(.*?);/)[1] || 'application/pdf';
        const bstr = atob(parts[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while (n--) {
          u8arr[n] = bstr.charCodeAt(n);
        }
        const blob = new Blob([u8arr], { type: mime });
        const createdBlobUrl = URL.createObjectURL(blob);
        pdfBlobCacheRef.current[url] = createdBlobUrl;
        return createdBlobUrl;
      } catch (e) {
        return url;
      }
    }
    return url;
  };

  const handleAddPdfBox = () => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.pdf,application/pdf';
    inp.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;

      triggerLoadingSequence(
        `Importing ${file.name}...`,
        'Creating high-performance PDF Box element',
        () => {
          const blobUrl = URL.createObjectURL(file);
          const newPdfEl = {
            id: `el-pdf-${Date.now()}`,
            type: 'pdfbox',
            title: file.name || 'PDF Document',
            url: blobUrl,
            currentPage: 1,
            totalPages: 100,
            x: 80,
            y: 80,
            w: 520,
            h: 650,
            rotation: 0
          };
          setElements(prev => {
            const next = [...prev, newPdfEl];
            pushHistory(next);
            return next;
          });
          setActiveElementId(newPdfEl.id);

          // Asynchronously cache base64 for persistent .rkt file export
          const reader = new FileReader();
          reader.onload = (ev) => {
            const dataUrl = ev.target.result;
            pdfBlobCacheRef.current[dataUrl] = blobUrl;
            setElements(prev => prev.map(el => el.id === newPdfEl.id ? { ...el, dataUrl: dataUrl } : el));
          };
          reader.readAsDataURL(file);
        }
      );
    };
    inp.click();
  };

  const handlePdfPageChange = (id, delta) => {
    setElements(prev => {
      const next = prev.map(el => {
        if (el.id === id) {
          const currentPage = el.currentPage || 1;
          const newPage = Math.max(1, currentPage + delta);
          return { ...el, currentPage: newPage };
        }
        return el;
      });
      pushHistory(next);
      return next;
    });
  };

  const handlePdfJumpPage = (id, targetPage) => {
    const parsed = parseInt(targetPage, 10);
    if (isNaN(parsed) || parsed < 1) return;
    setElements(prev => {
      const next = prev.map(el => {
        if (el.id === id) {
          return { ...el, currentPage: parsed };
        }
        return el;
      });
      pushHistory(next);
      return next;
    });
  };

  const handleTotalPagesKnown = (id, totalPages) => {
    setElements(prev => prev.map(el => {
      if (el.id === id && el.totalPages !== totalPages) {
        return { ...el, totalPages };
      }
      return el;
    }));
  };

  const handleSaveFile = (e) => {
    if (e) e.preventDefault();
    handleSubmit(e || { preventDefault: () => {} });
  };

  const handleSaveAsFile = () => {
    const currentTitle = title || 'Untitled Note';
    const newName = window.prompt("Save As (Enter new note title / filename):", `${currentTitle} (Copy)`);
    if (!newName || !newName.trim()) return;

    let entryContent = content;
    if (activeTab === 'journal' || activeTab === 'idea') {
      entryContent = JSON.stringify(elements);
    } else if (activeTab === 'gratitude') {
      entryContent = JSON.stringify(gratitudeList.filter(item => item.trim() !== ''));
    }

    const cleanSlug = newName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    const rktFileName = `${cleanSlug || 'note'}.rkt`;

    const newEntry = {
      id: `entry-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      workspaceId: currentWorkspace?.id,
      characterId: currentWorkspace?.id,
      type: activeTab,
      title: newName.trim(),
      content: entryContent,
      tags: tags,
      links: selectedLinks,
      fileName: rktFileName,
      format: 'rkt',
      createdAt: new Date().toISOString(),
    };

    onSaveEntry(newEntry);
    setTitle(newName.trim());
    setCurrentEditingId(newEntry.id);
  };

  const handleSaveToGraph = (e) => {
    if (e) e.preventDefault();
    handleSubmit(e || { preventDefault: () => {} });
  };



  // Dynamic Canvas Board Height (auto-expands if elements exceed boardHeight)
  const effectiveBoardHeight = useMemo(() => {
    let maxBottom = boardHeight;
    (elements || []).forEach((el) => {
      if (el) {
        const bottom = (el.y || 0) + (el.h || 120) + 150;
        if (bottom > maxBottom) maxBottom = bottom;
      }
    });
    return maxBottom;
  }, [boardHeight, elements]);

  const handleExtendBoardHeight = () => {
    const nextHeight = Math.max(boardHeight, effectiveBoardHeight) + 300;
    setBoardHeight(nextHeight);
    setTimeout(() => {
      if (boardWrapperRef.current) {
        boardWrapperRef.current.scrollTo({
          top: boardWrapperRef.current.scrollHeight,
          behavior: 'smooth',
        });
      }
    }, 50);
  };

    // Custom Font Styles Map
  const fonts = {
    'sans-serif': 'font-sans',
    'serif': 'font-serif',
    'monospace': 'font-mono',
    'display': 'font-display',
  };

  // Canvas Show: Centering Offset Calculation
  const canvasShowOffset = useMemo(() => {
    if (!elements || elements.length === 0) {
      return { x: 0, y: 0 };
    }

    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;

    elements.forEach((el) => {
      if (!el) return;
      const x = el.x || 0;
      const y = el.y || 0;
      const w = el.w || 100;
      const h = el.h || 100;

      if (x < minX) minX = x;
      if (x + w > maxX) maxX = x + w;
      if (y < minY) minY = y;
      if (y + h > maxY) maxY = y + h;
    });

    const contentWidth = maxX - minX;
    const contentHeight = maxY - minY;

    const screenWidth = typeof window !== 'undefined' ? window.innerWidth : 1200;
    const screenHeight = typeof window !== 'undefined' ? window.innerHeight : 800;

    // Center horizontally relative to screen width
    const targetCenterX = screenWidth / 2;
    const contentCenterX = minX + contentWidth / 2;
    const offsetX = targetCenterX - contentCenterX;

    // Center vertically relative to screen height
    const targetCenterY = screenHeight / 2;
    const contentCenterY = minY + contentHeight / 2;
    const offsetY = targetCenterY - contentCenterY;

    return {
      x: Math.round(offsetX),
      y: Math.max(80, Math.round(offsetY))
    };
  }, [elements, isCanvasShowOpen]);

  const scrollableBoardHeight = (effectiveBoardHeight || 550) + 320;

  const renderCanvasShowElement = (el) => {
    const finalX = (el.x || 0) + canvasShowOffset.x;
    const finalY = (el.y || 0) + canvasShowOffset.y;

    return (
      <div
        key={`show-${el.id}`}
        className={`canvas-show-element spatial-element ${el.type === 'text' ? 'canvas-show-element-text' : ''} ${el.type === 'image' ? 'spatial-element-image' : ''} ${el.type === 'shape' ? 'spatial-element-shape' : ''} ${el.type === 'webbox' ? 'spatial-element-webbox' : ''} ${el.type === 'box3d' ? 'spatial-element-3dbox' : ''}`}
        style={{
          left: `${finalX}px`,
          top: `${finalY}px`,
          width: `${el.w}px`,
          height: `${el.h}px`,
          transform: `rotate(${el.rotation || 0}deg)`,
          background: 'transparent',
          backgroundColor: 'transparent',
          border: 'none',
          boxShadow: 'none'
        }}
      >
        <div className="spatial-element-header canvas-show-header-spacer" style={{ visibility: 'hidden', opacity: 0, height: '24px', flexShrink: 0, pointerEvents: 'none', border: 'none', background: 'transparent' }} />
        {el.type === 'text' ? (
          <div
            className="spatial-textbox canvas-show-textbox"
            style={{ background: 'transparent', backgroundColor: 'transparent', boxShadow: 'none', border: 'none' }}
            dangerouslySetInnerHTML={{ __html: el.content || '' }}
          />
        ) : el.type === 'image' ? (
          <div className="spatial-image-container" style={{ background: 'transparent' }}>
            <img src={el.content} className="spatial-image" alt="Canvas asset" />
          </div>
        ) : el.type === 'webbox' ? (
          <div className="spatial-webbox-container">
            <iframe
              title="Canvas Show Web Box"
              className="spatial-webbox-frame"
              sandbox="allow-scripts allow-forms allow-modals allow-pointer-lock"
              srcDoc={buildWebBoxSrcDoc(el.content)}
            />
          </div>
        ) : el.type === 'pdfbox' ? (
          <div className="spatial-pdfbox-container">
            <div className="pdfbox-show-bar" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="pdfbox-page-btn"
                disabled={(el.currentPage || 1) <= 1}
                onClick={(e) => { e.stopPropagation(); handlePdfPageChange(el.id, -1); }}
                title="Previous Page"
              >
                ‹ Prev
              </button>
              <span className="pdfbox-page-text">Page {el.currentPage || 1}</span>
              <button
                type="button"
                className="pdfbox-page-btn"
                onClick={(e) => { e.stopPropagation(); handlePdfPageChange(el.id, 1); }}
                title="Next Page"
              >
                Next ›
              </button>
            </div>
            <PdfBoxViewer
              url={getPdfViewUrl(el.url)}
              currentPage={el.currentPage || 1}
              width={el.w}
              height={el.h}
              onTotalPagesKnown={(total) => handleTotalPagesKnown(el.id, total)}
            />
          </div>
        ) : el.type === 'box3d' ? (
          <Pocket3DBox
            element={el}
            isSelected={false}
            onUpdate={(patch) => handleUpdate3DBox(el.id, patch)}
          />
        ) : el.type === 'chart' ? (
          <ChartBoxViewer
            element={el}
            isSelected={false}
          />
        ) : el.type === 'codebox' ? (
          <CodeBoxViewer
            element={el}
            isSelected={false}
          />
        ) : el.type === 'chronobox' ? (
          <ChronoBoxViewer
            element={el}
            isSelected={false}
            isPresentationMode={true}
          />
        ) : el.type === 'videobox' ? (
          <VideoBoxViewer
            element={el}
            isSelected={false}
            isPresentationMode={true}
          />
        ) : el.type === 'audiobox' ? (
          <AudioBoxViewer
            element={el}
            isSelected={false}
            isPresentationMode={true}
          />
        ) : (
          <div className="spatial-shape-container">
            <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" style={{ pointerEvents: 'none' }}>
              {el.shapeType === 'rectangle' && (
                <rect
                  x="1"
                  y="1"
                  width="98"
                  height="98"
                  fill={el.fillTransparent ? 'transparent' : (el.content || '#3b82f6')}
                  stroke={el.content || '#3b82f6'}
                  strokeWidth={el.borderWidth !== undefined ? el.borderWidth : 2}
                  strokeDasharray={el.borderStyle === 'dashed' ? '5,5' : el.borderStyle === 'dotted' ? '2,2' : 'none'}
                  rx="6"
                />
              )}
              {el.shapeType === 'circle' && (
                <circle
                  cx="50"
                  cy="50"
                  r="48"
                  fill={el.fillTransparent ? 'transparent' : (el.content || '#3b82f6')}
                  stroke={el.content || '#3b82f6'}
                  strokeWidth={el.borderWidth !== undefined ? el.borderWidth : 2}
                  strokeDasharray={el.borderStyle === 'dashed' ? '5,5' : el.borderStyle === 'dotted' ? '2,2' : 'none'}
                />
              )}
              {el.shapeType === 'triangle' && (
                <polygon
                  points="50,2 98,98 2,98"
                  fill={el.fillTransparent ? 'transparent' : (el.content || '#3b82f6')}
                  stroke={el.content || '#3b82f6'}
                  strokeWidth={el.borderWidth !== undefined ? el.borderWidth : 2}
                  strokeDasharray={el.borderStyle === 'dashed' ? '5,5' : el.borderStyle === 'dotted' ? '2,2' : 'none'}
                />
              )}
              {el.shapeType === 'arrow' && (
                <polygon
                  points="2,38 58,38 58,16 98,50 58,84 58,62 2,62"
                  fill={el.fillTransparent ? 'transparent' : (el.content || '#3b82f6')}
                  stroke={el.content || '#3b82f6'}
                  strokeWidth={el.borderWidth !== undefined ? el.borderWidth : 2}
                  strokeDasharray={el.borderStyle === 'dashed' ? '5,5' : el.borderStyle === 'dotted' ? '2,2' : 'none'}
                />
              )}
            </svg>
          </div>
        )}
      </div>
    );
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', width: '100%', height: '100%', overflow: 'hidden' }}>
      {/* Main Canvas Viewport (Left Column) */}
      <div
        className="flex-1 flex flex-col h-full min-w-0 overflow-hidden p-4 gap-3"
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          minWidth: 0,
          overflow: 'hidden',
          padding: '16px',
          gap: '12px'
        }}
      >
        {/* Category Tabs */}
        <div className="editor-tabs-container">
          {[
            { id: 'journal', label: 'Journal', icon: BookOpen, color: 'var(--color-journal)' },
            { id: 'idea', label: 'Idea', icon: Lightbulb, color: 'var(--color-idea)' },
            { id: 'gratitude', label: 'Gratitude', icon: Heart, color: 'var(--color-gratitude)' },
            { id: 'affirmation', label: 'Affirmation', icon: Compass, color: 'var(--color-affirmation)' }
          ].map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                className={`editor-tab-btn ${isSelected ? 'active-tab' : ''}`}
              >
                <Icon className="w-4 h-4 md:w-4.5 h-4.5" style={{ color: tab.color }} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Word Document / Spatial Canvas Viewport (Journal, Idea) */}
        {(activeTab === 'journal' || activeTab === 'idea') && (
          <div
            className="relative w-full flex-1 flex flex-col overflow-hidden min-h-0"
            style={{
              position: 'relative',
              width: '100%',
              flex: '1 1 0%',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              minHeight: 0
            }}
          >
            {/* Board scrollable wrapper - Expanded from top to bottom */}
            <div
              ref={boardWrapperRef}
              className="spatial-canvas-board-wrapper flex-1 w-full overflow-y-auto"
              style={{
                flex: '1 1 auto',
                height: 'auto',
                minHeight: 0,
                overflowY: 'scroll'
              }}
            >
              <div 
                ref={boardRef}
                className="spatial-canvas-board"
                style={{ minHeight: `${scrollableBoardHeight}px`, height: `${scrollableBoardHeight}px` }}
                onClick={handleBoardClick}
                onContextMenu={handleBoardContextMenu}
              >
                {elements.map((el) => {
                  const isSelected = activeElementId === el.id;
                  return (
                    <div
                      key={el.id}
                      id={el.id}
                      className={el.type === 'codebox'
                        ? 'spatial-element-codebox'
                        : el.type === 'chronobox'
                          ? 'spatial-element-chronobox'
                          : `spatial-element ${el.type === 'text' ? 'spatial-element-text' : ''} ${isSelected ? 'spatial-element-selected' : 'spatial-element-naked'} ${el.type === 'image' ? 'spatial-element-image' : ''} ${el.type === 'shape' ? 'spatial-element-shape' : ''} ${el.type === 'webbox' ? 'spatial-element-webbox' : ''} ${el.type === 'box3d' ? 'spatial-element-3dbox' : ''} ${el.type === 'pdfbox' ? 'spatial-element-pdfbox' : ''}`
                      }
                      style={{
                        position: 'absolute',
                        left: `${el.x}px`,
                        top: `${el.y}px`,
                        width: `${el.w}px`,
                        height: `${el.h}px`,
                        transform: `rotate(${el.rotation || 0}deg)`,
                        transformOrigin: 'center center',
                        boxSizing: 'border-box',
                        ...(el.type === 'codebox' || el.type === 'chronobox' ? {} : {
                          background: (isSelected && el.type === 'webbox') ? undefined : 'transparent',
                          border: isSelected ? undefined : 'none',
                          boxShadow: isSelected ? undefined : 'none'
                        })
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveElementId(el.id);
                      }}
                      onContextMenu={(e) => handleElementContextMenu(e, el.id)}
                    >
                      {/* Drag handle header — NOT rendered for codebox/chronobox */}
                      {el.type !== 'codebox' && el.type !== 'chronobox' && (
                      <div 
                        className="spatial-element-header"
                        onMouseDown={(e) => handleDragStart(e, el)}
                      >
                        <span>
                          {el.type === 'shape' 
                            ? el.shapeType.toUpperCase() 
                            : el.type === 'webbox'
                              ? 'WEB BOX'
                              : el.type === 'box3d'
                                ? '3D BOX'
                              : el.type === 'pdfbox'
                                ? 'PDF BOX'
                              : el.type.toUpperCase()}
                        </span>
                        {isSelected && el.type === 'pdfbox' ? (
                          <div className="pdfbox-header-controls" onMouseDown={(e) => e.stopPropagation()}>
                            <div className="pdfbox-pagination">
                              <button
                                type="button"
                                className="pdfbox-page-btn"
                                disabled={(el.currentPage || 1) <= 1}
                                onClick={(e) => { e.stopPropagation(); handlePdfPageChange(el.id, -1); }}
                                title="Previous Page"
                              >
                                ‹ Prev
                              </button>
                              <span className="pdfbox-page-text">Pg</span>
                              <input
                                type="number"
                                className="pdfbox-page-input"
                                value={el.currentPage || 1}
                                min={1}
                                max={el.totalPages || 1}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => handlePdfJumpPage(el.id, e.target.value)}
                                title="Jump to Page Number"
                              />
                              <span className="pdfbox-page-total">/ {el.totalPages || 1}</span>
                              <button
                                type="button"
                                className="pdfbox-page-btn"
                                disabled={(el.currentPage || 1) >= (el.totalPages || 1)}
                                onClick={(e) => { e.stopPropagation(); handlePdfPageChange(el.id, 1); }}
                                title="Next Page"
                              >
                                Next ›
                              </button>
                            </div>
                          </div>
                        ) : isSelected && el.type === 'webbox' ? (
                          <button
                            type="button"
                            className="webbox-edit-btn"
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              openWebBoxEditor(el.id);
                            }}
                          >
                            Edit Code
                          </button>
                        ) : (
                          isSelected && <span className="text-[9px] text-indigo-500 font-bold">● Selected</span>
                        )}
                      </div>
                      )}

                      {/* Element Body */}
                      {el.type === 'text' ? (
                        <div
                          contentEditable={true}
                          suppressContentEditableWarning={true}
                          className="spatial-textbox"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveElementId(el.id);
                          }}
                          onFocus={() => {
                            setActiveElementId(el.id);
                          }}
                          onKeyUp={(e) => { saveSelection(); showBubbleToolbar(); }}
                          onMouseUp={(e) => { saveSelection(); showBubbleToolbar(); }}
                          onSelect={(e) => { saveSelection(); showBubbleToolbar(); }}
                          onBlur={(e) => {
                            handleTextChange(el.id, e.target.innerHTML);
                            // Small delay so bubble toolbar clicks fire before hiding
                            setTimeout(hideBubbleToolbar, 150);
                          }}
                          ref={(node) => {
                            // Only write innerHTML when node is NOT the active
                            // editing target.  This prevents React re-renders
                            // (triggered by setElements for unrelated state like
                            // shape colours) from clobbering unsaved typed text.
                            if (node && document.activeElement !== node) {
                              node.innerHTML = el.content;
                            }
                          }}
                        />
                      ) : el.type === 'image' ? (
                        <div
                          className="spatial-image-container"
                          style={{ background: 'transparent' }}
                          onMouseDown={(e) => {
                            if (e.target.classList.contains('handle-trigger')) return;
                            handleDragStart(e, el);
                          }}
                        >
                          <img src={el.content} className="spatial-image" alt="Uploaded asset" />
                        </div>
                      ) : el.type === 'webbox' ? (
                        <div className="spatial-webbox-container">
                          {!isSelected && (
                            <button
                              type="button"
                              className="spatial-webbox-select-overlay"
                              onMouseDown={(e) => handleDragStart(e, el)}
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveElementId(el.id);
                              }}
                              title="Select or drag Web Box"
                            />
                          )}
                          <iframe
                            title="Web Box Preview"
                            className="spatial-webbox-frame"
                            sandbox="allow-scripts allow-forms allow-modals allow-pointer-lock"
                            srcDoc={buildWebBoxSrcDoc(el.content)}
                          />
                        </div>
                      ) : el.type === 'pdfbox' ? (
                        <div className="spatial-pdfbox-container">
                          {!isSelected && (
                            <button
                              type="button"
                              className="spatial-webbox-select-overlay"
                              onMouseDown={(e) => handleDragStart(e, el)}
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveElementId(el.id);
                              }}
                              title="Select or drag PDF Box"
                            />
                          )}
                          <PdfBoxViewer
                            url={getPdfViewUrl(el.url)}
                            currentPage={el.currentPage || 1}
                            width={el.w}
                            height={el.h}
                            onTotalPagesKnown={(total) => handleTotalPagesKnown(el.id, total)}
                          />
                        </div>
                      ) : el.type === 'box3d' ? (
                        <Pocket3DBox
                          element={el}
                          isSelected={isSelected}
                          onUpdate={(patch) => handleUpdate3DBox(el.id, patch)}
                        />
                      ) : el.type === 'chart' ? (
                        <ChartBoxViewer
                          element={el}
                          isSelected={isSelected}
                          onEditData={() => handleOpenChartEditor(el)}
                        />
                      ) : el.type === 'codebox' ? (
                        <CodeBoxViewer
                          element={el}
                          isSelected={isSelected}
                          onDragStart={(e) => handleDragStart(e, el)}
                          onOpenEditor={() => setEditingCodeBoxId(el.id)}
                          onUpdateContent={(updatedContent) => {
                            setElements(prev => prev.map(item => item.id === el.id ? { ...item, content: updatedContent } : item));
                          }}
                        />
                      ) : el.type === 'chronobox' ? (
                        <ChronoBoxViewer
                          element={el}
                          isSelected={isSelected}
                          onDragStart={(e) => handleDragStart(e, el)}
                          onUpdateContent={(updatedContent) => {
                            setElements(prev => prev.map(item => item.id === el.id ? { ...item, content: { ...item.content, ...updatedContent } } : item));
                          }}
                        />
                      ) : el.type === 'videobox' ? (
                        <VideoBoxViewer
                          element={el}
                          isSelected={isSelected}
                          onDragStart={(e) => handleDragStart(e, el)}
                          onUpdateContent={(updatedContent) => {
                            setElements(prev => prev.map(item => item.id === el.id ? { ...item, content: { ...item.content, ...updatedContent } } : item));
                          }}
                        />
                      ) : el.type === 'audiobox' ? (
                        <AudioBoxViewer
                          element={el}
                          isSelected={isSelected}
                          onDragStart={(e) => handleDragStart(e, el)}
                          onUpdateContent={(updatedContent) => {
                            setElements(prev => prev.map(item => item.id === el.id ? { ...item, content: { ...item.content, ...updatedContent } } : item));
                          }}
                        />
                      ) : (
                        <div 
                          className="spatial-shape-container"
                          onMouseDown={(e) => {
                            if (e.target.classList.contains('handle-trigger')) return;
                            handleDragStart(e, el);
                          }}
                        >
                          <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" style={{ pointerEvents: 'none' }}>
                            {el.shapeType === 'rectangle' && (
                              <rect 
                                x="1" 
                                y="1" 
                                width="98" 
                                height="98" 
                                fill={el.fillTransparent ? 'transparent' : (el.content || '#3b82f6')} 
                                stroke={el.content || '#3b82f6'} 
                                strokeWidth={el.borderWidth !== undefined ? el.borderWidth : 2}
                                strokeDasharray={el.borderStyle === 'dashed' ? '5,5' : el.borderStyle === 'dotted' ? '2,2' : 'none'}
                                rx="6" 
                              />
                            )}
                            {el.shapeType === 'circle' && (
                              <circle 
                                cx="50" 
                                cy="50" 
                                r="48" 
                                fill={el.fillTransparent ? 'transparent' : (el.content || '#3b82f6')} 
                                stroke={el.content || '#3b82f6'} 
                                strokeWidth={el.borderWidth !== undefined ? el.borderWidth : 2}
                                strokeDasharray={el.borderStyle === 'dashed' ? '5,5' : el.borderStyle === 'dotted' ? '2,2' : 'none'}
                              />
                            )}
                            {el.shapeType === 'triangle' && (
                              <polygon 
                                points="50,2 98,98 2,98" 
                                fill={el.fillTransparent ? 'transparent' : (el.content || '#3b82f6')} 
                                stroke={el.content || '#3b82f6'} 
                                strokeWidth={el.borderWidth !== undefined ? el.borderWidth : 2}
                                strokeDasharray={el.borderStyle === 'dashed' ? '5,5' : el.borderStyle === 'dotted' ? '2,2' : 'none'}
                              />
                            )}
                            {el.shapeType === 'arrow' && (
                              <polygon 
                                points="2,38 58,38 58,16 98,50 58,84 58,62 2,62" 
                                fill={el.fillTransparent ? 'transparent' : (el.content || '#3b82f6')} 
                                stroke={el.content || '#3b82f6'} 
                                strokeWidth={el.borderWidth !== undefined ? el.borderWidth : 2}
                                strokeDasharray={el.borderStyle === 'dashed' ? '5,5' : el.borderStyle === 'dotted' ? '2,2' : 'none'}
                              />
                            )}
                          </svg>
                        </div>
                      )}

                      {/* Selection handles */}
                      {isSelected && (
                        <>
                          <div 
                            className="spatial-rotate-handle handle-trigger"
                            onMouseDown={(e) => handleRotateStart(e, el)}
                            title="Drag to Rotate"
                          />
                          <div 
                            className="spatial-resize-handle handle-trigger"
                            style={{ top: '-4px', left: '-4px', cursor: 'nwse-resize' }}
                            onMouseDown={(e) => handleResizeStart(e, el, 'tl')}
                          />
                          <div 
                            className="spatial-resize-handle handle-trigger"
                            style={{ top: '-4px', right: '-4px', cursor: 'nesw-resize' }}
                            onMouseDown={(e) => handleResizeStart(e, el, 'tr')}
                          />
                          <div 
                            className="spatial-resize-handle handle-trigger"
                            style={{ bottom: '-4px', left: '-4px', cursor: 'nesw-resize' }}
                            onMouseDown={(e) => handleResizeStart(e, el, 'bl')}
                          />
                          <div 
                            className="spatial-resize-handle handle-trigger"
                            style={{ bottom: '-4px', right: '-4px', cursor: 'nwse-resize' }}
                            onMouseDown={(e) => handleResizeStart(e, el, 'br')}
                          />
                          <div 
                            className="spatial-resize-handle handle-trigger"
                            style={{ top: '-4px', left: 'calc(50% - 4px)', cursor: 'ns-resize' }}
                            onMouseDown={(e) => handleResizeStart(e, el, 'tm')}
                          />
                          <div 
                            className="spatial-resize-handle handle-trigger"
                            style={{ bottom: '-4px', left: 'calc(50% - 4px)', cursor: 'ns-resize' }}
                            onMouseDown={(e) => handleResizeStart(e, el, 'bm')}
                          />
                          <div 
                            className="spatial-resize-handle handle-trigger"
                            style={{ top: 'calc(50% - 4px)', left: '-4px', cursor: 'ew-resize' }}
                            onMouseDown={(e) => handleResizeStart(e, el, 'ml')}
                          />
                          <div 
                            className="spatial-resize-handle handle-trigger"
                            style={{ top: 'calc(50% - 4px)', right: '-4px', cursor: 'ew-resize' }}
                            onMouseDown={(e) => handleResizeStart(e, el, 'mr')}
                          />
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Floating Bubble Toolbar — appears above selected text */}
              {bubbleToolbar.visible && (
                <div
                  className="floating-bubble-toolbar"
                  style={{
                    position: 'fixed',
                    left: `${bubbleToolbar.x}px`,
                    top: `${bubbleToolbar.y}px`,
                    transform: 'translate(-50%, -100%)',
                  }}
                  onMouseDown={(e) => e.preventDefault()}
                >
                  {/* Format buttons */}
                  <div className="bubble-group">
                    <button className="bubble-btn" onMouseDown={(e) => { e.preventDefault(); execCmd('bold'); }} title="Bold"><b>B</b></button>
                    <button className="bubble-btn" onMouseDown={(e) => { e.preventDefault(); execCmd('italic'); }} title="Italic"><i>I</i></button>
                    <button className="bubble-btn" onMouseDown={(e) => { e.preventDefault(); execCmd('underline'); }} title="Underline"><u>U</u></button>
                    <button className="bubble-btn" onMouseDown={(e) => { e.preventDefault(); execCmd('strikeThrough'); }} title="Strikethrough"><s>S</s></button>
                  </div>

                  <div className="bubble-divider" />

                  {/* Font size quick-pick */}
                  <div className="bubble-group">
                    {[['S','2'],['M','3'],['L','5'],['XL','6']].map(([label, sz]) => (
                      <button
                        key={sz}
                        className="bubble-btn bubble-size-btn"
                        onMouseDown={(e) => { e.preventDefault(); restoreSelection(); document.execCommand('fontSize', false, sz); saveSelection(); }}
                        title={`Size ${label}`}
                      >{label}</button>
                    ))}
                  </div>

                  <div className="bubble-divider" />

                  {/* Text color dots */}
                  <div className="bubble-group">
                    {[
                      ['#1e293b','Dark'],['#ef4444','Red'],['#3b82f6','Blue'],
                      ['#10b981','Green'],['#f59e0b','Amber'],['#8b5cf6','Purple'],
                      ['#ec4899','Pink'],['#ffffff','White'],
                    ].map(([color, label]) => (
                      <button
                        key={color}
                        className="bubble-color-dot"
                        style={{ background: color, border: color === '#ffffff' ? '1.5px solid #cbd5e1' : 'none' }}
                        title={`Color: ${label}`}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          restoreSelection();
                          document.execCommand('foreColor', false, color);
                          setActiveColor(color);
                          saveSelection();
                        }}
                      />
                    ))}
                  </div>

                  <div className="bubble-divider" />

                  {/* Highlight dots */}
                  <div className="bubble-group">
                    {[
                      ['#fef08a','Yellow'],['#bbf7d0','Green'],['#bfdbfe','Blue'],['#fecaca','Red'],
                    ].map(([color, label]) => (
                      <button
                        key={color}
                        className="bubble-color-dot bubble-highlight-dot"
                        style={{ background: color }}
                        title={`Highlight: ${label}`}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          restoreSelection();
                          document.execCommand('hiliteColor', false, color);
                          saveSelection();
                        }}
                      />
                    ))}
                    <button
                      className="bubble-color-dot bubble-highlight-dot"
                      style={{ background: 'repeating-conic-gradient(#e2e8f0 0% 25%, white 0% 50%) 0 0 / 6px 6px' }}
                      title="Remove highlight"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        restoreSelection();
                        document.execCommand('hiliteColor', false, 'transparent');
                        saveSelection();
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Extender button at the bottom */}
              <div className="canvas-height-extender-container">
                <button
                  type="button"
                  onClick={handleExtendBoardHeight}
                  className="canvas-height-extender-btn"
                  title="Expand Canvas Height (+300px)"
                >
                  <Plus className="w-4 h-4" />
                  <span>Extend Board Height ({scrollableBoardHeight}px + 300px)</span>
                </button>
              </div>
            </div>
            
            <input 
              type="file"
              ref={fileInputRef}
              accept="image/*"
              onChange={handleImageUpload}
              style={{ display: 'none' }}
            />
          </div>
        )}

        {/* Gratitude List Editor */}
        {activeTab === 'gratitude' && (
          <div className="flex flex-col gap-4">
            <label className="text-xs font-display font-semibold text-slate-500 uppercase tracking-wider">
              I am incredibly grateful for:
            </label>
            <div className="flex flex-col gap-3">
              {gratitudeList.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2 group animate-slideUp">
                  <span className="font-mono text-rose-500 font-semibold w-6 text-center">{idx + 1}.</span>
                  <input
                    type="text"
                    placeholder="Focus on a detail, person, or small win..."
                    value={item}
                    onChange={(e) => handleGratitudeChange(idx, e.target.value)}
                    className="flex-1 liquid-input px-4 py-2.5 text-slate-800 text-sm md:text-base transition-all"
                    required={idx === 0}
                  />
                  {gratitudeList.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveGratitudeField(idx)}
                      className="opacity-0 group-hover:opacity-100 p-2 text-slate-400 hover:text-rose-500 transition-all rounded-lg"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={handleAddGratitudeField}
              className="mt-2 self-start flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-dashed border-slate-300 hover:border-slate-500 text-xs font-display text-slate-500 hover:text-slate-800 transition-all"
            >
              <Plus className="w-3.5 h-3.5" /> Add Another
            </button>
          </div>
        )}

        {/* Affirmation Editor */}
        {activeTab === 'affirmation' && (
          <div className="flex flex-col gap-5">
            <textarea
              placeholder="Write an empowering, present-tense affirmation statement..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="liquid-input px-4 py-3 focus:border-cyan-400/60 outline-none w-full font-sans leading-relaxed text-base min-h-[120px] transition-all resize-none text-center"
              required
            />
            {content.trim() && (
              <button
                type="button"
                onClick={handleSubmit}
                className="px-6 py-2.5 rounded-full bg-cyan-600 text-white text-xs font-display font-semibold transition-all hover:scale-105 shadow-sm self-center"
              >
                Save Affirmation Statement
              </button>
            )}
          </div>
        )}

      </div>
      {/* End Left Column */}

      {/* Right Sidebar: .rkt Document Tools Inspector */}
      <div className="rkt-tools-panel">

        {/* ── FIXED TOP SECTION: header + file ops + title + formatting ── */}
        <div className="rkt-tools-panel-top">

          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#6366f1', display: 'inline-block' }} />
              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#1e293b' }}>.rkt Document Tools</span>
            </div>
            <span style={{ fontSize: '9px', fontFamily: 'monospace', padding: '2px 6px', borderRadius: '6px', background: '#eef2ff', color: '#4f46e5', border: '1px solid #e0e7ff', fontWeight: 700 }}>{activeTab.toUpperCase()}</span>
          </div>

          {/* File Operations */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
            <span style={{ fontSize: '9px', fontWeight: 700, fontFamily: 'var(--font-display)', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em' }}>File Operations</span>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
              <button type="button" onClick={handleNewFile} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', padding: '6px', borderRadius: '8px', background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#15803d', fontSize: '10px', fontWeight: 600, cursor: 'pointer' }}>
                <Plus style={{ width: '11px', height: '11px' }} /> New File
              </button>
              <button type="button" onClick={handleSaveFile} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', padding: '6px', borderRadius: '8px', background: '#4f46e5', color: '#fff', fontSize: '10px', fontWeight: 600, cursor: 'pointer', border: 'none' }}>
                <Save style={{ width: '11px', height: '11px' }} /> Save File
              </button>
              <button type="button" onClick={handleSaveAsFile} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', padding: '6px', borderRadius: '8px', background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', fontSize: '10px', fontWeight: 600, cursor: 'pointer' }}>
                <Edit3 style={{ width: '11px', height: '11px' }} /> Save As...
              </button>
              <button type="button" onClick={handleOpenRktPicker} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', padding: '6px', borderRadius: '8px', background: '#f8fafc', border: '1px solid #e2e8f0', color: '#475569', fontSize: '10px', fontWeight: 600, cursor: 'pointer' }}>
                <FolderOpen style={{ width: '11px', height: '11px', color: '#6366f1' }} /> Open .rkt
              </button>
            </div>
            <div style={{ position: 'relative' }} ref={exportDropdownRef}>
              <button type="button" onClick={() => setExportOpen(!exportOpen)} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 10px', borderRadius: '8px', background: '#f8fafc', border: '1px solid #e2e8f0', color: '#475569', fontSize: '10px', fontWeight: 600, cursor: 'pointer' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><Download style={{ width: '11px', height: '11px', color: '#6366f1' }} /> Export Document</span>
                <ChevronDown style={{ width: '11px', height: '11px', color: '#94a3b8' }} />
              </button>
              {exportOpen && (
                <div className="export-dropdown-menu" style={{ width: '100%', marginTop: '3px' }}>
                  <button type="button" onClick={handleExportPDF} className="export-dropdown-item"><FileCode style={{ width: '13px', height: '13px', color: '#ef4444', display: 'inline', marginRight: '5px' }} />PDF Layout (.pdf)</button>
                  <button type="button" onClick={handleExportRKT} className="export-dropdown-item"><FileText style={{ width: '13px', height: '13px', color: '#6366f1', display: 'inline', marginRight: '5px' }} />Save as .rkt</button>
                </div>
              )}
            </div>
          </div>

          {/* Note Title */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            <span style={{ fontSize: '9px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Note Title</span>
            <input type="text" placeholder="Give your entry a title..." value={title} onChange={(e) => setTitle(e.target.value)} style={{ width: '100%', padding: '7px 10px', borderRadius: '8px', background: 'rgba(255,255,255,0.9)', border: '1px solid #e2e8f0', color: '#1e293b', fontSize: '11px', fontWeight: 600, outline: 'none', boxSizing: 'border-box' }} required />
            {(activeTab === 'journal' || activeTab === 'idea') && (
              <button
                type="button"
                className="canvas-show-launch-btn"
                onClick={openCanvasShow}
                title="Open Canvas Show — fullscreen presentation mode"
              >
                <Maximize2 style={{ width: '12px', height: '12px' }} />
                Canvas Show
              </button>
            )}
          </div>

          {/* Text & Font Formatting */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
            <span style={{ fontSize: '9px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Text &amp; Font Formatting</span>
            <div style={{ display: 'flex', gap: '3px', background: '#f1f5f9', padding: '3px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); handleUndo(); }} disabled={!canUndo} style={{ flex: 1, padding: '4px', borderRadius: '6px', fontSize: '10px', fontWeight: 700, background: canUndo ? '#fff' : 'transparent', color: canUndo ? '#334155' : '#cbd5e1', border: 'none', cursor: canUndo ? 'pointer' : 'default' }}>↩ Undo</button>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); handleRedo(); }} disabled={!canRedo} style={{ flex: 1, padding: '4px', borderRadius: '6px', fontSize: '10px', fontWeight: 700, background: canRedo ? '#fff' : 'transparent', color: canRedo ? '#334155' : '#cbd5e1', border: 'none', cursor: canRedo ? 'pointer' : 'default' }}>↪ Redo</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <span style={{ fontSize: '9px', color: '#64748b', fontWeight: 600 }}>Font</span>
                <select value={activeFont} onChange={(e) => { setActiveFont(e.target.value); document.execCommand('fontName', false, e.target.value); }} style={{ width: '100%', padding: '4px 6px', borderRadius: '7px', background: '#fff', border: '1px solid #e2e8f0', fontSize: '10px', color: '#475569', outline: 'none' }}>
                  <option value="sans-serif">Jakarta Sans</option><option value="serif">Times Serif</option><option value="monospace">Mono Space</option><option value="Georgia">Georgia</option>
                </select>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <span style={{ fontSize: '9px', color: '#64748b', fontWeight: 600 }}>Size</span>
                <select value={activeSize} onChange={(e) => { setActiveSize(e.target.value); document.execCommand('fontSize', false, e.target.value); }} style={{ width: '100%', padding: '4px 6px', borderRadius: '7px', background: '#fff', border: '1px solid #e2e8f0', fontSize: '10px', color: '#475569', outline: 'none' }}>
                  <option value="2">Small (12px)</option><option value="3">Medium (14px)</option><option value="5">Large (18px)</option><option value="6">XL (24px)</option>
                </select>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '2px', background: '#f1f5f9', padding: '3px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); execCmd('bold'); }} style={{ flex: 1, padding: '5px', borderRadius: '6px', fontSize: '11px', fontWeight: 700, background: 'transparent', color: '#334155', border: 'none', cursor: 'pointer' }}>B</button>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); execCmd('italic'); }} style={{ flex: 1, padding: '5px', borderRadius: '6px', fontSize: '11px', fontStyle: 'italic', background: 'transparent', color: '#334155', border: 'none', cursor: 'pointer' }}>I</button>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); execCmd('underline'); }} style={{ flex: 1, padding: '5px', borderRadius: '6px', fontSize: '11px', textDecoration: 'underline', background: 'transparent', color: '#334155', border: 'none', cursor: 'pointer' }}>U</button>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); execCmd('strikeThrough'); }} style={{ flex: 1, padding: '5px', borderRadius: '6px', fontSize: '11px', textDecoration: 'line-through', background: 'transparent', color: '#334155', border: 'none', cursor: 'pointer' }}>S</button>
            </div>
            <div style={{ display: 'flex', gap: '2px', background: '#f1f5f9', padding: '3px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); execCmd('justifyLeft'); }} style={{ flex: 1, padding: '5px', borderRadius: '6px', background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><AlignLeft style={{ width: '12px', height: '12px', color: '#334155' }} /></button>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); execCmd('justifyCenter'); }} style={{ flex: 1, padding: '5px', borderRadius: '6px', background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><AlignCenter style={{ width: '12px', height: '12px', color: '#334155' }} /></button>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); execCmd('justifyRight'); }} style={{ flex: 1, padding: '5px', borderRadius: '6px', background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><AlignRight style={{ width: '12px', height: '12px', color: '#334155' }} /></button>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); execCmd('justifyFull'); }} style={{ flex: 1, padding: '5px', borderRadius: '6px', background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><AlignJustify style={{ width: '12px', height: '12px', color: '#334155' }} /></button>
            </div>
          </div>

        </div>
        {/* END FIXED TOP */}

        {/* ── SCROLLABLE BOTTOM SECTION ── */}
        <div className="rkt-tools-panel-scroll">

          {/* Canvas Elements */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
            <span style={{ fontSize: '9px', fontWeight: 700, color: 'var(--ui-label)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Canvas Elements</span>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
              <button type="button" onClick={handleAddTextbox} className="canvas-element-btn"><Plus style={{ width: '11px', height: '11px' }} /> Add Textbox</button>
              <button type="button" onClick={() => { if (fileInputRef.current) fileInputRef.current.click(); }} className="canvas-element-btn primary"><ImageIcon style={{ width: '11px', height: '11px' }} /> Add Image</button>
              <button type="button" onClick={handleAddWebBox} className="canvas-element-btn" style={{ gridColumn: '1 / -1' }}><Globe2 style={{ width: '11px', height: '11px' }} /> Add Web Box</button>
              <button type="button" onClick={handleAdd3DBox} className="canvas-element-btn" style={{ gridColumn: '1 / -1' }}><Box style={{ width: '11px', height: '11px' }} /> Add 3D Box</button>
              <button type="button" onClick={handleAddPdfBox} className="canvas-element-btn" style={{ gridColumn: '1 / -1' }}><FileText style={{ width: '11px', height: '11px' }} /> Add PDF Box</button>
              <button type="button" onClick={() => handleAddChartBox('bar')} className="canvas-element-btn" style={{ gridColumn: '1 / -1' }}><BarChart2 style={{ width: '11px', height: '11px' }} /> Add Chart</button>
              <button type="button" onClick={handleAddCodeBox} className="canvas-element-btn" style={{ gridColumn: '1 / -1' }}><Code2 style={{ width: '11px', height: '11px' }} /> Add Code Box</button>
              <button type="button" onClick={handleAddChronoBox} className="canvas-element-btn" style={{ gridColumn: '1 / -1' }}><Clock style={{ width: '11px', height: '11px' }} /> Add Chrono Box</button>
              <button type="button" onClick={handleAddVideoBox} className="canvas-element-btn" style={{ gridColumn: '1 / -1' }}><VideoIcon style={{ width: '11px', height: '11px' }} /> Add Video Box</button>
              <button type="button" onClick={handleAddAudioBox} className="canvas-element-btn" style={{ gridColumn: '1 / -1' }}><MusicIcon style={{ width: '11px', height: '11px' }} /> Add Audio Box</button>
            </div>
            <div className="canvas-shapes-box">
              <span style={{ fontSize: '9px', fontWeight: 700, color: 'var(--ui-label)', textTransform: 'uppercase', letterSpacing: '0.1em', display: 'block', marginBottom: '5px' }}>Shapes</span>
              <div style={{ display: 'flex', gap: '4px' }}>
                <button type="button" onClick={() => handleAddShape('rectangle')} className="canvas-shape-btn" title="Rectangle"><Square /></button>
                <button type="button" onClick={() => handleAddShape('circle')} className="canvas-shape-btn" title="Circle"><Circle /></button>
                <button type="button" onClick={() => handleAddShape('triangle')} className="canvas-shape-btn" title="Triangle"><Triangle /></button>
                <button type="button" onClick={() => handleAddShape('arrow')} className="canvas-shape-btn" title="Arrow"><ArrowRight /></button>
              </div>
            </div>
          </div>

          {/* Tags */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ fontSize: '9px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Tags</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', padding: '7px', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: '9px', minHeight: '36px' }}>
              {tags.map((tag, idx) => (
                <span key={idx} style={{ display: 'flex', alignItems: 'center', gap: '3px', padding: '2px 7px', borderRadius: '20px', background: '#fff', color: '#475569', fontSize: '10px', fontFamily: 'monospace', border: '1px solid #e2e8f0' }}>
                  #{tag}
                  <button type="button" onClick={() => handleRemoveTag(idx)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}><X style={{ width: '9px', height: '9px', color: '#94a3b8' }} /></button>
                </span>
              ))}
              <input type="text" placeholder={tags.length === 0 ? '#tag, Enter' : ''} value={tagInput} onChange={(e) => setTagInput(e.target.value)} onKeyDown={handleAddTag} style={{ flex: 1, minWidth: '50px', background: 'transparent', border: 'none', outline: 'none', fontSize: '10px', fontFamily: 'monospace', color: '#475569' }} />
            </div>
          </div>

          {/* Graph Links */}
          {workspaceEntries.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <span style={{ fontSize: '9px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em', display: 'flex', alignItems: 'center', gap: '3px' }}>
                <Link2 style={{ width: '10px', height: '10px' }} /> Graph Links
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', maxHeight: '80px', overflowY: 'auto', padding: '6px', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: '9px' }}>
                {workspaceEntries.map((node) => {
                  const isLinked = selectedLinks.includes(node.id);
                  return (
                    <button key={node.id} type="button" onClick={() => handleToggleLink(node.id)} style={{ display: 'flex', alignItems: 'center', gap: '3px', padding: '3px 7px', borderRadius: '20px', border: `1px solid ${isLinked ? '#a5b4fc' : '#e2e8f0'}`, background: isLinked ? '#eef2ff' : '#fff', color: isLinked ? '#4338ca' : '#475569', fontSize: '10px', cursor: 'pointer' }}>
                      <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: `var(--color-${node.type})`, flexShrink: 0 }} />
                      <span dangerouslySetInnerHTML={{ __html: node.title.slice(0, 18) + (node.title.length > 18 ? '…' : '') }} />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

        </div>
        {/* END SCROLLABLE BOTTOM */}

      </div>
      {/* End Right Sidebar */}

      {/* Canvas Show fullscreen presentation */}
      {isCanvasShowOpen && (
        <div ref={canvasShowStageRef} className="canvas-show-overlay">
          <button
            type="button"
            className="canvas-show-close"
            onClick={closeCanvasShow}
            title="Exit Canvas Show (Esc)"
          >
            <X style={{ width: '18px', height: '18px' }} />
          </button>

          {/* Arrow-key hint bar */}
          <div className="canvas-show-hint-bar">
            <span>↑ Scroll Up</span>
            <span style={{ color: '#94a3b8' }}>|</span>
            <span>↓ Scroll Down</span>
            <span style={{ color: '#94a3b8' }}>|</span>
            <span>Esc to Exit</span>
          </div>

          <div
            className="spatial-canvas-board canvas-show-board"
            style={{
              width: '100%',
              minHeight: '100%',
              height: `${scrollableBoardHeight}px`
            }}
          >
            {elements.map(renderCanvasShowElement)}
          </div>
        </div>
      )}

      {/* Web Box Code Editor */}
      {editingWebBoxId && webBoxDraft && (
        <div className="webbox-editor-overlay">
          <div className="webbox-editor-card">
            <div className="webbox-editor-header">
              <div>
                <h3>Web Box Code</h3>
                <p>HTML, CSS, and JavaScript run inside this Web Box only.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingWebBoxId(null);
                  setWebBoxDraft(null);
                }}
                className="webbox-editor-close"
                title="Close"
              >
                <X style={{ width: '16px', height: '16px' }} />
              </button>
            </div>

            <div className="webbox-editor-grid">
              <label>
                <span>HTML</span>
                <textarea
                  value={webBoxDraft.html}
                  onChange={(e) => setWebBoxDraft(prev => ({ ...prev, html: e.target.value }))}
                  spellCheck={false}
                />
              </label>
              <label>
                <span>CSS</span>
                <textarea
                  value={webBoxDraft.css}
                  onChange={(e) => setWebBoxDraft(prev => ({ ...prev, css: e.target.value }))}
                  spellCheck={false}
                />
              </label>
              <label>
                <span>JS</span>
                <textarea
                  value={webBoxDraft.js}
                  onChange={(e) => setWebBoxDraft(prev => ({ ...prev, js: e.target.value }))}
                  spellCheck={false}
                />
              </label>
            </div>

            <div className="webbox-editor-actions">
              <button
                type="button"
                onClick={() => {
                  setEditingWebBoxId(null);
                  setWebBoxDraft(null);
                }}
              >
                Cancel
              </button>
              <button type="button" onClick={handleApplyWebBoxContent}>
                Apply to Web Box
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Visual Chart Builder Modal */}
      {editingChartId && (
        <ChartEditorModal
          initialData={elements.find(el => el.id === editingChartId)?.content}
          onSave={(formattedData) => {
            setElements(prev => {
              const next = prev.map(el => el.id === editingChartId ? { ...el, content: formattedData } : el);
              pushHistory(next);
              return next;
            });
            setEditingChartId(null);
          }}
          onClose={() => setEditingChartId(null)}
        />
      )}

      {/* Code Box Editor Modal */}
      {editingCodeBoxId && (
        <CodeBoxEditorModal
          initialContent={elements.find(el => el.id === editingCodeBoxId)?.content}
          onApply={(updatedContent) => {
            setElements(prev => {
              const next = prev.map(el => el.id === editingCodeBoxId ? { ...el, content: updatedContent } : el);
              pushHistory(next);
              return next;
            });
            setEditingCodeBoxId(null);
          }}
          onClose={() => setEditingCodeBoxId(null)}
        />
      )}

      {/* Glassmorphic context menu for elements & canvas right-click actions */}
      {contextMenu && (
        <div 
          className="canvas-context-menu"
          style={{ 
            left: `${contextMenu.x}px`, 
            top: `${contextMenu.y}px` 
          }}
        >
          {/* If right-clicked on an element */}
          {contextMenu.elementId ? (
            <>
              <button
                type="button"
                className="canvas-context-item"
                onClick={() => {
                  const el = elements.find(e => e.id === contextMenu.elementId);
                  if (el) setClipboard({ ...el });
                  setContextMenu(null);
                }}
              >
                📋 Copy
              </button>
              <button
                type="button"
                className="canvas-context-item"
                onClick={() => {
                  const el = elements.find(e => e.id === contextMenu.elementId);
                  if (el) {
                    setClipboard({ ...el });
                    handleDeleteElement(contextMenu.elementId);
                  }
                  setContextMenu(null);
                }}
              >
                ✂️ Cut
              </button>
              <button
                type="button"
                className={`canvas-context-item ${!clipboard ? 'opacity-40 cursor-not-allowed' : ''}`}
                onClick={() => {
                  if (!clipboard) return;
                  const pasteX = contextMenu.canvasX !== undefined ? contextMenu.canvasX : ((clipboard.x || 0) + 24);
                  const pasteY = contextMenu.canvasY !== undefined ? contextMenu.canvasY : ((clipboard.y || 0) + 24);
                  const newEl = {
                    ...clipboard,
                    id: `el-${Date.now()}`,
                    x: pasteX,
                    y: pasteY
                  };
                  setElements(prev => {
                    const next = [...prev, newEl];
                    pushHistory(next);
                    return next;
                  });
                  setActiveElementId(newEl.id);
                  setContextMenu(null);
                }}
              >
                📌 Paste
              </button>

              <div className="canvas-context-divider" />

              {/* Layer ordering */}
              <button
                type="button"
                className="canvas-context-item"
                onClick={() => { handleBringToFront(contextMenu.elementId); setContextMenu(null); }}
              >
                ⤊ Bring to Front
              </button>
              <button
                type="button"
                className="canvas-context-item"
                onClick={() => { handleBringForward(contextMenu.elementId); setContextMenu(null); }}
              >
                ▲ Bring Forward
              </button>
              <button
                type="button"
                className="canvas-context-item"
                onClick={() => { handleSendBackward(contextMenu.elementId); setContextMenu(null); }}
              >
                ▼ Send Backward
              </button>
              <button
                type="button"
                className="canvas-context-item"
                onClick={() => { handleSendToBack(contextMenu.elementId); setContextMenu(null); }}
              >
                ⤋ Send to Back
              </button>

              <div className="canvas-context-divider" />

              <button 
                type="button" 
                className="canvas-context-item canvas-context-item-danger"
                onClick={() => handleDeleteElement(contextMenu.elementId)}
              >
                <Trash2 className="w-3.5 h-3.5" style={{ display: 'inline' }} /> Delete
              </button>
            </>
          ) : (
            /* Right-clicked on empty canvas space */
            <>
              <button
                type="button"
                className={`canvas-context-item ${!clipboard ? 'opacity-40 cursor-not-allowed' : ''}`}
                onClick={() => {
                  if (!clipboard) return;
                  const newEl = {
                    ...clipboard,
                    id: `el-${Date.now()}`,
                    x: contextMenu.canvasX !== undefined ? contextMenu.canvasX : 100,
                    y: contextMenu.canvasY !== undefined ? contextMenu.canvasY : 100
                  };
                  setElements(prev => {
                    const next = [...prev, newEl];
                    pushHistory(next);
                    return next;
                  });
                  setActiveElementId(newEl.id);
                  setContextMenu(null);
                }}
              >
                📌 Paste {clipboard ? `(${clipboard.type.toUpperCase()})` : ''}
              </button>

              <div className="canvas-context-divider" />

              <button
                type="button"
                className="canvas-context-item"
                onClick={() => {
                  const newEl = {
                    id: `el-text-${Date.now()}`,
                    type: 'text',
                    content: 'New Text Box...',
                    x: contextMenu.canvasX || 100,
                    y: contextMenu.canvasY || 100,
                    w: 240,
                    h: 120,
                    rotation: 0
                  };
                  setElements(prev => {
                    const next = [...prev, newEl];
                    pushHistory(next);
                    return next;
                  });
                  setActiveElementId(newEl.id);
                  setContextMenu(null);
                }}
              >
                📝 Add Textbox
              </button>

              <button
                type="button"
                className="canvas-context-item"
                onClick={() => {
                  if (fileInputRef.current) fileInputRef.current.click();
                  setContextMenu(null);
                }}
              >
                🖼️ Upload Image
              </button>

              <button
                type="button"
                className="canvas-context-item"
                onClick={() => {
                  const newEl = {
                    id: `el-shape-${Date.now()}`,
                    type: 'shape',
                    shapeType: 'rectangle',
                    content: activeColor,
                    x: contextMenu.canvasX || 100,
                    y: contextMenu.canvasY || 100,
                    w: 120,
                    h: 120,
                    rotation: 0
                  };
                  setElements(prev => {
                    const next = [...prev, newEl];
                    pushHistory(next);
                    return next;
                  });
                  setActiveElementId(newEl.id);
                  setContextMenu(null);
                }}
              >
                ⬛ Add Rectangle
              </button>

              <button
                type="button"
                className="canvas-context-item"
                onClick={() => {
                  const newEl = {
                    id: `el-shape-${Date.now()}`,
                    type: 'shape',
                    shapeType: 'circle',
                    content: activeColor,
                    x: contextMenu.canvasX || 100,
                    y: contextMenu.canvasY || 100,
                    w: 120,
                    h: 120,
                    rotation: 0
                  };
                  setElements(prev => {
                    const next = [...prev, newEl];
                    pushHistory(next);
                    return next;
                  });
                  setActiveElementId(newEl.id);
                  setContextMenu(null);
                }}
              >
                ⚪ Add Circle
              </button>
            </>
          )}
        </div>
      )}

      {/* Premium Glass Loading Screen Modal */}
      {loadingModal.visible && (
        <div className="canvas-loading-modal-overlay">
          <div className="canvas-loading-modal-card">
            <div className="canvas-loading-modal-icon-wrapper">
              <Sparkles className="canvas-loading-modal-sparkle animate-spin-slow" />
              <div className="canvas-loading-modal-pulse-ring" />
            </div>

            <div className="canvas-loading-modal-text-group">
              <h3 className="canvas-loading-modal-title">{loadingModal.title}</h3>
              <p className="canvas-loading-modal-subtitle">{loadingModal.subtitle}</p>
            </div>

            <div className="canvas-loading-modal-progress-container">
              <div 
                className="canvas-loading-modal-progress-bar"
                style={{ width: `${loadingModal.progress}%` }}
              />
            </div>

            <div className="canvas-loading-modal-status">
              <span>Initializing Workspace</span>
              <span>{loadingModal.progress}%</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
