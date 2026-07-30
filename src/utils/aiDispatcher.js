// Centralized AI Dispatcher for GemSKW Spatial Knowledge Workspace
// Handles unified multi-provider execution (NVIDIA NIM, OpenAI, Gemini, Anthropic, Custom/Ollama)
import { getActiveAiCredentials } from './aiLobbyStorage';

/**
 * Execute a structured AI task through the active provider configured in AI Lobby
 * @param {string} taskType - Task identifier (e.g. 'CHAT_ASSISTANT', 'GENERATE_SPATIAL_ELEMENTS', 'SUMMARIZE_DOCUMENT', 'SUGGEST_GRAPH_SYNAPSES', 'GENERATE_PRESENTATION_OUTLINE')
 * @param {object} payload - Input parameters and options for the task
 */
export async function executeAiTask(taskType, payload = {}) {
  const creds = getActiveAiCredentials();
  
  // Construct system prompt and user prompt based on task type
  let systemPrompt = "You are GemSKW AI, an advanced spatial intelligence assistant for spatial notes, presentation slides, and knowledge graphs.";
  let userPrompt = "";

  switch (taskType) {
    case 'GENERATE_SPATIAL_ELEMENTS':
      systemPrompt = `You are a spatial layout generator for GemSKW. Return ONLY a valid JSON array of spatial element objects without markdown codeblocks or explanation.
Format for elements:
[
  { "type": "text", "content": "Title", "x": 100, "y": 100, "w": 300, "h": 120, "rotation": 0 },
  { "type": "shape", "shapeType": "rectangle", "x": 420, "y": 100, "w": 200, "h": 120, "rotation": 0 }
]`;
      userPrompt = `Generate spatial elements for the following prompt: "${payload.prompt || 'Brainstorm project roadmap'}"`;
      break;

    case 'SUMMARIZE_DOCUMENT':
      systemPrompt = "You are a concise executive summarizer for GemSKW spatial documents.";
      userPrompt = `Summarize the following document content into key executive takeaways and bullet points:\n\n${payload.content || ''}`;
      break;

    case 'SUGGEST_GRAPH_SYNAPSES':
      systemPrompt = "You are a knowledge graph synapse analyzer. Identify semantic connections between spatial notes.";
      userPrompt = `Analyze these notes and suggest 3 new concept links:\n\n${JSON.stringify(payload.notes || [])}`;
      break;

    case 'GENERATE_PRESENTATION_OUTLINE':
      systemPrompt = "You are a presentation deck designer for GemSKW Canvas Show mode.";
      userPrompt = `Create a 5-slide presentation outline for the topic: "${payload.topic || 'New Project Kickoff'}"`;
      break;

    case 'CHAT_ASSISTANT':
    default:
      systemPrompt = payload.systemPrompt || systemPrompt;
      userPrompt = payload.prompt || payload.message || "Hello GemSKW AI";
      break;
  }

  // Handle actual API call based on active provider
  if (!creds.apiKey && creds.providerId !== 'custom') {
    // Fallback response if no API key is provided yet
    return getSimulatedFallback(taskType, payload, creds);
  }

  try {
    const endpoint = creds.providerId === 'nvidia' 
      ? 'https://integrate.api.nvidia.com/v1/chat/completions'
      : (creds.baseUrl || 'https://api.openai.com/v1') + '/chat/completions';

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${creds.apiKey}`
      },
      body: JSON.stringify({
        model: creds.selectedModel || 'meta/llama-3.3-70b-instruct',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: creds.temperature,
        top_p: creds.topP,
        max_tokens: creds.maxTokens
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`AI Provider HTTP Error (${response.status}): ${errText}`);
    }

    const data = await response.json();
    const rawResult = data.choices?.[0]?.message?.content || '';

    // Parse structured JSON if required
    if (taskType === 'GENERATE_SPATIAL_ELEMENTS') {
      try {
        const jsonMatch = rawResult.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          return { success: true, elements: JSON.parse(jsonMatch[0]), raw: rawResult };
        }
      } catch (e) {}
    }

    return { success: true, text: rawResult, raw: rawResult };

  } catch (error) {
    console.warn('AI Execution failed, using fallback logic:', error);
    return getSimulatedFallback(taskType, payload, creds);
  }
}

/**
 * Fallback response generator when API keys are not yet configured or offline
 */
function getSimulatedFallback(taskType, payload, creds) {
  switch (taskType) {
    case 'GENERATE_SPATIAL_ELEMENTS':
      return {
        success: true,
        elements: [
          { id: `el-ai-1-${Date.now()}`, type: 'text', content: `🎯 Main Goal: ${payload.prompt || 'Brainstorming'}`, x: 100, y: 100, w: 320, h: 140, rotation: 0 },
          { id: `el-ai-2-${Date.now()}`, type: 'shape', shapeType: 'rectangle', x: 450, y: 100, w: 220, h: 140, rotation: 0 },
          { id: `el-ai-3-${Date.now()}`, type: 'text', content: '💡 Key Insight 1: Spatial organization improves focus.', x: 100, y: 260, w: 320, h: 120, rotation: 0 }
        ],
        simulated: true
      };

    case 'SUMMARIZE_DOCUMENT':
      return {
        success: true,
        text: `📌 **Executive Summary**:\n• Document contains structured spatial ideas and presentation concepts.\n• Primary focus: Visual brainstorming and clear document organization.\n• Recommended next action: Present via Canvas Show mode.`,
        simulated: true
      };

    case 'GENERATE_PRESENTATION_OUTLINE':
      return {
        success: true,
        text: `📽️ **Presentation Deck Outline (${payload.topic || 'Topic'})**:\n1. Slide 1: Introduction & Vision\n2. Slide 2: Core Spatial Principles\n3. Slide 3: Interactive PDF & Canvas Features\n4. Slide 4: Mental Knowledge Graph Integration\n5. Slide 5: Key Takeaways & Q&A`,
        simulated: true
      };

    case 'CHAT_ASSISTANT':
    default:
      return {
        success: true,
        text: `Hello! I am GemSKW AI powered by **${creds.providerName}** (${creds.selectedModel}). Please configure your API key in the AI Lobby to unlock full generative capabilities!`,
        simulated: true
      };
  }
}
