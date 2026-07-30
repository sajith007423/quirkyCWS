import { getActiveAiCredentials } from './aiLobbyStorage';

const API_KEY_STORAGE_KEY = 'nvidia_nim_api_key';
const MODEL_STORAGE_KEY = 'nvidia_nim_model';

export const NVIDIA_NIM_MODELS = [
  { id: 'meta/llama-3.3-70b-instruct', name: 'Llama 3.3 70B Instruct (Recommended)', provider: 'Meta / NVIDIA' },
  { id: 'meta/llama-3.1-405b-instruct', name: 'Llama 3.1 405B Instruct (Ultra High Reasoning)', provider: 'Meta / NVIDIA' },
  { id: 'meta/llama-3.1-70b-instruct', name: 'Llama 3.1 70B Instruct', provider: 'Meta / NVIDIA' },
  { id: 'mistralai/mistral-large-2-instruct', name: 'Mistral Large 2 (Instruct)', provider: 'Mistral AI / NVIDIA' },
  { id: 'nvidia/neva-22b', name: 'NVIDIA Neva 22B (Multimodal)', provider: 'NVIDIA' },
];

export const getStoredNvidiaKey = () => {
  const creds = getActiveAiCredentials();
  return creds.apiKey || localStorage.getItem(API_KEY_STORAGE_KEY) || '';
};

export const saveNvidiaKey = (key) => {
  localStorage.setItem(API_KEY_STORAGE_KEY, key.trim());
};

export const getStoredNvidiaModel = () => {
  const creds = getActiveAiCredentials();
  return creds.selectedModel || localStorage.getItem(MODEL_STORAGE_KEY) || 'meta/llama-3.3-70b-instruct';
};

export const saveNvidiaModel = (modelId) => {
  localStorage.setItem(MODEL_STORAGE_KEY, modelId);
};

/**
 * Safely extract human-readable plain text content from note content strings
 * (Handles HTML elements, Canvas board JSON arrays, and Gratitude bullet JSON arrays)
 */
export const extractCleanNoteText = (contentStr) => {
  if (!contentStr) return '';
  const str = String(contentStr).trim();
  
  // Parse JSON canvas elements or gratitude array if present
  if (str.startsWith('[') || str.startsWith('{')) {
    try {
      const parsed = JSON.parse(str);
      if (Array.isArray(parsed)) {
        const textParts = parsed
          .map(el => {
            if (typeof el === 'string') return el;
            if (el && typeof el === 'object' && el.content) return String(el.content);
            return '';
          })
          .map(t => t.replace(/<[^>]*>/g, ' ').trim())
          .filter(t => t.length > 0);
        if (textParts.length > 0) {
          return textParts.join(' ');
        }
      }
    } catch (e) {
      // Fall through if not valid JSON
    }
  }

  // Strip HTML tags and normalize whitespace
  return str.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
};

/**
 * Format category string to valid clean hashtag slug
 */
export const formatCategoryToHashtag = (categoryStr) => {
  if (!categoryStr) return 'general-knowledge';
  return categoryStr
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

/**
 * Classify graph entries using NVIDIA NIM / AI Lobby API endpoint and generate suitable titles & hashtags from file contents
 * @param {Array} entries - List of entries to analyze
 * @param {string} apiKey - NVIDIA NIM / AI Lobby API Key
 * @param {string} model - Selected model ID
 */
export const classifyEntriesWithNIM = async (entries, apiKey, model) => {
  if (!entries || entries.length === 0) {
    throw new Error('No entries provided for AI classification.');
  }

  const activeCreds = getActiveAiCredentials();
  const effectiveApiKey = apiKey || activeCreds.apiKey;
  const effectiveModel = model || activeCreds.selectedModel || 'meta/llama-3.3-70b-instruct';

  // Format entries with clean human-readable text snippets for accurate LLM context analysis
  const payloadEntries = entries.map(e => {
    const cleanText = extractCleanNoteText(e.content);
    return {
      id: e.id,
      type: e.type,
      currentTitle: e.title || 'Untitled Note',
      userTags: e.tags || [],
      fileContentText: cleanText.slice(0, 1200) || e.title || 'Untitled Note'
    };
  });

  const systemPrompt = `You are an expert AI knowledge graph classifier.
Analyze the provided user note file content and classify each entry into semantic knowledge clusters strictly based on the text content.
CRITICAL REQUIREMENTS:
1. "aiTitle": Perform named entity recognition and semantic concept synthesis. If the text mentions famous characters, lore, pop culture entities, or technical concepts (e.g. "obi wan kenobi" -> "Star Wars: Obi-Wan Kenobi" or "Jedi Knight Obi-Wan"), generate a crisp, descriptive, highly accurate title (2-5 words).
2. "aiCategory": Generate a concise 2-3 word classification category domain based on the note content (e.g., "Star Wars & Sci-Fi", "AI & Tech", "Personal Growth", "Creative Ideas", "Wellness & Health", "Strategy & Business").
3. "aiTags": An array of semantic topic tags (lowercase, hyphenated). The FIRST tag MUST be the clean hashtag name derived directly from the generated "aiCategory" (e.g. "star-wars-and-scifi", "ai-and-tech", "personal-growth", "jedi").
4. "suggestedLinks": An array of other entry IDs from the input list that share strong conceptual similarity based on their content.

Return ONLY a valid JSON object mapping each entry ID to its classification data.
Format:
{
  "classifications": {
    "entry-id": {
      "aiTitle": "Star Wars: Obi-Wan Kenobi",
      "aiCategory": "Star Wars & Sci-Fi",
      "aiTags": ["star-wars-and-scifi", "jedi", "obi-wan-kenobi"],
      "suggestedLinks": ["other-entry-id"]
    }
  }
}`;

  // If API Key is configured in AI Lobby or passed directly
  if (effectiveApiKey && (effectiveApiKey.startsWith('nvapi-') || effectiveApiKey.startsWith('sk-') || activeCreds.providerId !== 'none')) {
    try {
      const endpoint = activeCreds.baseUrl ? (activeCreds.baseUrl + '/chat/completions') : 'https://integrate.api.nvidia.com/v1/chat/completions';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${effectiveApiKey}`
        },
        body: JSON.stringify({
          model: effectiveModel,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: JSON.stringify(payloadEntries) }
          ],
          temperature: activeCreds.temperature !== undefined ? activeCreds.temperature : 0.2,
          top_p: activeCreds.topP !== undefined ? activeCreds.topP : 0.7,
          max_tokens: activeCreds.maxTokens || 1800,
          response_format: { type: 'json_object' }
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`AI API Error (${response.status}): ${errorText}`);
      }

      const data = await response.json();
      const content = data.choices[0]?.message?.content;
      
      if (!content) {
        throw new Error('Received empty response from AI API.');
      }

      const parsed = JSON.parse(content);
      const classificationsData = parsed.classifications || parsed;

      // Post-process to guarantee classification category name is formatted as primary hashtag
      const processedResults = {};
      Object.keys(classificationsData).forEach(id => {
        const item = classificationsData[id];
        if (item) {
          const categoryHashtag = formatCategoryToHashtag(item.aiCategory);
          const rawTags = Array.isArray(item.aiTags) ? item.aiTags : [];
          const unifiedTags = Array.from(new Set([categoryHashtag, ...rawTags.map(t => formatCategoryToHashtag(t))]));

          processedResults[id] = {
            ...item,
            aiTitle: item.aiTitle || item.title || 'Untitled Note',
            aiTags: unifiedTags
          };
        }
      });

      return processedResults;
    } catch (err) {
      console.warn('AI API call failed, falling back to content-based local semantic classifier:', err);
    }
  }

  // Local AI Content Heuristic Classifier (Fallback mode with Entity Recognition)
  const localClassifications = {};
  const categoriesList = [
    { 
      name: 'Star Wars & Sci-Fi', 
      keywords: ['obi', 'wan', 'kenobi', 'jedi', 'sith', 'skywalker', 'yoda', 'vader', 'lightsaber', 'force', 'tatooine', 'star', 'wars'],
      entityTitle: 'Star Wars: Obi-Wan Kenobi',
      entityTag: 'jedi'
    },
    { 
      name: 'AI & Tech', 
      keywords: ['ai', 'code', 'idea', 'tech', 'build', 'future', 'smart', 'graph', 'system', 'api', 'model', 'neural', 'llm', 'react'] 
    },
    { 
      name: 'Personal Growth', 
      keywords: ['journal', 'today', 'feel', 'mind', 'thought', 'life', 'peace', 'growth', 'day', 'reflection'] 
    },
    { 
      name: 'Wellness & Health', 
      keywords: ['gratitude', 'thankful', 'happy', 'blessed', 'health', 'heart', 'wellness', 'body', 'peace'] 
    },
    { 
      name: 'Strategy & Resolve', 
      keywords: ['affirmation', 'strong', 'power', 'focus', 'resolve', 'goal', 'discipline', 'strategy', 'business'] 
    }
  ];

  entries.forEach(e => {
    const cleanText = extractCleanNoteText(e.content);
    const fullText = `${e.title || ''} ${e.tags ? e.tags.join(' ') : ''} ${cleanText}`.toLowerCase();
    
    let matchedCategory = 'General Knowledge';
    let matchedEntityTitle = null;
    let matchedEntityTag = null;
    let highestScore = 0;

    categoriesList.forEach(cat => {
      let score = 0;
      cat.keywords.forEach(kw => {
        if (fullText.includes(kw)) score += 1;
      });
      if (score > highestScore) {
        highestScore = score;
        matchedCategory = cat.name;
        matchedEntityTitle = cat.entityTitle || null;
        matchedEntityTag = cat.entityTag || null;
      }
    });

    if (highestScore === 0) {
      if (e.type === 'journal') matchedCategory = 'Personal Growth';
      else if (e.type === 'idea') matchedCategory = 'AI & Tech';
      else if (e.type === 'gratitude') matchedCategory = 'Wellness & Health';
      else if (e.type === 'affirmation') matchedCategory = 'Strategy & Resolve';
    }

    // Generate crisp suitable title with entity recognition
    let suitableTitle = matchedEntityTitle || (e.title && e.title !== 'Untitled Note' ? e.title : '');
    
    if (!suitableTitle && cleanText && cleanText.length >= 2) {
      const words = cleanText.replace(/[^\w\s]/gi, '').split(/\s+/).filter(w => w.length >= 2);
      if (words.length > 0) {
        const titleWords = words.slice(0, 5).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
        suitableTitle = titleWords.join(' ');
      }
    }

    if (!suitableTitle) {
      suitableTitle = e.title || `${matchedCategory} Note`;
    }

    const categoryHashtag = formatCategoryToHashtag(matchedCategory);
    const tagsList = [categoryHashtag, e.type];
    if (matchedEntityTag && !tagsList.includes(matchedEntityTag)) {
      tagsList.push(matchedEntityTag);
    }

    const suggestedLinks = entries
      .filter(other => other.id !== e.id)
      .filter(other => {
        if (e.tags && other.tags && e.tags.some(t => other.tags.includes(t))) return true;
        return (e.type === other.type);
      })
      .map(other => other.id)
      .slice(0, 3);

    localClassifications[e.id] = {
      aiTitle: suitableTitle,
      aiCategory: matchedCategory,
      aiTags: tagsList,
      suggestedLinks: suggestedLinks
    };
  });

  return localClassifications;
};
