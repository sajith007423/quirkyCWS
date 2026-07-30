const KEYS = {
  CHARACTERS: 'gemskw_workspace_personas',
  ACTIVE_CHARACTER_ID: 'gemskw_active_persona_id',
  ENTRIES: 'gemskw_entries',
  LINKS: 'gemskw_links',
};

const DEFAULT_CHARACTERS = [
  {
    id: 'char-1',
    name: 'Sage Workspace',
    description: 'Focused on clarity, research, wisdom, and deep reflection.',
    color: '#a78bfa', // Violet/Purple
    accentColor: '#c084fc',
    bgGradient: 'from-violet-950 to-slate-950',
    avatar: '🧘',
    dialogues: {
      welcome: "Welcome to GemSKW. Let us structure your thoughts with clarity today.",
      journal: "Every reflection is a step towards structured understanding.",
      idea: "A seed of thought has been planted. Nurture it on the spatial canvas.",
      gratitude: "Appreciating the small details brings immense peace.",
      affirmation: "Your mind is calm, your workspace path is clear."
    }
  },
  {
    id: 'char-2',
    name: 'Creator Workspace',
    description: 'Focused on dynamic ideas, visual presentations, and brainstorming.',
    color: '#fbbf24', // Amber
    accentColor: '#fcd34d',
    bgGradient: 'from-amber-950 to-slate-950',
    avatar: '🎨',
    dialogues: {
      welcome: "Ready to design something extraordinary? Let's build your presentation deck!",
      journal: "Documenting our journey sparks future spatial creations.",
      idea: "Incredible! This spark can evolve into a full spatial document.",
      gratitude: "Being thankful opens up space for creative abundance.",
      affirmation: "Creation flows through your GemSKW canvas effortlessly."
    }
  },
  {
    id: 'char-3',
    name: 'Warrior Workspace',
    description: 'Focused on execution resolve, daily progress, and strategy.',
    color: '#f43f5e', // Rose
    accentColor: '#fb7185',
    bgGradient: 'from-rose-950 to-slate-950',
    avatar: '⚡',
    dialogues: {
      welcome: "Stand focused. Today we drive strategies into execution.",
      journal: "Reviewing history strengthens our strategic resolve.",
      idea: "A strategy takes shape. Turn it into spatial action.",
      gratitude: "Grateful minds build unbreakable focus.",
      affirmation: "You are stronger than any obstacle. Keep executing."
    }
  }
];

export const loadCharacters = () => {
  const data = localStorage.getItem(KEYS.CHARACTERS);
  if (!data) {
    localStorage.setItem(KEYS.CHARACTERS, JSON.stringify(DEFAULT_CHARACTERS));
    return DEFAULT_CHARACTERS;
  }
  return JSON.parse(data);
};

export const saveCharacters = (characters) => {
  localStorage.setItem(KEYS.CHARACTERS, JSON.stringify(characters));
};

export const loadActiveCharacterId = () => {
  const id = localStorage.getItem(KEYS.ACTIVE_CHARACTER_ID);
  if (!id) {
    localStorage.setItem(KEYS.ACTIVE_CHARACTER_ID, DEFAULT_CHARACTERS[0].id);
    return DEFAULT_CHARACTERS[0].id;
  }
  return id;
};

export const saveActiveCharacterId = (id) => {
  localStorage.setItem(KEYS.ACTIVE_CHARACTER_ID, id);
};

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
