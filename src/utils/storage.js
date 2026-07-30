const KEYS = {
  CHARACTERS: 'kinetic_companion_characters',
  ACTIVE_CHARACTER_ID: 'kinetic_companion_active_char_id',
  ENTRIES: 'kinetic_companion_entries',
  LINKS: 'kinetic_companion_links',
};

const DEFAULT_CHARACTERS = [
  {
    id: 'char-1',
    name: 'The Sage',
    description: 'Focused on clarity, wisdom, and deep reflection.',
    level: 1,
    experience: 0,
    color: '#a78bfa', // Violet/Purple
    accentColor: '#c084fc',
    bgGradient: 'from-violet-950 to-slate-950',
    avatar: '🧘',
    dialogues: {
      welcome: "Peace be with you, traveler. Let us look inward today.",
      journal: "Every reflection is a step towards self-understanding.",
      idea: "A seed of thought has been planted. Nurture it.",
      gratitude: "Appreciating the small details brings immense peace.",
      affirmation: "Your mind is calm, your path is clear.",
      levelUp: "Our understanding deepens. Wisdom flows like a steady river."
    }
  },
  {
    id: 'char-2',
    name: 'The Creator',
    description: 'Focused on ideas, expression, and dynamic brainstorms.',
    level: 1,
    experience: 0,
    color: '#fbbf24', // Amber
    accentColor: '#fcd34d',
    bgGradient: 'from-amber-950 to-slate-950',
    avatar: '🎨',
    dialogues: {
      welcome: "Ready to make something beautiful? Let's brainstorm!",
      journal: "Documenting our journey sparks future creations.",
      idea: "Incredible! This spark could become a wildfire of innovation.",
      gratitude: "Being thankful opens up space for abundance.",
      affirmation: "Creation flows through you effortlessly.",
      levelUp: "Level Up! Our creative landscape is expanding!"
    }
  },
  {
    id: 'char-3',
    name: 'The Warrior',
    description: 'Focused on affirmations, daily resolve, and strength.',
    level: 1,
    experience: 0,
    color: '#f43f5e', // Rose
    accentColor: '#fb7185',
    bgGradient: 'from-rose-950 to-slate-950',
    avatar: '⚡',
    dialogues: {
      welcome: "Stand tall. Today we build discipline and power.",
      journal: "Reviewing history strengthens our resolve.",
      idea: "A strategy takes shape. Turn it into action.",
      gratitude: "Grateful hearts build unbreakable armor.",
      affirmation: "You are stronger than any obstacle. Believe it.",
      levelUp: "Level Up! Your resolve is ironclad. Keep pushing!"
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
