export type ScreenId =
  | 'home'
  | 'chat'
  | 'voice'
  | 'studio'
  | 'memory'
  | 'phone'
  | 'tools'
  | 'api'
  | 'permissions'
  | 'settings';

export type AssistantLanguage = 'en' | 'hi' | 'bn';

export type AssistantMode =
  | 'general'
  | 'coding'
  | 'study'
  | 'department'
  | 'trading'
  | 'translation';

export type RobotState = 'idle' | 'listening' | 'thinking' | 'speaking';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  provider?: 'groq' | 'gemini-fallback';
  model?: string;
  mode?: AssistantMode;
  language?: AssistantLanguage;
}

export interface ChatThread {
  id: string;
  title: string;
  updatedAt: string;
  mode: AssistantMode;
  language: AssistantLanguage;
  messages: ChatMessage[];
}

export interface SavedNote {
  id: string;
  title: string;
  content: string;
  category: 'Department' | 'Study' | 'Coding' | 'Personal' | 'Trading';
  updatedAt: string;
}

export interface CustomCommand {
  id: string;
  phrase: string;
  actionType: 'chat_prompt' | 'web_search' | 'open_screen';
  target: string;
}

export interface VoiceRecording {
  id: string;
  name: string;
  createdAt: string;
  durationSec: number;
  mimeType: string;
  base64: string;
  consentGiven: boolean;
}

export interface ReminderItem {
  id: string;
  title: string;
  timeIso: string;
  triggered: boolean;
}

export interface UserPreferences {
  ownerName: string;
  addressAs: string;
  departmentContext: string;
  preferredLanguage: AssistantLanguage;
  preferredModel: string;
  preferredVoiceId: string;
  speechSpeed: number;
  wakeWordEnabled: boolean;
  autoSpeakReplies: boolean;
  hudIntensity: 'subtle' | 'balanced' | 'high';
  reducedMotion: boolean;
}

export interface ServerConfigStatus {
  groqConfigured: boolean;
  elevenLabsConfigured: boolean;
  geminiConfigured: boolean;
  defaultVoiceId: string;
  allowedModels: string[];
}

export interface ElevenLabsVoice {
  voiceId: string;
  name: string;
  category: string;
  accent: string;
  gender: string;
  description: string;
  previewUrl: string;
}
