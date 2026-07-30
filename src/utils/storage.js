const KEYS = {
  WORKSPACES: 'gemskw_workspaces',
  ACTIVE_WORKSPACE_ID: 'gemskw_active_workspace_id',
  LEGACY_CHARACTERS: 'gemskw_workspace_personas',
  LEGACY_ACTIVE_CHARACTER_ID: 'gemskw_active_persona_id',
  ENTRIES: 'gemskw_entries',
  LINKS: 'gemskw_links',
};

const DEFAULT_WORKSPACES = [
  {
    id: 'ws-1',
    name: 'Main Workspace',
    description: 'General workspace for structured thoughts, research, and deep reflection.',
    color: '#a78bfa', // Violet/Purple
    accentColor: '#c084fc',
    bgGradient: 'from-violet-950 to-slate-950',
    avatar: '📁'
  },
  {
    id: 'ws-2',
    name: 'Creative Studio',
    description: 'Focused on dynamic ideas, visual presentations, and canvas layouts.',
    color: '#fbbf24', // Amber
    accentColor: '#fcd34d',
    bgGradient: 'from-amber-950 to-slate-950',
    avatar: '🎨'
  },
  {
    id: 'ws-3',
    name: 'Projects & Strategy',
    description: 'Focused on strategy, project planning, execution, and daily notes.',
    color: '#f43f5e', // Rose
    accentColor: '#fb7185',
    bgGradient: 'from-rose-950 to-slate-950',
    avatar: '⚡'
  }
];

export const loadWorkspaces = () => {
  let data = localStorage.getItem(KEYS.WORKSPACES);
  if (!data) {
    const legacyData = localStorage.getItem(KEYS.LEGACY_CHARACTERS);
    if (legacyData) {
      data = legacyData;
    }
  }

  if (!data) {
    localStorage.setItem(KEYS.WORKSPACES, JSON.stringify(DEFAULT_WORKSPACES));
    return DEFAULT_WORKSPACES;
  }

  try {
    const parsed = JSON.parse(data);
    const cleaned = parsed.map(ws => {
      const { dialogues, level, experience, ...rest } = ws;
      return rest;
    });
    return cleaned;
  } catch (e) {
    return DEFAULT_WORKSPACES;
  }
};

export const saveWorkspaces = (workspaces) => {
  localStorage.setItem(KEYS.WORKSPACES, JSON.stringify(workspaces));
};

export const loadActiveWorkspaceId = () => {
  let id = localStorage.getItem(KEYS.ACTIVE_WORKSPACE_ID);
  if (!id) {
    id = localStorage.getItem(KEYS.LEGACY_ACTIVE_CHARACTER_ID);
  }
  if (!id) {
    const workspaces = loadWorkspaces();
    id = workspaces[0]?.id || DEFAULT_WORKSPACES[0].id;
    localStorage.setItem(KEYS.ACTIVE_WORKSPACE_ID, id);
  }
  return id;
};

export const saveActiveWorkspaceId = (id) => {
  localStorage.setItem(KEYS.ACTIVE_WORKSPACE_ID, id);
};

// Aliased exports for backward compatibility
export const loadCharacters = loadWorkspaces;
export const saveCharacters = saveWorkspaces;
export const loadActiveCharacterId = loadActiveWorkspaceId;
export const saveActiveCharacterId = saveActiveWorkspaceId;

export const loadEntries = () => {
  const data = localStorage.getItem(KEYS.ENTRIES);
  return data ? JSON.parse(data) : [];
};

export const saveEntries = (entries) => {
  localStorage.setItem(KEYS.ENTRIES, JSON.stringify(entries));
};

export const loadLinks = () => {
  const data = localStorage.getItem(KEYS.LINKS);
  return data ? JSON.parse(data) : [];
};

export const saveLinks = (links) => {
  localStorage.setItem(KEYS.LINKS, JSON.stringify(links));
};
