import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bot,
  Brain,
  Menu,
  MessageSquare,
  Mic,
  Wrench,
} from 'lucide-react';
import {
  AssistantLanguage,
  AssistantMode,
  ChatMessage,
  ChatThread,
  CustomCommand,
  ElevenLabsVoice,
  ReminderItem,
  RobotState,
  SavedNote,
  ScreenId,
  ServerConfigStatus,
  UserPreferences,
  VoiceRecording,
} from './types/ultron';
import { DEFAULT_PREFERENCES, ultronStorage } from './lib/storage';
import { playChime, speakText, stopActiveSpeech } from './lib/speech';
import { NAV_ITEMS, SidebarNav } from './components/SidebarNav';
import { HomeScreen } from './components/screens/HomeScreen';
import { ChatScreen } from './components/screens/ChatScreen';
import { VoiceAssistantScreen } from './components/screens/VoiceAssistantScreen';
import { VoiceStudioScreen } from './components/screens/VoiceStudioScreen';
import { MemoryScreen } from './components/screens/MemoryScreen';
import { PhoneControlScreen } from './components/screens/PhoneControlScreen';
import { ToolsScreen } from './components/screens/ToolsScreen';
import { ApiSettingsScreen } from './components/screens/ApiSettingsScreen';
import { PermissionsScreen } from './components/screens/PermissionsScreen';
import { SettingsApkScreen } from './components/screens/SettingsApkScreen';

const MOBILE_TABS: Array<{
  id: ScreenId;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', icon: Bot },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'voice', label: 'Voice', icon: Mic },
  { id: 'tools', label: 'Tools', icon: Wrench },
  { id: 'memory', label: 'Memory', icon: Brain },
];

export default function App() {
  const [activeScreen, setActiveScreen] = useState<ScreenId>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [preferences, setPreferences] = useState<UserPreferences>(() =>
    ultronStorage.loadPreferences()
  );
  const [threads, setThreads] = useState<ChatThread[]>(() =>
    ultronStorage.loadThreads()
  );
  const [activeThreadId, setActiveThreadId] = useState<string>(
    () => ultronStorage.loadThreads()[0]?.id || ''
  );
  const [notes, setNotes] = useState<SavedNote[]>(() =>
    ultronStorage.loadNotes()
  );
  const [commands, setCommands] = useState<CustomCommand[]>(() =>
    ultronStorage.loadCommands()
  );
  const [reminders, setReminders] = useState<ReminderItem[]>(() =>
    ultronStorage.loadReminders()
  );
  const [recordings, setRecordings] = useState<VoiceRecording[]>(() =>
    ultronStorage.loadRecordings()
  );

  const [configStatus, setConfigStatus] = useState<ServerConfigStatus | null>(null);
  const [voices, setVoices] = useState<ElevenLabsVoice[]>([]);
  const [robotState, setRobotState] = useState<RobotState>('idle');
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState('');
  const [lastTranscript, setLastTranscript] = useState('');
  const [lastReply, setLastReply] = useState('');
  const [activeReminderToast, setActiveReminderToast] = useState('');

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Sync to localStorage
  useEffect(() => {
    ultronStorage.savePreferences(preferences);
  }, [preferences]);
  useEffect(() => {
    ultronStorage.saveThreads(threads);
  }, [threads]);
  useEffect(() => {
    ultronStorage.saveNotes(notes);
  }, [notes]);
  useEffect(() => {
    ultronStorage.saveCommands(commands);
  }, [commands]);
  useEffect(() => {
    ultronStorage.saveReminders(reminders);
  }, [reminders]);
  useEffect(() => {
    ultronStorage.saveRecordings(recordings);
  }, [recordings]);

  const refreshConfigStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/config/status');
      if (res.ok) {
        const data = (await res.json()) as ServerConfigStatus;
        setConfigStatus(data);
        if (data.defaultVoiceId) {
          setPreferences((prev) =>
            prev.preferredVoiceId ? prev : { ...prev, preferredVoiceId: data.defaultVoiceId }
          );
        }
      }
    } catch {
      // ignore offline
    }
  }, []);

  const refreshVoices = useCallback(async () => {
    try {
      const res = await fetch('/api/voices');
      if (res.ok) {
        const data = (await res.json()) as {
          configured: boolean;
          voices?: ElevenLabsVoice[];
        };
        if (data.configured && Array.isArray(data.voices)) {
          setVoices(data.voices);
        } else {
          setVoices([]);
        }
      }
    } catch {
      setVoices([]);
    }
  }, []);

  useEffect(() => {
    void refreshConfigStatus();
    void refreshVoices();
  }, [refreshConfigStatus, refreshVoices]);

  // Real reminder scheduler
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = Date.now();
      setReminders((prev) => {
        let changed = false;
        const next = prev.map((r) => {
          if (!r.triggered && new Date(r.timeIso).getTime() <= now) {
            changed = true;
            playChime();
            setActiveReminderToast(`Reminder for ${preferences.addressAs}: ${r.title}`);
            if (
              typeof Notification !== 'undefined' &&
              Notification.permission === 'granted'
            ) {
              new Notification('ULTRON AI Reminder', { body: r.title });
            }
            return { ...r, triggered: true };
          }
          return r;
        });
        return changed ? next : prev;
      });
    }, 5000);
    return () => window.clearInterval(id);
  }, [preferences.addressAs]);

  const updatePreferences = (patch: Partial<UserPreferences>) => {
    setPreferences((prev) => ({ ...prev, ...patch }));
  };

  const handleStopSpeech = useCallback(() => {
    stopActiveSpeech(audioRef);
    setRobotState((prev) => (prev === 'speaking' ? 'idle' : prev));
  }, []);

  const handleSpeak = useCallback(
    async (text: string, language: AssistantLanguage) => {
      setRobotState('speaking');
      await speakText({
        text,
        language,
        voiceId: preferences.preferredVoiceId || undefined,
        speed: preferences.speechSpeed,
        elevenLabsConfigured: Boolean(configStatus?.elevenLabsConfigured),
        audioRef,
        onStart: () => setRobotState('speaking'),
        onEnd: () => setRobotState('idle'),
      });
    },
    [
      preferences.preferredVoiceId,
      preferences.speechSpeed,
      configStatus?.elevenLabsConfigured,
    ]
  );

  const createThread = (mode: AssistantMode = 'general', initialTitle = 'New conversation') => {
    const newThread: ChatThread = {
      id: `thr-${Date.now()}`,
      title: initialTitle,
      updatedAt: new Date().toISOString(),
      mode,
      language: preferences.preferredLanguage,
      messages: [],
    };
    setThreads((prev) => [newThread, ...prev]);
    setActiveThreadId(newThread.id);
    return newThread.id;
  };

  const sendMessage = useCallback(
    async (
      content: string,
      mode: AssistantMode = 'general',
      language: AssistantLanguage = preferences.preferredLanguage,
      autoSpeak = false
    ) => {
      setChatError('');
      setLastTranscript(content);

      let targetThreadId = activeThreadId;
      const existing = threads.find((t) => t.id === targetThreadId);

      const userMsg: ChatMessage = {
        id: `m-u-${Date.now()}`,
        role: 'user',
        content,
        timestamp: new Date().toISOString(),
        mode,
        language,
      };

      const historyMessages = existing ? [...existing.messages, userMsg] : [userMsg];

      if (!existing) {
        targetThreadId = `thr-${Date.now()}`;
        const newThread: ChatThread = {
          id: targetThreadId,
          title: content.slice(0, 42),
          updatedAt: userMsg.timestamp,
          mode,
          language,
          messages: [userMsg],
        };
        setThreads((prev) => [newThread, ...prev]);
        setActiveThreadId(targetThreadId);
      } else {
        setThreads((prev) =>
          prev.map((t) =>
            t.id === targetThreadId
              ? {
                  ...t,
                  title: t.messages.length === 0 ? content.slice(0, 42) : t.title,
                  updatedAt: userMsg.timestamp,
                  mode,
                  language,
                  messages: [...t.messages, userMsg],
                }
              : t
          )
        );
      }

      setIsSending(true);
      setRobotState('thinking');

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: historyMessages.slice(-20).map((m) => ({
              role: m.role,
              content: m.content,
            })),
            model: preferences.preferredModel,
            language,
            mode,
            ownerName: preferences.ownerName,
            addressAs: preferences.addressAs,
            customPreferences: preferences.departmentContext,
          }),
        });

        const data = (await res.json()) as {
          reply?: string;
          provider?: 'groq' | 'gemini-fallback';
          model?: string;
          error?: string;
        };

        if (!res.ok || !data.reply) {
          setChatError(data.error || 'Could not reach ULTRON AI backend.');
          setRobotState('idle');
          return;
        }

        const assistantMsg: ChatMessage = {
          id: `m-a-${Date.now()}`,
          role: 'assistant',
          content: data.reply,
          timestamp: new Date().toISOString(),
          provider: data.provider,
          model: data.model,
          mode,
          language,
        };

        setLastReply(data.reply);
        setThreads((prev) =>
          prev.map((t) =>
            t.id === targetThreadId
              ? {
                  ...t,
                  updatedAt: assistantMsg.timestamp,
                  messages: [...t.messages, assistantMsg],
                }
              : t
          )
        );

        if (autoSpeak || preferences.autoSpeakReplies) {
          await handleSpeak(data.reply, language);
        } else {
          setRobotState('idle');
        }
      } catch {
        setChatError('Network error communicating with ULTRON server.');
        setRobotState('idle');
      } finally {
        setIsSending(false);
      }
    },
    [activeThreadId, threads, preferences, handleSpeak]
  );

  const handleQuickPrompt = (prompt: string, mode: AssistantMode = 'general') => {
    const lower = prompt.trim().toLowerCase();
    const matchedCmd = commands.find((c) => lower.includes(c.phrase.toLowerCase()));
    if (matchedCmd) {
      handleRunCommand(matchedCmd);
      return;
    }
    setActiveScreen('chat');
    void sendMessage(prompt, mode, preferences.preferredLanguage, false);
  };

  const handleRunCommand = (cmd: CustomCommand) => {
    if (cmd.actionType === 'open_screen') {
      const valid = NAV_ITEMS.some((i) => i.id === cmd.target);
      if (valid) setActiveScreen(cmd.target as ScreenId);
    } else if (cmd.actionType === 'web_search') {
      setActiveScreen('phone');
      setActiveReminderToast(`Open Web Search launcher for: ${cmd.target}`);
    } else {
      setActiveScreen('chat');
      void sendMessage(cmd.target, 'general', preferences.preferredLanguage, false);
    }
  };

  const handleClearAllMemory = () => {
    ultronStorage.clearAll();
    setThreads([]);
    setActiveThreadId('');
    setNotes([]);
    setCommands([]);
    setReminders([]);
    setRecordings([]);
    setPreferences(DEFAULT_PREFERENCES);
    setLastReply('');
    setLastTranscript('');
  };

  const activeNavMeta = NAV_ITEMS.find((i) => i.id === activeScreen) || NAV_ITEMS[0];

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[#090A0D] text-[#EDF0F6]">
      <SidebarNav
        activeScreen={activeScreen}
        onSelect={setActiveScreen}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        ownerName={preferences.ownerName}
        addressAs={preferences.addressAs}
      />

      <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
        {/* Clean compact top bar */}
        <header className="h-14 lg:h-16 px-4 sm:px-6 border-b border-[#D4DCEA]/10 bg-[#0B0D12]/95 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden min-h-[40px] min-w-[40px] -ml-2 flex items-center justify-center rounded-lg text-[#CFD5E1] hover:bg-[#161922]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-display text-base sm:text-lg font-semibold text-[#EDF0F6] truncate">
              {activeNavMeta.label}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setActiveScreen('voice')}
            className="min-h-[38px] px-3.5 rounded-lg bg-[#E11D2E] hover:bg-[#C81727] text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <Mic className="w-3.5 h-3.5" />
            <span>Talk to Ultron</span>
          </button>
        </header>

        {activeReminderToast && (
          <div className="px-4 py-2.5 bg-[#2A1014] border-b border-[#E11D2E]/40 text-xs text-[#F8C2C7] flex items-center justify-between gap-4 shrink-0">
            <span>{activeReminderToast}</span>
            <button
              type="button"
              onClick={() => setActiveReminderToast('')}
              className="text-white hover:underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Active screen viewport */}
        <main
          className={`flex-1 min-h-0 ${
            activeScreen === 'chat' ? 'overflow-hidden' : 'overflow-y-auto'
          } pb-16 lg:pb-0`}
        >
          {activeScreen === 'home' && (
            <HomeScreen
              robotState={robotState}
              preferences={preferences}
              configStatus={configStatus}
              onNavigate={setActiveScreen}
              onQuickPrompt={handleQuickPrompt}
              onSetRobotPreviewState={setRobotState}
              audioLevel={0}
              lastReply={lastReply}
            />
          )}

          {activeScreen === 'chat' && (
            <ChatScreen
              threads={threads}
              activeThreadId={activeThreadId}
              onSelectThread={setActiveThreadId}
              onNewThread={(m) => createThread(m)}
              onDeleteThread={(id) => {
                setThreads((prev) => prev.filter((t) => t.id !== id));
                if (activeThreadId === id) setActiveThreadId('');
              }}
              onSendMessage={(content, mode, lang) =>
                sendMessage(content, mode, lang, false)
              }
              onSpeak={(text, lang) => void handleSpeak(text, lang)}
              onStopSpeech={handleStopSpeech}
              isSending={isSending}
              isSpeaking={robotState === 'speaking'}
              preferences={preferences}
              onUpdatePreferences={updatePreferences}
              configStatus={configStatus}
              chatError={chatError}
            />
          )}

          {activeScreen === 'voice' && (
            <VoiceAssistantScreen
              robotState={robotState}
              preferences={preferences}
              onUpdatePreferences={updatePreferences}
              configStatus={configStatus}
              voices={voices}
              audioLevel={0}
              onVoiceTurn={(transcript) =>
                sendMessage(
                  transcript,
                  'general',
                  preferences.preferredLanguage,
                  true
                )
              }
              onStopSpeech={handleStopSpeech}
              onSetRobotState={setRobotState}
              lastTranscript={lastTranscript}
              lastReply={lastReply}
            />
          )}

          {activeScreen === 'studio' && (
            <VoiceStudioScreen
              recordings={recordings}
              onAddRecording={(rec) => setRecordings((prev) => [rec, ...prev])}
              onDeleteRecording={(id) =>
                setRecordings((prev) => prev.filter((r) => r.id !== id))
              }
              preferences={preferences}
              onUpdatePreferences={updatePreferences}
              configStatus={configStatus}
              voices={voices}
              onRefreshVoices={refreshVoices}
            />
          )}

          {activeScreen === 'memory' && (
            <MemoryScreen
              preferences={preferences}
              onUpdatePreferences={updatePreferences}
              notes={notes}
              onAddNote={(n) =>
                setNotes((prev) => [
                  { ...n, id: `note-${Date.now()}`, updatedAt: new Date().toISOString() },
                  ...prev,
                ])
              }
              onDeleteNote={(id) => setNotes((prev) => prev.filter((n) => n.id !== id))}
              commands={commands}
              onAddCommand={(c) =>
                setCommands((prev) => [{ ...c, id: `cmd-${Date.now()}` }, ...prev])
              }
              onDeleteCommand={(id) =>
                setCommands((prev) => prev.filter((c) => c.id !== id))
              }
              onRunCommand={handleRunCommand}
              threads={threads}
              onClearThreads={() => {
                setThreads([]);
                setActiveThreadId('');
              }}
              onDeleteThread={(id) => {
                setThreads((prev) => prev.filter((t) => t.id !== id));
                if (activeThreadId === id) setActiveThreadId('');
              }}
              onClearAllMemory={handleClearAllMemory}
            />
          )}

          {activeScreen === 'phone' && (
            <PhoneControlScreen
              reminders={reminders}
              onAddReminder={(title, timeIso) =>
                setReminders((prev) => [
                  { id: `rem-${Date.now()}`, title, timeIso, triggered: false },
                  ...prev,
                ])
              }
              onDeleteReminder={(id) =>
                setReminders((prev) => prev.filter((r) => r.id !== id))
              }
              onNavigate={setActiveScreen}
            />
          )}

          {activeScreen === 'tools' && (
            <ToolsScreen
              preferences={preferences}
              onSpeak={(text, lang) => void handleSpeak(text, lang)}
            />
          )}

          {activeScreen === 'api' && (
            <ApiSettingsScreen
              configStatus={configStatus}
              onRefreshStatus={refreshConfigStatus}
              preferences={preferences}
              onUpdatePreferences={updatePreferences}
            />
          )}

          {activeScreen === 'permissions' && <PermissionsScreen />}

          {activeScreen === 'settings' && (
            <SettingsApkScreen
              preferences={preferences}
              onUpdatePreferences={updatePreferences}
              onResetAllData={handleClearAllMemory}
            />
          )}
        </main>

        {/* Mobile thumb-zone bottom bar (compact <= 64px to stay under 15% mobile height cap) */}
        <nav
          aria-label="Mobile quick navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 pb-safe bg-[#0C0E13]/95 backdrop-blur-md border-t border-[#D4DCEA]/10 grid grid-cols-5 items-center"
        >
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeScreen === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveScreen(tab.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                  active ? 'text-[#E11D2E]' : 'text-[#98A1B1]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
