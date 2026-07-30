import React, { useEffect, useRef, useState, useMemo } from 'react';
import { forceSimulation, forceManyBody, forceLink, forceCenter, forceCollide } from 'd3-force';
import { 
  ZoomIn, ZoomOut, RefreshCw, Focus, Search, Sliders, X, 
  Eye, Filter, ArrowUpRight, CheckSquare, Square, Edit3, Pin, Trash2, ExternalLink,
  Link, Unlink, Plus, Edit2, Save, Tag
} from 'lucide-react';

// Safe rounded rectangle canvas drawing helper
const drawRoundRect = (ctx, x, y, width, height, radius) => {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, width, height, radius);
  } else {
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }
  ctx.fill();
};

export default function GraphView({ activeWorkspace, activeCharacter, entries, onSelectNode, onUpdateEntries, onDeleteEntry, onNavigateAiLobby, onNavigateEditor }) {
  const currentWorkspace = activeWorkspace || activeCharacter;
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const simulationRef = useRef(null);
  
  // Transform state (pan and zoom)
  const transformRef = useRef({ x: 0, y: 0, k: 1 });

  // Graph Data
  const [nodes, setNodes] = useState([]);
  const [links, setLinks] = useState([]);
  const [hoveredNode, setHoveredNode] = useState(null);
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [showInspectorCard, setShowInspectorCard] = useState(false);

  // Multi-Select Nodes Mode State
  const [isMultiSelect, setIsMultiSelect] = useState(false);
  const [selectedMultiNodeIds, setSelectedMultiNodeIds] = useState([]);

  // Batch Hashtag Classifier Modal State
  const [showBatchHashtagModal, setShowBatchHashtagModal] = useState(false);
  const [batchHashtagInput, setBatchHashtagInput] = useState('');

  // Right-Click Context Menu State (for Nodes & Links)
  const [contextMenu, setContextMenu] = useState(null); // { x, y, node }
  const [linkContextMenu, setLinkContextMenu] = useState(null); // { x, y, link, source, target }
  const [showConnectModal, setShowConnectModal] = useState(null); // node to connect from
  const [newHashtagInput, setNewHashtagInput] = useState('');

  // Edit Note Content Modal & Save Graph Confirmation States
  const [editingNode, setEditingNode] = useState(null);
  const [editContentTitle, setEditContentTitle] = useState('');
  const [editContentBody, setEditContentBody] = useState('');
  const [showSaveConfirmModal, setShowSaveConfirmModal] = useState(false);

  // User Removed Links Blacklist State (persisted in localStorage)
  const [removedLinks, setRemovedLinks] = useState(() => {
    try {
      const saved = localStorage.getItem('kinetic_removed_links');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  // Custom Tag-to-Tag Links State (persisted in localStorage)
  const [customTagLinks, setCustomTagLinks] = useState(() => {
    try {
      const saved = localStorage.getItem('kinetic_custom_tag_links');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const isLinkRemoved = (sId, tId) => {
    if (!removedLinks || removedLinks.length === 0) return false;
    return removedLinks.includes(`${sId}_${tId}`) || removedLinks.includes(`${tId}_${sId}`);
  };

  // Filters & Display Config
  const [searchQuery, setSearchQuery] = useState('');
  const [showTags, setShowTags] = useState(true);
  const [showOrphans, setShowOrphans] = useState(true);
  const [showDocumentLinks, setShowDocumentLinks] = useState(true);
  const [showCategoryLinks, setShowCategoryLinks] = useState(true);
  const [focusMode, setFocusMode] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [showLabels, setShowLabels] = useState('always'); 
  const [enableParticles, setEnableParticles] = useState(true);

  // Physics Tuning
  const [chargeStrength, setChargeStrength] = useState(-180);
  const [linkDistance, setLinkDistance] = useState(80);
  const [nodeScale, setNodeScale] = useState(1.2);

  // Drag and Panning states
  const dragNodeRef = useRef(null);
  const dragStartRef = useRef(null);
  const isDraggingNodeRef = useRef(false);
  const isPanningRef = useRef(false);
  const isMovedThresholdRef = useRef(false);

  // Synchronized refs for stable rendering loop
  const hoveredNodeRef = useRef(hoveredNode);
  hoveredNodeRef.current = hoveredNode;

  const selectedNodeIdRef = useRef(selectedNodeId);
  selectedNodeIdRef.current = selectedNodeId;

  const selectedMultiNodeIdsRef = useRef(selectedMultiNodeIds);
  selectedMultiNodeIdsRef.current = selectedMultiNodeIds;

  const searchQueryRef = useRef(searchQuery);
  searchQueryRef.current = searchQuery;

  const showLabelsRef = useRef(showLabels);
  showLabelsRef.current = showLabels;

  const enableParticlesRef = useRef(enableParticles);
  enableParticlesRef.current = enableParticles;

  // Inspector Card selected node details
  const activeSelectedNode = useMemo(() => {
    if (!selectedNodeId) return null;
    return nodes.find(n => n.id === selectedNodeId) || null;
  }, [selectedNodeId, nodes]);

  // Neighbor nodes for active selected node
  const selectedNodeNeighbors = useMemo(() => {
    if (!selectedNodeId) return [];
    const neighborSet = new Set();
    links.forEach(l => {
      const sId = typeof l.source === 'object' ? l.source.id : l.source;
      const tId = typeof l.target === 'object' ? l.target.id : l.target;
      if (sId === selectedNodeId) neighborSet.add(tId);
      if (tId === selectedNodeId) neighborSet.add(sId);
    });
    return nodes.filter(n => neighborSet.has(n.id) && n.id !== selectedNodeId);
  }, [selectedNodeId, links, nodes]);

  // List of all existing hashtags across entries
  const allExistingTags = useMemo(() => {
    const tagSet = new Set();
    entries.forEach(e => {
      (e.tags || []).forEach(t => tagSet.add(t));
    });
    return Array.from(tagSet);
  }, [entries]);

  // Apply a new or existing hashtag to all multi-selected nodes
  const handleApplyBatchHashtag = (customTag = null) => {
    const rawTag = customTag || batchHashtagInput;
    if (!rawTag || !rawTag.trim() || selectedMultiNodeIds.length === 0) return;
    const cleanTag = rawTag.toLowerCase().replace(/#/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    if (!cleanTag || !onUpdateEntries) return;

    const updatedEntries = entries.map(entry => {
      if (selectedMultiNodeIds.includes(entry.id)) {
        const currentTags = entry.tags || [];
        if (!currentTags.includes(cleanTag)) {
          return { ...entry, tags: [...currentTags, cleanTag] };
        }
      }
      return entry;
    });

    onUpdateEntries(updatedEntries);
    setBatchHashtagInput('');
    setShowBatchHashtagModal(false);

    if (simulationRef.current) {
      simulationRef.current.alpha(0.4).restart();
    }
  };

  // Multi-Select Helpers
  const handleToggleMultiSelectNode = (nodeId) => {
    setSelectedMultiNodeIds(prev => {
      if (prev.includes(nodeId)) {
        return prev.filter(id => id !== nodeId);
      } else {
        return [...prev, nodeId];
      }
    });
  };

  const handleSelectAllNodes = () => {
    const allEntryNodeIds = nodes.filter(n => n.type !== 'tag').map(n => n.id);
    setSelectedMultiNodeIds(allEntryNodeIds);
  };

  const handleClearMultiSelect = () => {
    setSelectedMultiNodeIds([]);
  };

  // Toggle Node Pinning
  const handleTogglePinNode = (node) => {
    if (node.fx != null) {
      node.fx = null;
      node.fy = null;
    } else {
      node.fx = node.x;
      node.fy = node.y;
    }
  };

  // Delete hashtag group across all connected notes
  const handleDeleteHashtagGroup = (tagToRemove) => {
    if (!tagToRemove || !onUpdateEntries) return;
    const cleanTag = tagToRemove.toLowerCase().replace(/#/g, '');
    const updatedEntries = entries.map(entry => {
      if (entry.tags && entry.tags.includes(cleanTag)) {
        return {
          ...entry,
          tags: entry.tags.filter(t => t !== cleanTag)
        };
      }
      return entry;
    });
    onUpdateEntries(updatedEntries);

    if (simulationRef.current) {
      simulationRef.current.alpha(0.4).restart();
    }
  };

  // Manual link removal
  const handleRemoveConnectionLink = (sourceId, targetId) => {
    const linkKey1 = `${sourceId}_${targetId}`;
    const linkKey2 = `${targetId}_${sourceId}`;
    const updatedRemoved = Array.from(new Set([...(removedLinks || []), linkKey1, linkKey2]));
    setRemovedLinks(updatedRemoved);
    localStorage.setItem('kinetic_removed_links', JSON.stringify(updatedRemoved));

    if (onUpdateEntries) {
      const updatedEntries = entries.map(entry => {
        if (entry.id === sourceId) {
          return { ...entry, links: (entry.links || []).filter(id => id !== targetId) };
        }
        if (entry.id === targetId) {
          return { ...entry, links: (entry.links || []).filter(id => id !== sourceId) };
        }
        return entry;
      });
      onUpdateEntries(updatedEntries);
    }

    setLinkContextMenu(null);

    if (simulationRef.current) {
      simulationRef.current.alpha(0.4).restart();
    }
  };

  // Universal link creation across ALL node types (Notes & Hashtags)
  const handleCreateConnectionLink = (sourceId, targetId) => {
    if (!sourceId || !targetId || sourceId === targetId) return;

    const linkKey1 = `${sourceId}_${targetId}`;
    const linkKey2 = `${targetId}_${sourceId}`;
    const updatedRemoved = (removedLinks || []).filter(k => k !== linkKey1 && k !== linkKey2);
    setRemovedLinks(updatedRemoved);
    localStorage.setItem('kinetic_removed_links', JSON.stringify(updatedRemoved));

    const sourceNode = nodes.find(n => n.id === sourceId);
    const targetNode = nodes.find(n => n.id === targetId);

    const isSourceTag = sourceNode && sourceNode.type === 'tag';
    const isTargetTag = targetNode && targetNode.type === 'tag';

    if (isSourceTag && isTargetTag) {
      const tag1 = sourceNode.tags ? sourceNode.tags[0] : sourceNode.title.replace('#', '');
      const tag2 = targetNode.tags ? targetNode.tags[0] : targetNode.title.replace('#', '');
      const tagPair = `${tag1}_${tag2}`;
      const updatedTagLinks = Array.from(new Set([...(customTagLinks || []), tagPair]));
      setCustomTagLinks(updatedTagLinks);
      localStorage.setItem('kinetic_custom_tag_links', JSON.stringify(updatedTagLinks));
    } else if (!isSourceTag && isTargetTag) {
      const tagToAdd = targetNode.tags ? targetNode.tags[0] : targetNode.title.replace('#', '');
      if (onUpdateEntries && tagToAdd) {
        const updatedEntries = entries.map(entry => {
          if (entry.id === sourceId) {
            const currentTags = entry.tags || [];
            if (!currentTags.includes(tagToAdd)) {
              return { ...entry, tags: [...currentTags, tagToAdd] };
            }
          }
          return entry;
        });
        onUpdateEntries(updatedEntries);
      }
    } else if (isSourceTag && !isTargetTag) {
      const tagToAdd = sourceNode.tags ? sourceNode.tags[0] : sourceNode.title.replace('#', '');
      if (onUpdateEntries && tagToAdd) {
        const updatedEntries = entries.map(entry => {
          if (entry.id === targetId) {
            const currentTags = entry.tags || [];
            if (!currentTags.includes(tagToAdd)) {
              return { ...entry, tags: [...currentTags, tagToAdd] };
            }
          }
          return entry;
        });
        onUpdateEntries(updatedEntries);
      }
    } else {
      if (onUpdateEntries) {
        const updatedEntries = entries.map(entry => {
          if (entry.id === sourceId) {
            const currentLinks = entry.links || [];
            if (!currentLinks.includes(targetId)) {
              return { ...entry, links: [...currentLinks, targetId] };
            }
          }
          return entry;
        });
        onUpdateEntries(updatedEntries);
      }
    }

    setShowConnectModal(null);

    if (simulationRef.current) {
      simulationRef.current.alpha(0.4).restart();
    }
  };

  // Extract clean text from .rkt content structure
  const getNoteTextContent = (contentStr) => {
    if (!contentStr) return '';
    const str = String(contentStr).trim();
    if (str.startsWith('[') || str.startsWith('{')) {
      try {
        const parsed = JSON.parse(str);
        if (Array.isArray(parsed)) {
          const textParts = parsed
            .map(el => typeof el === 'string' ? el : el && el.content ? String(el.content) : '')
            .map(t => t.replace(/<[^>]*>/g, ' ').trim())
            .filter(t => t.length > 0);
          if (textParts.length > 0) return textParts.join('\n');
        }
      } catch (e) {}
    }
    return str.replace(/<[^>]*>/g, ' ').trim();
  };

  // Save modified note title and file metadata
  const handleSaveNodeContent = () => {
    if (!editingNode || !onUpdateEntries) return;

    const cleanTitle = (editContentTitle || editingNode.title || 'note').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    const rktFileName = `${cleanTitle || 'note'}.rkt`;

    const updatedEntries = entries.map(e => {
      if (e.id === editingNode.id) {
        return {
          ...e,
          title: editContentTitle.trim() || e.title,
          fileName: rktFileName,
          format: 'rkt'
        };
      }
      return e;
    });

    onUpdateEntries(updatedEntries);
    setEditingNode(null);
  };

  const [graphSavedToast, setGraphSavedToast] = useState(false);

  // Save current Mental Graph node positions to localStorage & sync
  const handleSaveGraphPositions = () => {
    try {
      const positions = nodes.map(n => ({
        id: n.id,
        fx: n.fx !== undefined && n.fx !== null ? n.fx : n.x,
        fy: n.fy !== undefined && n.fy !== null ? n.fy : n.y,
        x: n.x,
        y: n.y
      }));
      localStorage.setItem('kinetic_graph_positions', JSON.stringify(positions));
      setGraphSavedToast(true);
      setTimeout(() => setGraphSavedToast(false), 2500);
    } catch (e) {
      console.warn('Could not save graph positions:', e);
    }
  };

  // Add Hashtag to Note (creating/joining a Hashtag Group)
  const handleCreateHashtag = (entryId, rawTag) => {
    if (!rawTag || !rawTag.trim()) return;
    const cleanTag = rawTag.toLowerCase().replace(/#/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    if (!cleanTag) return;

    if (onUpdateEntries) {
      const updatedEntries = entries.map(entry => {
        if (entry.id === entryId) {
          const current = entry.tags || [];
          if (!current.includes(cleanTag)) {
            return { ...entry, tags: [...current, cleanTag] };
          }
        }
        return entry;
      });
      onUpdateEntries(updatedEntries);
    }
    setNewHashtagInput('');
  };

  // Edit / Rename Hashtag Group across all connected notes
  const handleEditHashtag = (oldTag) => {
    const userInput = window.prompt(`Rename hashtag #${oldTag} to:`, oldTag);
    if (!userInput) return;
    const newTag = userInput.toLowerCase().replace(/#/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    if (!newTag || newTag === oldTag) return;

    if (onUpdateEntries) {
      const updatedEntries = entries.map(entry => {
        if (entry.tags && entry.tags.includes(oldTag)) {
          return {
            ...entry,
            tags: entry.tags.map(t => t === oldTag ? newTag : t)
          };
        }
        return entry;
      });
      onUpdateEntries(updatedEntries);
    }
  };

  // Build Graph Nodes & Links
  useEffect(() => {
    const charEntries = entries.filter(e => (e.workspaceId || e.characterId) === currentWorkspace?.id);
    
    // Saved positions map
    let savedPositionsMap = new Map();
    try {
      const saved = localStorage.getItem('kinetic_graph_positions');
      if (saved) savedPositionsMap = new Map(JSON.parse(saved).map(p => [p.id, p]));
    } catch (err) {}

    // Degree centrality map
    const degreeMap = new Map();
    charEntries.forEach(e => degreeMap.set(e.id, 0));

    charEntries.forEach(e => {
      if (e.links) {
        e.links.forEach(targetId => {
          if (degreeMap.has(targetId)) {
            degreeMap.set(e.id, (degreeMap.get(e.id) || 0) + 1);
            degreeMap.set(targetId, (degreeMap.get(targetId) || 0) + 1);
          }
        });
      }
    });

    // Create Entry Nodes
    let graphNodes = charEntries.map(e => {
      const degree = degreeMap.get(e.id) || 0;
      const baseRadius = e.type === 'journal' ? 9 : e.type === 'idea' ? 8 : e.type === 'gratitude' ? 7 : 7;
      const savedPos = savedPositionsMap.get(e.id);

      return {
        id: e.id,
        type: e.type,
        title: e.title || 'Untitled Note',
        tags: e.tags || [],
        degree: degree,
        radius: Math.min(24, baseRadius + degree * 2.5),
        createdAt: e.createdAt,
        content: e.content,
        fx: savedPos ? savedPos.fx : null,
        fy: savedPos ? savedPos.fy : null
      };
    });

    // Create Tag Group Nodes (#hashtag)
    const tagMap = new Map();
    if (showTags) {
      charEntries.forEach(e => {
        (e.tags || []).forEach(tag => {
          tagMap.set(tag, (tagMap.get(tag) || 0) + 1);
        });
      });
    }

    const tagNodesList = Array.from(tagMap.entries()).map(([tag, count]) => ({
      id: `tag-${tag}`,
      type: 'tag',
      title: `#${tag}`,
      tags: [tag],
      degree: count,
      radius: Math.min(18, 7 + count * 2.2),
      fx: null,
      fy: null
    }));

    graphNodes = [...graphNodes, ...tagNodesList];

    // Links Creation
    const graphLinks = [];
    
    // 1. Explicit document-to-document links
    if (showDocumentLinks) {
      charEntries.forEach(e => {
        if (e.links) {
          e.links.forEach(targetId => {
            if (charEntries.some(t => t.id === targetId) && !isLinkRemoved(e.id, targetId)) {
              graphLinks.push({
                source: e.id,
                target: targetId,
                type: 'document-link'
              });
            }
          });
        }
      });
    }

    // 2. Hashtag Group Links (Note -> #hashtag)
    if (showTags) {
      charEntries.forEach(e => {
        (e.tags || []).forEach(tag => {
          const tagNodeId = `tag-${tag}`;
          if (!isLinkRemoved(e.id, tagNodeId)) {
            graphLinks.push({
              source: e.id,
              target: tagNodeId,
              type: 'tag-link'
            });
          }
        });
      });
    }

    // 3. Category Connection Lines between same types
    if (showCategoryLinks) {
      const typeMap = new Map();
      charEntries.forEach(e => {
        if (!typeMap.has(e.type)) typeMap.set(e.type, []);
        typeMap.get(e.type).push(e.id);
      });

      typeMap.forEach((ids) => {
        for (let i = 0; i < ids.length - 1; i++) {
          const sId = ids[i];
          const tId = ids[i + 1];
          if (!isLinkRemoved(sId, tId)) {
            const exists = graphLinks.some(l => 
              (l.source === sId && l.target === tId) || 
              (l.source === tId && l.target === sId)
            );
            if (!exists) {
              graphLinks.push({
                source: sId,
                target: tId,
                type: 'category-link'
              });
            }
          }
        }
      });
    }

    // 4. Custom Tag-to-Tag Links
    if (customTagLinks && customTagLinks.length > 0) {
      customTagLinks.forEach(pair => {
        const [t1, t2] = pair.split('_');
        const sId = `tag-${t1}`;
        const tId = `tag-${t2}`;
        if (!isLinkRemoved(sId, tId)) {
          graphLinks.push({
            source: sId,
            target: tId,
            type: 'tag-link'
          });
        }
      });
    }

    // Filter Orphans
    if (!showOrphans) {
      const connectedNodeIds = new Set();
      graphLinks.forEach(l => {
        connectedNodeIds.add(typeof l.source === 'object' ? l.source.id : l.source);
        connectedNodeIds.add(typeof l.target === 'object' ? l.target.id : l.target);
      });
      graphNodes = graphNodes.filter(n => connectedNodeIds.has(n.id));
    }

    // Focus Mode Subgraph Filter
    if (focusMode && selectedNodeId) {
      const neighborIds = new Set([selectedNodeId]);
      graphLinks.forEach(link => {
        const sId = typeof link.source === 'object' ? link.source.id : link.source;
        const tId = typeof link.target === 'object' ? link.target.id : link.target;
        if (sId === selectedNodeId) neighborIds.add(tId);
        if (tId === selectedNodeId) neighborIds.add(sId);
      });

      graphNodes = graphNodes.filter(n => neighborIds.has(n.id));
    }

    setNodes(graphNodes);
    setLinks(graphLinks);
  }, [entries, activeCharacter.id, showTags, showOrphans, showDocumentLinks, showCategoryLinks, removedLinks, customTagLinks, focusMode, selectedNodeId]);

  // Stable Force Simulation & Canvas Render Animation Loop
  useEffect(() => {
    if (nodes.length === 0) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = canvas.width;
    const height = canvas.height;

    // Retain previous node positions
    const prevNodeMap = new Map(simulationRef.current ? simulationRef.current.nodes().map(n => [n.id, n]) : []);
    const updatedNodes = nodes.map(n => {
      const prev = prevNodeMap.get(n.id);
      if (prev) {
        n.x = prev.x;
        n.y = prev.y;
        n.vx = prev.vx;
        n.vy = prev.vy;
      } else {
        n.x = width / 2 + (Math.random() - 0.5) * 160;
        n.y = height / 2 + (Math.random() - 0.5) * 160;
      }
      return n;
    });

    const sim = forceSimulation(updatedNodes)
      .force('charge', forceManyBody().strength(chargeStrength))
      .force('link', forceLink(links).id(d => d.id).distance(d => d.type === 'tag-link' ? linkDistance * 0.75 : linkDistance))
      .force('center', forceCenter(width / 2, height / 2))
      .force('collide', forceCollide().radius(d => (d.radius * nodeScale) + 12))
      .velocityDecay(0.35);

    simulationRef.current = sim;

    let animationFrameId;
    let particleOffset = 0;

    const render = () => {
      const ctx = canvas.getContext('2d');
      const themeStyles = getComputedStyle(containerRef.current || document.documentElement);
      const graphBg = themeStyles.getPropertyValue('--graph-bg').trim() || '#0b0f19';
      const graphGrid = themeStyles.getPropertyValue('--graph-grid').trim() || 'rgba(255, 255, 255, 0.04)';
      const graphPanel = themeStyles.getPropertyValue('--graph-panel').trim() || 'rgba(15, 23, 42, 0.85)';
      const graphPanelText = themeStyles.getPropertyValue('--graph-panel-text').trim() || '#f1f5f9';
      const graphMuted = themeStyles.getPropertyValue('--graph-muted').trim() || '#94a3b8';
      const graphBorder = themeStyles.getPropertyValue('--graph-border').trim() || 'rgba(255, 255, 255, 0.3)';
      const graphDimmedNode = themeStyles.getPropertyValue('--graph-dimmed-node').trim() || 'rgba(30, 41, 59, 0.25)';
      const graphDimmedLink = themeStyles.getPropertyValue('--graph-dimmed-link').trim() || 'rgba(255, 255, 255, 0.03)';
      ctx.clearRect(0, 0, width, height);

      // Theme-aware graph background
      ctx.fillStyle = graphBg;
      ctx.fillRect(0, 0, width, height);

      const t = transformRef.current;

      // Draw dot matrix grid
      ctx.save();
      ctx.translate(t.x % (24 * t.k), t.y % (24 * t.k));
      ctx.fillStyle = graphGrid;
      const dotSpacing = 24 * t.k;
      for (let x = 0; x < width; x += dotSpacing) {
        for (let y = 0; y < height; y += dotSpacing) {
          ctx.beginPath();
          ctx.arc(x, y, 1 * Math.min(1.5, t.k), 0, 2 * Math.PI);
          ctx.fill();
        }
      }
      ctx.restore();

      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.scale(t.k, t.k);

      // Live Interaction State Reads via Refs
      const currentHoveredNode = hoveredNodeRef.current;
      const currentSelectedNodeId = selectedNodeIdRef.current;
      const currentSelectedMultiNodeIds = selectedMultiNodeIdsRef.current;
      const currentSearchQuery = searchQueryRef.current.trim().toLowerCase();
      const currentShowLabels = showLabelsRef.current;
      const currentEnableParticles = enableParticlesRef.current;

      // Query filter matching set
      const matchingNodeIds = new Set();
      if (currentSearchQuery) {
        updatedNodes.forEach(n => {
          if (
            n.title.toLowerCase().includes(currentSearchQuery) || 
            n.tags.some(tag => tag.toLowerCase().includes(currentSearchQuery))
          ) {
            matchingNodeIds.add(n.id);
          }
        });
      }

      // Build active highlighted connected node set
      const activeHighlightId = currentHoveredNode ? currentHoveredNode.id : currentSelectedNodeId;
      const connectedNeighbors = new Set();
      if (activeHighlightId) {
        connectedNeighbors.add(activeHighlightId);
        links.forEach(l => {
          const sId = typeof l.source === 'object' ? l.source.id : l.source;
          const tId = typeof l.target === 'object' ? l.target.id : l.target;
          if (sId === activeHighlightId) connectedNeighbors.add(tId);
          if (tId === activeHighlightId) connectedNeighbors.add(sId);
        });
      }

      // 1. Draw Links
      links.forEach(link => {
        const source = link.source;
        const target = link.target;
        if (!source.x || !target.x) return;

        const isConnectedToHighlight = activeHighlightId && 
          (source.id === activeHighlightId || target.id === activeHighlightId);
        const isDimmed = activeHighlightId && !isConnectedToHighlight;

        ctx.beginPath();
        ctx.moveTo(source.x, source.y);
        ctx.lineTo(target.x, target.y);

        if (link.type === 'tag-link') {
          ctx.strokeStyle = isConnectedToHighlight 
            ? '#c084fc' 
            : isDimmed ? graphDimmedLink : 'rgba(192, 132, 252, 0.65)';
          ctx.lineWidth = isConnectedToHighlight ? 2.5 : 1.6;
          ctx.setLineDash([4, 4]);
        } else if (link.type === 'category-link') {
          ctx.strokeStyle = isConnectedToHighlight 
            ? '#34d399' 
            : isDimmed ? graphDimmedLink : 'rgba(52, 211, 153, 0.5)';
          ctx.lineWidth = isConnectedToHighlight ? 2 : 1.4;
          ctx.setLineDash([3, 3]);
        } else {
          ctx.strokeStyle = isConnectedToHighlight 
            ? '#818cf8' 
            : isDimmed ? graphDimmedLink : 'rgba(129, 140, 248, 0.65)';
          ctx.lineWidth = isConnectedToHighlight ? 2.8 : 1.8;
          ctx.setLineDash([]);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Animated Kinetic Flow Particles
        if (currentEnableParticles && !isDimmed) {
          const progress = (particleOffset % 100) / 100;
          const px = source.x + (target.x - source.x) * progress;
          const py = source.y + (target.y - source.y) * progress;

          ctx.beginPath();
          ctx.arc(px, py, 2, 0, 2 * Math.PI);
          ctx.fillStyle = isConnectedToHighlight ? '#a5b4fc' : 'rgba(165, 180, 252, 0.6)';
          ctx.shadowColor = '#818cf8';
          ctx.shadowBlur = 6;
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      });

      // 2. Draw Nodes
      updatedNodes.forEach(node => {
        if (!node.x) return;

        const isHovered = currentHoveredNode && currentHoveredNode.id === node.id;
        const isSelected = currentSelectedNodeId === node.id;
        const isMultiSelected = currentSelectedMultiNodeIds.includes(node.id);
        const isMatch = matchingNodeIds.has(node.id);
        const isConnectedNeighbor = activeHighlightId && connectedNeighbors.has(node.id);
        const isDimmed = (activeHighlightId && !isConnectedNeighbor) || (currentSearchQuery && !isMatch);

        const currentRadius = node.radius * nodeScale;

        // Node Color Schemes
        let mainColor = '#94a3b8';
        let glowColor = 'rgba(148, 163, 184, 0.5)';

        if (node.type === 'journal') {
          mainColor = '#10b981';
          glowColor = 'rgba(16, 185, 129, 0.6)';
        } else if (node.type === 'idea') {
          mainColor = '#f59e0b';
          glowColor = 'rgba(245, 158, 11, 0.6)';
        } else if (node.type === 'gratitude') {
          mainColor = '#f43f5e';
          glowColor = 'rgba(244, 63, 94, 0.6)';
        } else if (node.type === 'affirmation') {
          mainColor = '#06b6d4';
          glowColor = 'rgba(6, 182, 212, 0.6)';
        } else if (node.type === 'tag') {
          mainColor = '#a855f7';
          glowColor = 'rgba(168, 85, 247, 0.6)';
        }

        if (isMatch) {
          mainColor = '#fbbf24';
          glowColor = 'rgba(251, 191, 36, 0.8)';
        }

        if (isMultiSelected) {
          glowColor = 'rgba(6, 182, 212, 0.85)';
        }

        // Draw Node Outer Glow Halo
        if ((isHovered || isSelected || isMultiSelected || isMatch) && !isDimmed) {
          ctx.beginPath();
          ctx.arc(node.x, node.y, currentRadius + (isHovered || isMultiSelected ? 8 : 5), 0, 2 * Math.PI);
          ctx.fillStyle = glowColor;
          ctx.fill();
        }

        // Core Node Circle
        ctx.beginPath();
        ctx.arc(node.x, node.y, currentRadius, 0, 2 * Math.PI);
        ctx.fillStyle = isDimmed ? graphDimmedNode : mainColor;
        ctx.fill();

        // Node Border Ring
        ctx.beginPath();
        ctx.arc(node.x, node.y, currentRadius, 0, 2 * Math.PI);
        ctx.strokeStyle = isMultiSelected 
          ? '#22d3ee' 
          : isDimmed 
          ? graphDimmedLink
          : (isSelected || isHovered) ? graphPanelText : graphBorder;
        ctx.lineWidth = isMultiSelected ? 3 : isSelected ? 2.5 : 1;
        ctx.stroke();

        // Label Rendering
        const shouldShowLabel = 
          (currentShowLabels === 'always') || 
          (currentShowLabels === 'hover' && (isHovered || isSelected || isMultiSelected || isConnectedNeighbor)) ||
          isMatch;

        if (shouldShowLabel && !isDimmed) {
          ctx.font = node.type === 'tag' ? '700 10px JetBrains Mono' : '600 11px Plus Jakarta Sans';
          const labelText = node.title.length > 22 ? node.title.slice(0, 22) + '...' : node.title;
          const textMetrics = ctx.measureText(labelText);
          const labelY = node.y - currentRadius - 8;

          ctx.fillStyle = isMultiSelected ? 'rgba(8, 145, 178, 0.9)' : graphPanel;
          drawRoundRect(
            ctx,
            node.x - textMetrics.width / 2 - 5, 
            labelY - 11, 
            textMetrics.width + 10, 
            15, 
            4
          );

          ctx.fillStyle = isMultiSelected ? '#ffffff' : isMatch ? '#fbbf24' : node.type === 'tag' ? '#c084fc' : graphPanelText;
          ctx.textAlign = 'center';
          ctx.fillText(labelText, node.x, labelY);
        }
      });

      ctx.restore();

      particleOffset += 0.8;
      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      sim.stop();
    };
  }, [nodes, links, chargeStrength, linkDistance, nodeScale]);

  // Handle Canvas Resize
  useEffect(() => {
    const handleResize = () => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;

      canvas.width = container.clientWidth;
      canvas.height = container.clientHeight;

      if (simulationRef.current) {
        simulationRef.current.force('center', forceCenter(canvas.width / 2, canvas.height / 2));
        simulationRef.current.alpha(0.3).restart();
      }
    };

    const observer = new ResizeObserver(handleResize);
    if (containerRef.current) observer.observe(containerRef.current);
    handleResize();

    return () => observer.disconnect();
  }, []);

  // Map mouse coordinates to Canvas coordinates
  const getCanvasCoords = (clientX, clientY) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    
    const t = transformRef.current;
    return {
      x: (x - t.x) / t.k,
      y: (y - t.y) / t.k
    };
  };

  const findNodeAt = (coords) => {
    for (let i = nodes.length - 1; i >= 0; i--) {
      const node = nodes[i];
      const radius = (node.radius * nodeScale) + 8;
      const dist = Math.hypot(node.x - coords.x, node.y - coords.y);
      if (dist <= radius) return node;
    }
    return null;
  };

  // Distance from point to line segment
  const distToSegment = (px, py, x1, y1, x2, y2) => {
    const l2 = (x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1);
    if (l2 === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
  };

  // Find connection link line at canvas coords
  const findLinkAt = (coords) => {
    const hitRadius = Math.max(14, 22 / transformRef.current.k);
    for (let i = links.length - 1; i >= 0; i--) {
      const l = links[i];
      const s = typeof l.source === 'object' ? l.source : nodes.find(n => n.id === l.source);
      const t = typeof l.target === 'object' ? l.target : nodes.find(n => n.id === l.target);
      if (s && t && s.x !== undefined && t.x !== undefined) {
        const dist = distToSegment(coords.x, coords.y, s.x, s.y, t.x, t.y);
        if (dist <= hitRadius) {
          return { link: l, source: s, target: t };
        }
      }
    }
    return null;
  };

  // Zoom Controls
  const zoom = (factor) => {
    const canvas = canvasRef.current;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    
    const t = transformRef.current;
    const nextK = Math.max(0.15, Math.min(4.5, t.k * factor));
    const nextX = cx - (cx - t.x) * (nextK / t.k);
    const nextY = cy - (cy - t.y) * (nextK / t.k);

    transformRef.current = { x: nextX, y: nextY, k: nextK };
  };

  const resetView = () => {
    transformRef.current = { x: 0, y: 0, k: 1 };
    if (simulationRef.current) {
      simulationRef.current.alpha(0.4).restart();
    }
  };

  // Right-Click Context Menu Handler on Graph Nodes & Links
  const handleCanvasContextMenu = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const coords = getCanvasCoords(e.clientX, e.clientY);
    const targetNode = findNodeAt(coords);

    if (targetNode) {
      setLinkContextMenu(null);
      setContextMenu({
        x: e.clientX,
        y: e.clientY,
        node: targetNode
      });
      return;
    }

    const targetLinkObj = findLinkAt(coords);
    if (targetLinkObj) {
      setContextMenu(null);
      setLinkContextMenu({
        x: e.clientX,
        y: e.clientY,
        ...targetLinkObj
      });
      return;
    }

    setContextMenu(null);
    setLinkContextMenu(null);
  };

  // Pointer & Drag Handlers
  const handlePointerDown = (clientX, clientY, button = 0) => {
    if (button === 0) {
      if (contextMenu) setContextMenu(null);
      if (linkContextMenu) setLinkContextMenu(null);
    }
    const coords = getCanvasCoords(clientX, clientY);
    const targetNode = findNodeAt(coords);

    isMovedThresholdRef.current = false;

    if (targetNode) {
      isDraggingNodeRef.current = true;
      isPanningRef.current = false;
      dragNodeRef.current = targetNode;
      targetNode.fx = targetNode.x;
      targetNode.fy = targetNode.y;
      
      if (simulationRef.current) {
        simulationRef.current.alphaTarget(0.3).restart();
      }
    } else {
      isDraggingNodeRef.current = false;
      isPanningRef.current = true;
      dragStartRef.current = { 
        startX: clientX, 
        startY: clientY, 
        initialX: transformRef.current.x, 
        initialY: transformRef.current.y 
      };
      dragNodeRef.current = null;
    }
  };

  const handlePointerMove = (clientX, clientY) => {
    const coords = getCanvasCoords(clientX, clientY);
    
    if (isDraggingNodeRef.current && dragNodeRef.current) {
      isMovedThresholdRef.current = true;
      dragNodeRef.current.fx = coords.x;
      dragNodeRef.current.fy = coords.y;
    } else if (isPanningRef.current && dragStartRef.current) {
      const dx = clientX - dragStartRef.current.startX;
      const dy = clientY - dragStartRef.current.startY;
      if (Math.hypot(dx, dy) > 3) {
        isMovedThresholdRef.current = true;
        transformRef.current = { 
          ...transformRef.current, 
          x: dragStartRef.current.initialX + dx, 
          y: dragStartRef.current.initialY + dy 
        };
      }
    }

    const hoverTarget = findNodeAt(coords);
    if (hoverTarget !== hoveredNode) {
      setHoveredNode(hoverTarget);
    }
  };

  const handlePointerUp = () => {
    if (dragNodeRef.current) {
      // Keep dragged position pinned and sync to storage
      dragNodeRef.current.fx = dragNodeRef.current.x;
      dragNodeRef.current.fy = dragNodeRef.current.y;
      handleSaveGraphPositions();
      dragNodeRef.current = null;
      if (simulationRef.current) {
        simulationRef.current.alphaTarget(0);
      }
    }
    isDraggingNodeRef.current = false;
    isPanningRef.current = false;
    dragStartRef.current = null;
  };

  const handlePointerClick = (clientX, clientY) => {
    if (isMovedThresholdRef.current) return;
    const coords = getCanvasCoords(clientX, clientY);
    const clickedNode = findNodeAt(coords);

    if (clickedNode) {
      if (isMultiSelect && clickedNode.type !== 'tag') {
        handleToggleMultiSelectNode(clickedNode.id);
      } else {
        setSelectedNodeId(clickedNode.id);
      }
    } else {
      if (!isMultiSelect) {
        setSelectedNodeId(null);
      }
    }
  };

  // Global window mouseup & mousemove safety listener
  useEffect(() => {
    const handleGlobalMouseMove = (e) => {
      if (isPanningRef.current || isDraggingNodeRef.current) {
        handlePointerMove(e.clientX, e.clientY);
      }
    };

    const handleGlobalMouseUp = () => {
      if (isPanningRef.current || isDraggingNodeRef.current) {
        handlePointerUp();
      }
    };

    window.addEventListener('mousemove', handleGlobalMouseMove);
    window.addEventListener('mouseup', handleGlobalMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleGlobalMouseMove);
      window.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, [hoveredNode, nodes]);

  return (
    <div ref={containerRef} className="graph-view-container">
      
      {/* Top Bar with Live Search, Multi-Select Mode & Hashtag Filters */}
      <div className="graph-top-bar">
        
        {/* Search Query Bar */}
        <div className="graph-search-bar">
          <Search style={{ width: '16px', height: '16px', color: '#818cf8', flexShrink: 0 }} />
          <input
            type="text"
            placeholder="Search notes or #hashtags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button 
              type="button"
              onClick={() => setSearchQuery('')}
              style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', display: 'flex' }}
            >
              <X style={{ width: '14px', height: '14px' }} />
            </button>
          )}
        </div>

        {/* Stats & Multi-Select Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', pointerEvents: 'auto' }}>
          
          {/* Multi-Select Nodes Mode Toggle */}
          <button
            type="button"
            onClick={() => setIsMultiSelect(!isMultiSelect)}
            className={`graph-controls-toggle-btn ${isMultiSelect ? 'active' : ''}`}
            title="Multi-select graph nodes"
          >
            {isMultiSelect ? <CheckSquare style={{ width: '14px', height: '14px' }} /> : <Square style={{ width: '14px', height: '14px' }} />}
            <span>Multi-Select ({selectedMultiNodeIds.length})</span>
          </button>

          {/* Explicit Save & Sync Graph Button */}
          <button
            type="button"
            onClick={handleSaveGraphPositions}
            className="graph-controls-toggle-btn"
            style={{ color: '#34d399', border: '1px solid rgba(52,211,153,0.3)', background: 'rgba(52,211,153,0.12)' }}
            title="Save and synchronize node positions across sessions"
          >
            <Save style={{ width: '14px', height: '14px' }} />
            <span>Save & Sync Graph</span>
          </button>

          {/* Quick Select All / Clear Selection Controls */}
          {isMultiSelect && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <button
                type="button"
                onClick={handleSelectAllNodes}
                className="graph-controls-toggle-btn"
                style={{ padding: '6px 10px', fontSize: '11px' }}
                title="Select all note nodes"
              >
                Select All
              </button>
              {selectedMultiNodeIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearMultiSelect}
                  className="graph-controls-toggle-btn"
                  style={{ padding: '6px 10px', fontSize: '11px', color: '#f43f5e' }}
                  title="Clear selected nodes"
                >
                  Clear
                </button>
              )}
            </div>
          )}

          {/* Group Selected Nodes under Hashtag Classifier Trigger */}
          {selectedMultiNodeIds.length > 0 && (
            <button
              type="button"
              onClick={() => setShowBatchHashtagModal(true)}
              className="nvidia-nim-btn"
              title="Group selected nodes under a new or existing hashtag"
            >
              <Tag style={{ width: '15px', height: '15px' }} />
              <span>Group {selectedMultiNodeIds.length} Nodes Under Hashtag...</span>
            </button>
          )}

          <div className="graph-stats-badge">
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#f8fafc' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#6366f1' }} />
              {nodes.length} Nodes
            </span>
            <span style={{ color: '#475569' }}>|</span>
            <span style={{ color: '#f8fafc' }}>
              {links.length} Connections
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowControls(!showControls)}
            className={`graph-controls-toggle-btn ${showControls ? 'active' : ''}`}
          >
            <Sliders style={{ width: '14px', height: '14px' }} />
            <span>Graph Filters</span>
          </button>
        </div>
      </div>

      {/* Right-Click Context Menu Overlay for Graph Nodes */}
      {contextMenu && (
        <div 
          className="graph-context-menu"
          style={{
            position: 'fixed',
            left: `${Math.min(window.innerWidth - 230, contextMenu.x)}px`,
            top: `${Math.min(window.innerHeight - 260, contextMenu.y)}px`,
            zIndex: 200
          }}
        >
          <div className="graph-context-menu-header">
            <span style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              flexShrink: 0,
              background: contextMenu.node.type === 'journal' ? '#10b981' :
                          contextMenu.node.type === 'idea' ? '#f59e0b' :
                          contextMenu.node.type === 'gratitude' ? '#f43f5e' :
                          contextMenu.node.type === 'affirmation' ? '#06b6d4' : '#a855f7'
            }} />
            <span>{contextMenu.node.title}</span>
          </div>

          <button type="button" onClick={() => { 
            setSelectedNodeId(contextMenu.node.id); 
            setShowInspectorCard(true); 
            setContextMenu(null); 
          }}>
            <Eye style={{ width: '14px', height: '14px', color: '#38bdf8' }} />
            <span>View / Inspect Note</span>
          </button>

          {/* Universal Connect Link Option */}
          <button type="button" onClick={() => { setShowConnectModal(contextMenu.node); setContextMenu(null); }}>
            <Link style={{ width: '14px', height: '14px', color: '#818cf8' }} />
            <span>Create Connection Link...</span>
          </button>

          {contextMenu.node.type !== 'tag' && (
            <button type="button" onClick={() => {
              const tagInput = window.prompt(`Add hashtag group to "${contextMenu.node.title}":`, '');
              if (tagInput) handleCreateHashtag(contextMenu.node.id, tagInput);
              setContextMenu(null);
            }}>
              <Plus style={{ width: '14px', height: '14px', color: '#34d399' }} />
              <span>Add Hashtag</span>
            </button>
          )}

          {contextMenu.node.type === 'tag' && (
            <button type="button" onClick={() => {
              const tagToEdit = contextMenu.node.tags ? contextMenu.node.tags[0] : contextMenu.node.title.replace('#', '');
              handleEditHashtag(tagToEdit);
              setContextMenu(null);
            }}>
              <Edit2 style={{ width: '14px', height: '14px', color: '#fbbf24' }} />
              <span>Edit / Rename Hashtag</span>
            </button>
          )}

          <button type="button" onClick={() => { 
            setEditingNode(contextMenu.node); 
            setEditContentTitle(contextMenu.node.title || '');
            setEditContentBody(getNoteTextContent(contextMenu.node.content));
            setContextMenu(null); 
          }}>
            <Edit3 style={{ width: '14px', height: '14px', color: '#fbbf24' }} />
            <span>Edit Note Content</span>
          </button>

          {/* Delete Hashtag Group Option */}
          {contextMenu.node.type === 'tag' && (
            <button type="button" onClick={() => {
              const tagToRemove = contextMenu.node.tags ? contextMenu.node.tags[0] : contextMenu.node.title.replace('#', '');
              handleDeleteHashtagGroup(tagToRemove);
              setContextMenu(null);
            }}>
              <Trash2 style={{ width: '14px', height: '14px', color: '#fb7185' }} />
              <span>Delete Tag #{contextMenu.node.title.replace('#', '')}</span>
            </button>
          )}

          <button type="button" onClick={() => { handleTogglePinNode(contextMenu.node); setContextMenu(null); }}>
            <Pin style={{ width: '14px', height: '14px', color: '#a78bfa' }} />
            <span>{contextMenu.node.fx != null ? 'Unpin Node Position' : 'Pin Node Position'}</span>
          </button>

          {onDeleteEntry && contextMenu.node.type !== 'tag' && (
            <button type="button" onClick={() => { onDeleteEntry(contextMenu.node.id); setContextMenu(null); }} style={{ color: '#f43f5e' }}>
              <Trash2 style={{ width: '14px', height: '14px', color: '#f43f5e' }} />
              <span>Delete Note</span>
            </button>
          )}
        </div>
      )}

      {/* Right-Click Context Menu Overlay for Connection Lines / Links */}
      {linkContextMenu && (
        <div 
          className="graph-context-menu"
          style={{
            position: 'fixed',
            left: `${Math.min(window.innerWidth - 240, linkContextMenu.x)}px`,
            top: `${Math.min(window.innerHeight - 180, linkContextMenu.y)}px`,
            zIndex: 200
          }}
        >
          <div className="graph-context-menu-header">
            <Link style={{ width: '14px', height: '14px', color: '#818cf8' }} />
            <span>Connection Link</span>
          </div>

          <div style={{ padding: '6px 10px', fontSize: '11px', color: '#94a3b8', display: 'flex', flexDirection: 'column', gap: '2px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
            <span>From: <strong style={{ color: '#f8fafc' }}>{linkContextMenu.source.title}</strong></span>
            <span>To: <strong style={{ color: '#f8fafc' }}>{linkContextMenu.target.title}</strong></span>
          </div>

          <button 
            type="button" 
            onClick={() => handleRemoveConnectionLink(linkContextMenu.source.id, linkContextMenu.target.id)}
            style={{ color: '#f43f5e' }}
          >
            <Unlink style={{ width: '14px', height: '14px', color: '#f43f5e' }} />
            <span>Disconnect / Remove Link</span>
          </button>
        </div>
      )}

      {/* Create Connection Link Modal Overlay */}
      {showConnectModal && (
        <div className="nvidia-nim-modal-overlay">
          <div className="nvidia-nim-modal-card" style={{ maxWidth: '460px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Link style={{ width: '20px', height: '20px', color: '#818cf8' }} />
                <div>
                  <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 'bold', color: '#f8fafc' }}>
                    Connect "{showConnectModal.title}"
                  </h3>
                  <p style={{ margin: 0, fontSize: '11px', color: '#94a3b8' }}>Select any note or hashtag group to establish a link</p>
                </div>
              </div>
              <button type="button" onClick={() => setShowConnectModal(null)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
                <X style={{ width: '16px', height: '16px' }} />
              </button>
            </div>

            <div style={{ maxHeight: '280px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '6px' }}>
              {nodes.filter(n => n.id !== showConnectModal.id).map(targetNode => (
                <button
                  key={targetNode.id}
                  type="button"
                  onClick={() => handleCreateConnectionLink(showConnectModal.id, targetNode.id)}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderRadius: '10px', background: targetNode.type === 'tag' ? 'rgba(168,85,247,0.1)' : 'rgba(255,255,255,0.04)', border: targetNode.type === 'tag' ? '1px solid rgba(168,85,247,0.3)' : '1px solid rgba(255,255,255,0.08)', color: '#f8fafc', cursor: 'pointer', textAlign: 'left' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      flexShrink: 0,
                      background: targetNode.type === 'journal' ? '#10b981' :
                                  targetNode.type === 'idea' ? '#f59e0b' :
                                  targetNode.type === 'gratitude' ? '#f43f5e' :
                                  targetNode.type === 'affirmation' ? '#06b6d4' : '#a855f7'
                    }} />
                    <span style={{ fontSize: '12px', fontWeight: '600', color: targetNode.type === 'tag' ? '#c084fc' : '#f8fafc' }}>
                      {targetNode.title}
                    </span>
                  </div>
                  <Link style={{ width: '14px', height: '14px', color: targetNode.type === 'tag' ? '#c084fc' : '#818cf8' }} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Obsidian Floating Settings Drawer Panel */}
      {showControls && (
        <div className="graph-settings-panel">
          <div className="graph-settings-header">
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Filter style={{ width: '14px', height: '14px', color: '#818cf8' }} /> Obsidian Graph Settings
            </span>
            <button 
              type="button"
              onClick={() => setShowControls(false)} 
              style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', display: 'flex' }}
            >
              <X style={{ width: '14px', height: '14px' }} />
            </button>
          </div>

          {/* Filter Toggles */}
          <div className="graph-settings-section">
            <span className="graph-settings-section-title">Filters</span>
            <label className="graph-setting-row">
              <span>Show Hashtag Group Nodes</span>
              <input 
                type="checkbox" 
                checked={showTags} 
                onChange={(e) => setShowTags(e.target.checked)} 
              />
            </label>
            <label className="graph-setting-row">
              <span>Show Document Links</span>
              <input 
                type="checkbox" 
                checked={showDocumentLinks} 
                onChange={(e) => setShowDocumentLinks(e.target.checked)} 
              />
            </label>
            <label className="graph-setting-row">
              <span>Show Category Connection Lines</span>
              <input 
                type="checkbox" 
                checked={showCategoryLinks} 
                onChange={(e) => setShowCategoryLinks(e.target.checked)} 
              />
            </label>
            <label className="graph-setting-row">
              <span>Show Unconnected (Orphans)</span>
              <input 
                type="checkbox" 
                checked={showOrphans} 
                onChange={(e) => setShowOrphans(e.target.checked)} 
              />
            </label>
          </div>

          {/* Display Options */}
          <div className="graph-settings-section" style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '10px' }}>
            <span className="graph-settings-section-title">Display</span>
            <div className="graph-setting-row">
              <span>Node Labels</span>
              <select 
                value={showLabels} 
                onChange={(e) => setShowLabels(e.target.value)}
              >
                <option value="always">Always</option>
                <option value="hover">On Hover</option>
              </select>
            </div>
            <label className="graph-setting-row">
              <span>Flowing Kinetic Particles</span>
              <input 
                type="checkbox" 
                checked={enableParticles} 
                onChange={(e) => setEnableParticles(e.target.checked)} 
              />
            </label>
          </div>

          {/* Physics Tuning Sliders */}
          <div className="graph-settings-section" style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '10px' }}>
            <span className="graph-settings-section-title">Physics Forces</span>
            
            <div className="graph-slider-group">
              <div className="graph-slider-label">
                <span>Repulsion Force</span>
                <span className="graph-slider-val">{Math.abs(chargeStrength)}</span>
              </div>
              <input 
                type="range" 
                min="-400" 
                max="-50" 
                step="10"
                value={chargeStrength} 
                onChange={(e) => setChargeStrength(Number(e.target.value))}
              />
            </div>

            <div className="graph-slider-group">
              <div className="graph-slider-label">
                <span>Link Distance</span>
                <span className="graph-slider-val">{linkDistance}px</span>
              </div>
              <input 
                type="range" 
                min="30" 
                max="180" 
                step="5"
                value={linkDistance} 
                onChange={(e) => setLinkDistance(Number(e.target.value))}
              />
            </div>

            <div className="graph-slider-group">
              <div className="graph-slider-label">
                <span>Node Size Multiplier</span>
                <span className="graph-slider-val">{nodeScale.toFixed(1)}x</span>
              </div>
              <input 
                type="range" 
                min="0.6" 
                max="2.5" 
                step="0.1"
                value={nodeScale} 
                onChange={(e) => setNodeScale(Number(e.target.value))}
              />
            </div>
          </div>
        </div>
      )}

      {/* Main Canvas Viewport */}
      <canvas
        ref={canvasRef}
        onContextMenu={handleCanvasContextMenu}
        onMouseDown={(e) => handlePointerDown(e.clientX, e.clientY, e.button)}
        onMouseMove={(e) => handlePointerMove(e.clientX, e.clientY)}
        onMouseUp={(e) => { handlePointerUp(); if (e.button === 0) handlePointerClick(e.clientX, e.clientY); }}
        onTouchStart={(e) => e.touches.length === 1 && handlePointerDown(e.touches[0].clientX, e.touches[0].clientY, 0)}
        onTouchMove={(e) => e.touches.length === 1 && handlePointerMove(e.touches[0].clientX, e.touches[0].clientY)}
        onTouchEnd={(e) => { handlePointerUp(); e.changedTouches.length === 1 && handlePointerClick(e.changedTouches[0].clientX, e.changedTouches[0].clientY); }}
        onWheel={(e) => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.06 : 0.94); }}
        style={{ width: '100%', height: '100%', cursor: 'grab', display: 'block' }}
      />

      {/* Selected Node Inspector Card */}
      {showInspectorCard && activeSelectedNode && !isMultiSelect && !contextMenu && !linkContextMenu && (
        <div className="graph-inspector-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
              <span style={{
                width: '12px',
                height: '12px',
                borderRadius: '50%',
                flexShrink: 0,
                background: activeSelectedNode.type === 'journal' ? '#10b981' :
                            activeSelectedNode.type === 'idea' ? '#f59e0b' :
                            activeSelectedNode.type === 'gratitude' ? '#f43f5e' :
                            activeSelectedNode.type === 'affirmation' ? '#06b6d4' : '#a855f7'
              }} />
              <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 'bold', color: '#f8fafc', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {activeSelectedNode.title}
              </h3>
            </div>
            <button 
              type="button"
              onClick={() => setShowInspectorCard(false)}
              style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', display: 'flex', padding: '4px' }}
            >
              <X style={{ width: '14px', height: '14px' }} />
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', color: '#94a3b8' }}>
            <span style={{ textTransform: 'capitalize', fontWeight: '600', color: '#cbd5e1', padding: '2px 8px', background: '#1e293b', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.1)' }}>
              {activeSelectedNode.type}
            </span>
            <span>•</span>
            <span>{activeSelectedNode.degree || 0} links</span>
          </div>

          {/* Create Link & Add Hashtag Quick Action Buttons */}
          {activeSelectedNode.type !== 'tag' && (
            <div style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
              <button
                type="button"
                onClick={() => setShowConnectModal(activeSelectedNode)}
                style={{ flex: 1, padding: '5px 8px', borderRadius: '6px', background: 'rgba(129,140,248,0.15)', border: '1px solid rgba(129,140,248,0.3)', color: '#a5b4fc', fontSize: '10px', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', cursor: 'pointer' }}
              >
                <Link style={{ width: '11px', height: '11px' }} />
                <span>+ Connect Link</span>
              </button>
            </div>
          )}

          {/* Add Hashtag Input Field */}
          {activeSelectedNode.type !== 'tag' && (
            <div style={{ display: 'flex', gap: '4px' }}>
              <input
                type="text"
                placeholder="Add #hashtag group..."
                value={newHashtagInput}
                onChange={(e) => setNewHashtagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleCreateHashtag(activeSelectedNode.id, newHashtagInput);
                  }
                }}
                style={{ flex: 1, background: '#0b0f19', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '6px', padding: '4px 8px', color: '#f8fafc', fontSize: '10px', fontFamily: 'var(--font-mono)' }}
              />
              <button
                type="button"
                onClick={() => handleCreateHashtag(activeSelectedNode.id, newHashtagInput)}
                style={{ padding: '4px 8px', borderRadius: '6px', background: '#334155', border: 'none', color: '#ffffff', fontSize: '10px', fontWeight: 'bold', cursor: 'pointer' }}
              >
                Add
              </button>
            </div>
          )}

          {/* Hashtag Group Pills */}
          {activeSelectedNode.tags && activeSelectedNode.tags.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
              {activeSelectedNode.tags.map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => handleDeleteHashtagGroup(t)}
                  title="Click to delete this hashtag group across all notes"
                  style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '3px 8px', borderRadius: '6px', background: 'rgba(168,85,247,0.15)', color: '#c084fc', border: '1px solid rgba(168,85,247,0.3)', fontSize: '10px', fontFamily: 'var(--font-mono)', cursor: 'pointer' }}
                >
                  <span>#{t}</span>
                  <X style={{ width: '10px', height: '10px', color: '#fb7185' }} />
                </button>
              ))}
            </div>
          )}

          {/* Connected Neighbor Notes List */}
          {selectedNodeNeighbors.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '8px' }}>
              <span style={{ fontSize: '10px', fontWeight: 'bold', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Connected Notes ({selectedNodeNeighbors.length})
              </span>
              <div style={{ maxHeight: '110px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {selectedNodeNeighbors.map(n => (
                  <div 
                    key={n.id}
                    style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedNodeId(n.id)}
                      style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 8px', borderRadius: '8px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.05)', color: '#cbd5e1', cursor: 'pointer', textAlign: 'left' }}
                    >
                      <span style={{ fontSize: '11px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{n.title}</span>
                      <ArrowUpRight style={{ width: '12px', height: '12px', color: '#64748b', flexShrink: 0 }} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveConnectionLink(activeSelectedNode.id, n.id)}
                      title="Disconnect / Remove Link"
                      style={{ padding: '6px', borderRadius: '8px', background: 'rgba(244,63,94,0.12)', border: '1px solid rgba(244,63,94,0.25)', color: '#f43f5e', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                    >
                      <Unlink style={{ width: '12px', height: '12px' }} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Edit Note Content Modal */}
      {editingNode && (
        <div className="nvidia-nim-modal-overlay">
          <div className="nvidia-nim-modal-card" style={{ maxWidth: '540px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span className={`badge badge-${editingNode.type}`}>{editingNode.type}</span>
                <span style={{ fontSize: '11px', color: '#94a3b8', fontFamily: 'var(--font-mono)' }}>
                  {editingNode.createdAt ? new Date(editingNode.createdAt).toLocaleDateString() : ''}
                </span>
              </div>
              <button type="button" onClick={() => setEditingNode(null)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', display: 'flex' }}>
                <X style={{ width: '16px', height: '16px' }} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px' }}>
              <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#cbd5e1' }}>Note Title</label>
              <input
                type="text"
                value={editContentTitle}
                onChange={(e) => setEditContentTitle(e.target.value)}
                className="nvidia-nim-input"
              />

              {editingNode.tags && editingNode.tags.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '4px' }}>
                  {editingNode.tags.map((t, i) => (
                    <span key={i} style={{ padding: '3px 8px', borderRadius: '6px', background: 'rgba(168,85,247,0.15)', color: '#c084fc', border: '1px solid rgba(168,85,247,0.3)', fontSize: '10px', fontFamily: 'var(--font-mono)' }}>
                      #{t}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '16px', paddingTop: '12px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
              <button
                type="button"
                onClick={() => setShowSaveConfirmModal(true)}
                className="graph-controls-toggle-btn"
                style={{ color: '#38bdf8', border: '1px solid rgba(56,189,248,0.3)', background: 'rgba(56,189,248,0.12)' }}
                title="Open file in Canvas Editor for further editing"
              >
                <ExternalLink style={{ width: '13px', height: '13px' }} />
                <span>Open Note on Canvas ↗</span>
              </button>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setEditingNode(null)}
                  style={{ padding: '6px 12px', borderRadius: '8px', background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', color: '#cbd5e1', fontSize: '11px', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveNodeContent}
                  style={{ padding: '6px 14px', borderRadius: '8px', background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)', border: 'none', color: '#ffffff', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <Save style={{ width: '13px', height: '13px' }} />
                  <span>Save Note Changes</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Save Graph Confirmation Dialog */}
      {showSaveConfirmModal && (
        <div className="nvidia-nim-modal-overlay" style={{ zIndex: 300 }}>
          <div className="nvidia-nim-modal-card" style={{ maxWidth: '420px', textAlign: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '44px', height: '44px', borderRadius: '50%', background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#818cf8' }}>
                <Save style={{ width: '22px', height: '22px' }} />
              </div>

              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 'bold', color: '#f8fafc' }}>
                Save Mental Graph Layout?
              </h3>
              <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8', lineHeight: '1.5' }}>
                Would you like to save your current Mental Graph node positions and links before navigating to the Canvas Editor?
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '16px' }}>
              <button
                type="button"
                onClick={() => {
                  const targetId = editingNode ? editingNode.id : selectedNodeId;
                  handleSaveGraphPositions();
                  setShowSaveConfirmModal(false);
                  setEditingNode(null);
                  if (onNavigateEditor) onNavigateEditor(targetId);
                }}
                className="nvidia-nim-btn"
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <Save style={{ width: '14px', height: '14px' }} />
                <span>Save Graph & Open Canvas</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const targetId = editingNode ? editingNode.id : selectedNodeId;
                  setShowSaveConfirmModal(false);
                  setEditingNode(null);
                  if (onNavigateEditor) onNavigateEditor(targetId);
                }}
                style={{ width: '100%', padding: '8px', borderRadius: '10px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: '#cbd5e1', fontSize: '11px', fontWeight: '600', cursor: 'pointer' }}
              >
                Open Canvas Without Saving
              </button>

              <button
                type="button"
                onClick={() => setShowSaveConfirmModal(false)}
                style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '11px', cursor: 'pointer', marginTop: '4px' }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Group Selected Nodes under Hashtag Classifier Modal Overlay */}
      {showBatchHashtagModal && (
        <div className="nvidia-nim-modal-overlay">
          <div className="nvidia-nim-modal-card" style={{ maxWidth: '480px' }}>
            
            {/* Modal Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Tag style={{ width: '22px', height: '22px', color: '#c084fc' }} />
                <div>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 'bold', color: '#f8fafc' }}>
                    Group Nodes Under Hashtag
                  </h3>
                  <p style={{ margin: 0, fontSize: '11px', color: '#94a3b8' }}>
                    Classify and cluster multi-selected notes together
                  </p>
                </div>
              </div>
              <button 
                type="button" 
                onClick={() => setShowBatchHashtagModal(false)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', display: 'flex' }}
              >
                <X style={{ width: '16px', height: '16px' }} />
              </button>
            </div>

            {/* Target Selection Info Pill */}
            <div style={{ background: 'rgba(168,85,247,0.12)', border: '1px solid rgba(168,85,247,0.3)', padding: '10px 14px', borderRadius: '12px', fontSize: '11px', color: '#e9d5ff', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckSquare style={{ width: '15px', height: '15px', color: '#c084fc', flexShrink: 0 }} />
              <span>Grouping <strong>{selectedMultiNodeIds.length} selected notes</strong> under a single hashtag cluster.</span>
            </div>

            {/* Hashtag Input Field */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '10px' }}>
              <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#cbd5e1' }}>Enter New Hashtag Name</label>
              <input
                type="text"
                placeholder="e.g. jedi, star-wars, project-alpha..."
                value={batchHashtagInput}
                onChange={(e) => setBatchHashtagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleApplyBatchHashtag();
                }}
                className="nvidia-nim-input"
                autoFocus
              />
            </div>

            {/* Quick Existing Hashtag Selection Pills */}
            {allExistingTags.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '10px' }}>
                <label style={{ fontSize: '10px', fontWeight: 'bold', color: '#94a3b8', textTransform: 'uppercase' }}>Or Select Existing Hashtag Group:</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', maxHeight: '100px', overflowY: 'auto' }}>
                  {allExistingTags.map(tag => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleApplyBatchHashtag(tag)}
                      style={{ padding: '4px 10px', borderRadius: '6px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: '#c084fc', fontSize: '11px', fontFamily: 'var(--font-mono)', cursor: 'pointer' }}
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Modal Actions */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px', paddingTop: '12px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
              <button
                type="button"
                onClick={() => setShowBatchHashtagModal(false)}
                style={{ padding: '8px 16px', borderRadius: '12px', background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', color: '#cbd5e1', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleApplyBatchHashtag()}
                className="nvidia-nim-btn"
              >
                <Tag style={{ width: '14px', height: '14px' }} />
                <span>Apply Hashtag Group</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Bottom Nav */}
      <div className="graph-bottom-nav">
        <button
          type="button"
          onClick={() => zoom(1.2)}
          className="graph-nav-btn"
          title="Zoom In"
        >
          <ZoomIn style={{ width: '16px', height: '16px' }} />
        </button>
        <button
          type="button"
          onClick={() => zoom(0.8)}
          className="graph-nav-btn"
          title="Zoom Out"
        >
          <ZoomOut style={{ width: '16px', height: '16px' }} />
        </button>
        <button
          type="button"
          onClick={resetView}
          className="graph-nav-btn"
          title="Reset View"
        >
          <RefreshCw style={{ width: '16px', height: '16px' }} />
        </button>
      </div>

      {/* Save & Sync Graph Toast Notification */}
      {graphSavedToast && (
        <div style={{ position: 'fixed', top: '70px', left: '50%', transform: 'translateX(-50%)', background: 'rgba(16,185,129,0.95)', color: '#ffffff', padding: '8px 18px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold', boxShadow: '0 10px 25px rgba(16,185,129,0.4)', zIndex: 999, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Save style={{ width: '15px', height: '15px' }} />
          <span>✓ Mental Graph Positions Saved & Synced!</span>
        </div>
      )}

      {/* Floating Legend Badge */}
      <div className="graph-legend-badge">
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981' }} /> Journal</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#f59e0b' }} /> Idea</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#f43f5e' }} /> Gratitude</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#06b6d4' }} /> Affirmation</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#a855f7' }} /> Hashtag Groups</div>
      </div>
    </div>
  );
}
