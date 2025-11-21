import { GoogleGenAI, Type } from "@google/genai";
import { DictionaryResult, Language, StoryResult } from "../types";
import { SAMPLE_RATE, VOICE_MAP } from "../constants";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Look up a word/phrase.
 * Handles translation (if input is native), definition, examples, and usage note.
 */
export const lookupWord = async (
  text: string,
  nativeLang: string,
  targetLang: string
): Promise<Omit<DictionaryResult, 'id' | 'timestamp' | 'imageUrl'>> => {
  
  const prompt = `
    Act as a bilingual dictionary engine.
    Input text: "${text}"
    User Native Language: "${nativeLang}"
    Target Language: "${targetLang}"

    Task:
    1. Identify if the input text is in the Native Language or Target Language.
    2. If the input is in Native Language, translate it to the Target Language first. This translated word/phrase is the main "word".
    3. If the input is in Target Language, keep it as the main "word".
    4. Provide a natural language definition of the "word" in the Native Language.
    5. Provide 2 example sentences using the "word" in the Target Language, with translations in the Native Language.
    6. Write a "usageNote" in the Native Language. This should be fun, lively, and casual (like a friend explaining it). Explain cultural nuance, tone, or common confusion. Be concise. No greetings.

    Return the response in JSON format.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          word: { type: Type.STRING, description: "The word or phrase in the target language." },
          phonetic: { type: Type.STRING, description: "Phonetic pronunciation guide (IPA or simple)." },
          definition: { type: Type.STRING, description: "Definition in native language." },
          examples: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                target: { type: Type.STRING },
                native: { type: Type.STRING },
              }
            }
          },
          usageNote: { type: Type.STRING, description: "Fun, casual usage explanation." }
        },
        required: ["word", "definition", "examples", "usageNote"]
      }
    }
  });

  // Robust JSON parsing
  let jsonText = response.text || "{}";
  // Remove markdown code blocks if present (sometimes happens even with mimeType json)
  jsonText = jsonText.replace(/^```json\s*/, "").replace(/\s*```$/, "");
  
  try {
      return JSON.parse(jsonText);
  } catch (e) {
      console.error("Failed to parse JSON", jsonText);
      throw new Error("Failed to parse dictionary response");
  }
};

/**
 * Generate an image for the word.
 */
export const generateWordImage = async (word: string): Promise<string | undefined> => {
  try {
    const prompt = `A bright, fun, vector-art style illustration representing the concept of "${word}". Minimalist, colorful, iconic, pop art style. White background.`;
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: prompt,
      config: {
        // Using flash image, so no special config needed for aspect ratio/size in basic tier usually, 
        // but we can try to guide it via prompt.
      }
    });

    // Extract image
    for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData && part.inlineData.data) {
            return part.inlineData.data;
        }
    }
    return undefined;
  } catch (e) {
    console.error("Image generation failed", e);
    return undefined;
  }
};

/**
 * Generate Audio (TTS) for a text in the target language.
 * Returns an AudioBuffer.
 */
export const generateAudio = async (text: string, language: string): Promise<AudioBuffer> => {
  if (!text || !text.trim()) {
      throw new Error("Text is empty");
  }
  
  const voiceName = VOICE_MAP[language] || VOICE_MAP['default'];
  
  try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-preview-tts',
        contents: { parts: [{ text: text }] }, // Explicit structure
        config: {
          responseModalities: ['AUDIO'] as any, // Explicit string literal to avoid Enum issues
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        // If no audio data, it might be because the model returned text error or something else
        console.error("TTS Response structure unexpected:", response);
        throw new Error("No audio data received from API");
      }

      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: SAMPLE_RATE });
      const audioData = decodeBase64(base64Audio);
      return await decodeAudioData(audioData, audioContext);
  } catch (e: any) {
      console.error("TTS Generation Error:", e);
      throw e;
  }
};

/**
 * Helper: Decode Base64 to Uint8Array
 */
function decodeBase64(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

/**
 * Helper: Decode Audio Data (Raw PCM to AudioBuffer)
 * Note: The TTS API returns raw PCM. We need to wrap it in a buffer.
 */
async function decodeAudioData(
    data: Uint8Array,
    ctx: AudioContext
): Promise<AudioBuffer> {
    // PCM data from Gemini TTS is typically 16-bit little-endian
    const dataInt16 = new Int16Array(data.buffer);
    const numChannels = 1;
    const frameCount = dataInt16.length; 
    
    const buffer = ctx.createBuffer(numChannels, frameCount, SAMPLE_RATE);
    const channelData = buffer.getChannelData(0);
    
    for (let i = 0; i < frameCount; i++) {
        // Convert int16 to float [-1.0, 1.0]
        channelData[i] = dataInt16[i] / 32768.0;
    }
    
    return buffer;
}

/**
 * Generate a story from a list of words.
 */
export const generateStoryFromWords = async (
  words: string[],
  nativeLang: string,
  targetLang: string
): Promise<StoryResult> => {
  const wordList = words.join(", ");
  const prompt = `
    Write a short, creative, and funny story in ${targetLang} that uses the following words/phrases: [${wordList}].
    Highlight the used words in the text (e.g., by wrapping them in asterisks *word*).
    After the story, provide a translation in ${nativeLang}.
    
    Return JSON:
    {
      "title": "Title in Target Language",
      "content": "The story content...",
      "translation": "The full translation..."
    }
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          content: { type: Type.STRING },
          translation: { type: Type.STRING },
        }
      }
    }
  });

  let jsonText = response.text || "{}";
  jsonText = jsonText.replace(/^```json\s*/, "").replace(/\s*```$/, "");

  try {
    return JSON.parse(jsonText);
  } catch (e) {
    console.error("Failed to parse Story JSON", jsonText);
    throw new Error("Failed to generate story");
  }
};
