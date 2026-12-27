import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Download,
  Mic,
  Plus,
  Send,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  AssistantLanguage,
  AssistantMode,
  ChatThread,
  ServerConfigStatus,
  UserPreferences,
} from '../../types/ultron';
import { createSpeechRecognition, getBcp47Language } from '../../lib/speech';

interface ChatScreenProps {
  threads: ChatThread[];
  activeThreadId: string;
  onSelectThread: (id: string) => void;
  onNewThread: (mode?: AssistantMode) => void;
  onDeleteThread: (id: string) => void;
  onSendMessage: (content: string, mode: AssistantMode, language: AssistantLanguage) => Promise<void>;
  onSpeak: (text: string, language: AssistantLanguage) => void;
  onStopSpeech: () => void;
  isSending: boolean;
  isSpeaking: boolean;
  preferences: UserPreferences;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  configStatus: ServerConfigStatus | null;
  chatError: string;
}

const MODES: Array<{ id: AssistantMode; label: string }> = [
  { id: 'general', label: 'General' },
  { id: 'department', label: 'Department' },
  { id: 'coding', label: 'Coding' },
  { id: 'study', label: 'Study' },
  { id: 'trading', label: 'Trading Edu' },
  { id: 'translation', label: 'Translate' },
];

const LANGUAGES: Array<{ id: AssistantLanguage; label: string }> = [
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'Hindi' },
  { id: 'bn', label: 'Bengali' },
];

export const ChatScreen: React.FC<ChatScreenProps> = ({
  threads,
  activeThreadId,
  onSelectThread,
  onNewThread,
  onDeleteThread,
  onSendMessage,
  onSpeak,
  onStopSpeech,
  isSending,
  isSpeaking,
  preferences,
  onUpdatePreferences,
  configStatus,
  chatError,
}) => {
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<AssistantMode>('general');
  const [listening, setListening] = useState(false);
  const [dictateError, setDictateError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const activeThread = threads.find((t) => t.id === activeThreadId) || threads[0] || null;

  useEffect(() => {
    if (activeThread) {
      setMode(activeThread.mode);
    }
  }, [activeThread?.id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeThread?.messages.length, isSending]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isSending) return;
    setInput('');
    await onSendMessage(trimmed, mode, preferences.preferredLanguage);
  };

  const handleDictate = () => {
    setDictateError('');
    const rec = createSpeechRecognition();
    if (!rec) {
      setDictateError('Speech recognition is not supported in this browser. Try Chrome or Edge.');
      return;
    }
    rec.lang = getBcp47Language(preferences.preferredLanguage);
    rec.continuous = false;
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (ev) => {
      const text = ev.results?.[0]?.[0]?.transcript || '';
      if (text) setInput((prev) => (prev ? `${prev} ${text}` : text));
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  };

  const handleExportThread = () => {
    if (!activeThread) return;
    const lines = [
      `# ${activeThread.title}`,
      `Updated: ${new Date(activeThread.updatedAt).toLocaleString()}`,
      `Mode: ${activeThread.mode}`,
      '',
      ...activeThread.messages.map(
        (m) => `## ${m.role === 'user' ? preferences.addressAs : 'ULTRON AI'}\n${m.content}\n`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ultron-chat-${activeThread.id.slice(0, 8)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const models = configStatus?.allowedModels?.length
    ? configStatus.allowedModels
    : [
        'llama-3.3-70b-versatile',
        'llama-3.1-8b-instant',
        'mixtral-8x7b-32768',
        'deepseek-r1-distill-llama-70b',
      ];

  return (
    <div className="h-full flex flex-col lg:flex-row overflow-hidden">
      {/* Thread list rail */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-[#D4DCEA]/10 bg-[#0D0F15]">
        <div className="p-4 border-b border-[#D4DCEA]/10 flex items-center justify-between gap-2">
          <span className="font-display text-sm font-semibold text-[#EDF0F6]">
            Conversations
          </span>
          <button
            type="button"
            onClick={() => onNewThread(mode)}
            className="min-h-[34px] px-2.5 rounded-lg bg-[#1A1D26] hover:bg-[#232734] text-xs font-medium text-[#EDF0F6] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {threads.length === 0 ? (
            <p className="p-3 text-xs text-[#707889]">
              Your conversations will appear here.
            </p>
          ) : (
            threads.map((thread) => {
              const active = activeThread?.id === thread.id;
              return (
                <div
                  key={thread.id}
                  className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg transition-colors ${
                    active
                      ? 'bg-[#1A1D26] text-[#EDF0F6]'
                      : 'text-[#98A1B1] hover:bg-[#14171F] hover:text-[#EDF0F6]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectThread(thread.id)}
                    className="flex-1 min-w-0 text-left"
                  >
                    <div className="text-sm font-medium truncate">{thread.title}</div>
                    <div className="text-[11px] text-[#707889] capitalize">
                      {thread.mode} · {thread.messages.length} msgs
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteThread(thread.id)}
                    aria-label="Delete conversation"
                    className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 text-[#707889] hover:text-[#E11D2E] transition-opacity"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* Main chat viewport */}
      <div className="flex-1 min-w-0 flex flex-col h-full">
        {/* Toolbar */}
        <div className="px-4 sm:px-6 py-3 border-b border-[#D4DCEA]/10 bg-[#0D0F15]/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 overflow-x-auto max-w-full pb-1 sm:pb-0">
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#14171F] border border-[#D4DCEA]/10">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                    mode === m.id
                      ? 'bg-[#E11D2E] text-white'
                      : 'text-[#98A1B1] hover:text-[#EDF0F6]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              aria-label="Language"
              value={preferences.preferredLanguage}
              onChange={(e) =>
                onUpdatePreferences({
                  preferredLanguage: e.target.value as AssistantLanguage,
                })
              }
              className="min-h-[36px] px-2.5 rounded-lg bg-[#14171F] border border-[#D4DCEA]/12 text-xs text-[#EDF0F6] focus:outline-none focus:border-[#E11D2E]"
            >
              {LANGUAGES.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Groq Model"
              value={preferences.preferredModel}
              onChange={(e) =>
                onUpdatePreferences({ preferredModel: e.target.value })
              }
              className="min-h-[36px] px-2.5 rounded-lg bg-[#14171F] border border-[#D4DCEA]/12 text-xs font-mono text-[#CFD5E1] focus:outline-none focus:border-[#E11D2E] max-w-[190px]"
            >
              {models.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => onNewThread(mode)}
              className="lg:hidden min-h-[36px] px-2.5 rounded-lg bg-[#1A1D26] text-xs font-medium text-[#EDF0F6] inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New</span>
            </button>

            {activeThread && activeThread.messages.length > 0 && (
              <button
                type="button"
                onClick={handleExportThread}
                title="Export Markdown"
                className="min-h-[36px] px-2.5 rounded-lg bg-[#14171F] hover:bg-[#1E222D] border border-[#D4DCEA]/12 text-xs text-[#CFD5E1] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Export</span>
              </button>
            )}
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 space-y-6">
          {!configStatus?.groqConfigured && configStatus?.geminiConfigured && (
            <div className="max-w-3xl mx-auto p-3.5 rounded-xl bg-[#161922] border border-[#D4DCEA]/12 text-xs text-[#98A1B1]">
              Running with server-side Gemini fallback until <span className="font-mono text-[#EDF0F6]">GROQ_API_KEY</span> is added in Secrets.
            </div>
          )}

          {(!activeThread || activeThread.messages.length === 0) && (
            <div className="max-w-xl mx-auto py-16 text-center space-y-3">
              <h2 className="font-display text-2xl font-semibold text-[#EDF0F6]">
                How can I help, {preferences.addressAs}?
              </h2>
              <p className="text-sm text-[#98A1B1]">
                Choose a mode above — including Department coordination, Coding, Study,
                Trading Education, or Translation — and ask in English, Hindi, or Bengali.
              </p>
            </div>
          )}

          {activeThread?.messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`max-w-3xl mx-auto flex flex-col ${
                  isUser ? 'items-end' : 'items-start'
                }`}
              >
                <div className="text-[11px] text-[#707889] mb-1 px-1 flex items-center gap-2">
                  <span>{isUser ? preferences.addressAs : 'ULTRON AI'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {new Date(msg.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  {msg.provider && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{msg.provider === 'groq' ? 'Groq' : 'Gemini fallback'}</span>
                    </>
                  )}
                </div>

                <div
                  className={`rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap max-w-[92%] sm:max-w-[85%] ${
                    isUser
                      ? 'bg-[#E11D2E] text-white'
                      : 'metallic-panel text-[#EDF0F6]'
                  }`}
                >
                  {msg.content}
                </div>

                {!isUser && (
                  <div className="mt-1.5 flex items-center gap-3 px-1">
                    <button
                      type="button"
                      onClick={() =>
                        isSpeaking
                          ? onStopSpeech()
                          : onSpeak(msg.content, msg.language || preferences.preferredLanguage)
                      }
                      className="text-xs text-[#98A1B1] hover:text-[#EDF0F6] inline-flex items-center gap-1"
                    >
                      {isSpeaking ? (
                        <>
                          <Square className="w-3 h-3 text-[#E11D2E]" />
                          <span>Stop</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Listen</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(msg.id, msg.content)}
                      className="text-xs text-[#98A1B1] hover:text-[#EDF0F6] inline-flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" />
                      <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {isSending && (
            <div className="max-w-3xl mx-auto">
              <div className="inline-flex items-center gap-2 px-4 py-3 rounded-xl metallic-panel text-sm text-[#98A1B1]">
                <span>Thinking for {preferences.addressAs}...</span>
              </div>
            </div>
          )}

          {(chatError || dictateError) && (
            <div className="max-w-3xl mx-auto p-3.5 rounded-xl bg-[#2A1014] border border-[#E11D2E]/40 text-sm text-[#F8C2C7]">
              {chatError || dictateError}
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Input bar */}
        <form
          onSubmit={handleSubmit}
          className="px-4 sm:px-6 py-3 border-t border-[#D4DCEA]/10 bg-[#0D0F15] shrink-0"
        >
          <div className="max-w-3xl mx-auto flex items-end gap-2">
            <button
              type="button"
              onClick={handleDictate}
              aria-label="Dictate message"
              className={`min-h-[46px] min-w-[46px] rounded-xl border flex items-center justify-center transition-colors shrink-0 ${
                listening
                  ? 'bg-[#E11D2E] border-[#E11D2E] text-white'
                  : 'bg-[#14171F] border-[#D4DCEA]/15 text-[#CFD5E1] hover:border-[#E11D2E]/60'
              }`}
            >
              <Mic className="w-4 h-4" />
            </button>
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void handleSubmit();
                }
              }}
              placeholder={`Message ULTRON (${mode})...`}
              className="flex-1 min-w-0 min-h-[46px] max-h-36 resize-none px-4 py-3 rounded-xl bg-[#14171F] border border-[#D4DCEA]/15 focus:border-[#E11D2E]/70 focus:outline-none text-sm text-[#EDF0F6] placeholder-[#6D7586]"
            />
            <button
              type="submit"
              disabled={!input.trim() || isSending}
              className="min-h-[46px] px-4 rounded-xl bg-[#E11D2E] hover:bg-[#C81727] disabled:opacity-45 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
