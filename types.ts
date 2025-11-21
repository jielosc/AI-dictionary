export enum Language {
  English = 'English',
  Spanish = 'Spanish',
  French = 'French',
  German = 'German',
  Chinese = 'Chinese (Mandarin)',
  Japanese = 'Japanese',
  Korean = 'Korean',
  Italian = 'Italian',
  Portuguese = 'Portuguese',
  Russian = 'Russian',
}

export interface ExampleSentence {
  target: string;
  native: string;
}

export interface DictionaryResult {
  id: string; // unique ID for notebook
  word: string; // The word/phrase in target language
  phonetic?: string; // Optional phonetic pronunciation
  definition: string; // In native language
  examples: ExampleSentence[];
  usageNote: string; // Fun explanation
  imageUrl?: string; // Base64 image data
  timestamp: number;
}

export interface StoryResult {
  title: string;
  content: string; // The story text
  translation: string; // Native translation
}

export type ViewMode = 'home' | 'notebook' | 'study' | 'story';
