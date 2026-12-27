import {
  ChatThread,
  CustomCommand,
  ReminderItem,
  SavedNote,
  UserPreferences,
  VoiceRecording,
} from '../types/ultron';

const STORAGE_KEYS = {
  preferences: 'ultron_preferences_v1',
  threads: 'ultron_threads_v1',
  notes: 'ultron_notes_v1',
  commands: 'ultron_commands_v1',
  reminders: 'ultron_reminders_v1',
  recordings: 'ultron_recordings_v1',
} as const;

export const DEFAULT_PREFERENCES: UserPreferences = {
  ownerName: 'Mahi',
  addressAs: 'Boss',
  departmentContext: 'Assistant Professor department coordination, lecture planning, notices, and academic Q&A.',
  preferredLanguage: 'en',
  preferredModel: 'llama-3.3-70b-versatile',
  preferredVoiceId: '',
  speechSpeed: 1.0,
  wakeWordEnabled: false,
  autoSpeakReplies: true,
  hudIntensity: 'balanced',
  reducedMotion: false,
};

export const DEFAULT_COMMANDS: CustomCommand[] = [
  {
    id: 'cmd-dept-notice',
    phrase: 'draft department notice',
    actionType: 'chat_prompt',
    target: 'Draft a formal Assistant Professor department notice with subject, date placeholder, instructions, and sign-off.',
  },
  {
    id: 'cmd-voice-studio',
    phrase: 'open voice studio',
    actionType: 'open_screen',
    target: 'studio',
  },
  {
    id: 'cmd-trading-risk',
    phrase: 'explain risk management',
    actionType: 'chat_prompt',
    target: 'Explain position sizing and risk-reward ratios in plain language for trading education.',
  },
  {
    id: 'cmd-moto-guide',
    phrase: 'search motorola edge 60 fusion specs',
    actionType: 'web_search',
    target: 'Motorola Edge 60 Fusion Android specifications',
  },
];

export const DEFAULT_NOTES: SavedNote[] = [
  {
    id: 'note-welcome',
    title: 'Department Quick Template',
    content: 'Use AI Tools -> Department Helper to draft notices, weekly lecture outlines, viva rubrics, and formal memos in English, Hindi, or Bengali.',
    category: 'Department',
    updatedAt: new Date().toISOString(),
  },
];

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export const ultronStorage = {
  loadPreferences: () => ({ ...DEFAULT_PREFERENCES, ...safeRead<Partial<UserPreferences>>(STORAGE_KEYS.preferences, {}) }),
  savePreferences: (prefs: UserPreferences) => safeWrite(STORAGE_KEYS.preferences, prefs),

  loadThreads: () => safeRead<ChatThread[]>(STORAGE_KEYS.threads, []),
  saveThreads: (threads: ChatThread[]) => safeWrite(STORAGE_KEYS.threads, threads.slice(0, 30)),

  loadNotes: () => safeRead<SavedNote[]>(STORAGE_KEYS.notes, DEFAULT_NOTES),
  saveNotes: (notes: SavedNote[]) => safeWrite(STORAGE_KEYS.notes, notes),

  loadCommands: () => safeRead<CustomCommand[]>(STORAGE_KEYS.commands, DEFAULT_COMMANDS),
  saveCommands: (commands: CustomCommand[]) => safeWrite(STORAGE_KEYS.commands, commands),

  loadReminders: () => safeRead<ReminderItem[]>(STORAGE_KEYS.reminders, []),
  saveReminders: (reminders: ReminderItem[]) => safeWrite(STORAGE_KEYS.reminders, reminders),

  loadRecordings: () => safeRead<VoiceRecording[]>(STORAGE_KEYS.recordings, []),
  saveRecordings: (recordings: VoiceRecording[]) => safeWrite(STORAGE_KEYS.recordings, recordings.slice(0, 8)),

  clearAll: () => {
    Object.values(STORAGE_KEYS).forEach((k) => {
      try {
        window.localStorage.removeItem(k);
      } catch {
        // ignore
      }
    });
  },
};
