import { Language } from './types';

export const POPULAR_LANGUAGES = [
  Language.English,
  Language.Spanish,
  Language.French,
  Language.German,
  Language.Chinese,
  Language.Japanese,
  Language.Korean,
  Language.Italian,
  Language.Portuguese,
  Language.Russian,
];

// Map for TTS voice names (using Preview TTS voices)
export const VOICE_MAP: Record<string, string> = {
  // Simplification: Randomly assigning available voices for variety, 
  // in a real app we might map specific voices to genders/languages if the API supported strict locale mapping
  [Language.English]: 'Puck',
  [Language.Spanish]: 'Kore',
  [Language.French]: 'Fenrir',
  [Language.German]: 'Charon',
  [Language.Italian]: 'Zephyr',
  // Default fallbacks
  'default': 'Puck',
};

export const SAMPLE_RATE = 24000;
