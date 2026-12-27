import React, { useState } from 'react';
import { Download, Plus, Trash2 } from 'lucide-react';
import {
  ChatThread,
  CustomCommand,
  SavedNote,
  ScreenId,
  UserPreferences,
} from '../../types/ultron';

interface MemoryScreenProps {
  preferences: UserPreferences;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  notes: SavedNote[];
  onAddNote: (note: Omit<SavedNote, 'id' | 'updatedAt'>) => void;
  onDeleteNote: (id: string) => void;
  commands: CustomCommand[];
  onAddCommand: (cmd: Omit<CustomCommand, 'id'>) => void;
  onDeleteCommand: (id: string) => void;
  onRunCommand: (cmd: CustomCommand) => void;
  threads: ChatThread[];
  onClearThreads: () => void;
  onDeleteThread: (id: string) => void;
  onClearAllMemory: () => void;
}

export const MemoryScreen: React.FC<MemoryScreenProps> = ({
  preferences,
  onUpdatePreferences,
  notes,
  onAddNote,
  onDeleteNote,
  commands,
  onAddCommand,
  onDeleteCommand,
  onRunCommand,
  threads,
  onClearThreads,
  onDeleteThread,
  onClearAllMemory,
}) => {
  const [tab, setTab] = useState<'notes' | 'commands' | 'preferences' | 'history'>('notes');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteCategory, setNoteCategory] = useState<SavedNote['category']>('Department');

  const [cmdPhrase, setCmdPhrase] = useState('');
  const [cmdType, setCmdType] = useState<CustomCommand['actionType']>('chat_prompt');
  const [cmdTarget, setCmdTarget] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const exportMemoryJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      preferences,
      notes,
      commands,
      threads,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ultron-memory-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#EDF0F6]">
            AI Memory
          </h1>
          <p className="mt-1 text-sm text-[#98A1B1]">
            Saved locally in your browser: owner preferences, department notes,
            custom commands, and conversation archives.
          </p>
        </div>

        <button
          type="button"
          onClick={exportMemoryJson}
          className="min-h-[42px] px-4 rounded-lg bg-[#1A1D26] hover:bg-[#232734] border border-[#D4DCEA]/15 text-xs font-medium text-[#EDF0F6] inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>Export JSON</span>
        </button>
      </div>

      {/* Tab selector */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#12151C] border border-[#D4DCEA]/10">
        {(
          [
            { id: 'notes', label: `Notes (${notes.length})` },
            { id: 'commands', label: `Commands (${commands.length})` },
            { id: 'preferences', label: 'Preferences' },
            { id: 'history', label: `History (${threads.length})` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              tab === item.id
                ? 'bg-[#E11D2E] text-white'
                : 'text-[#98A1B1] hover:text-[#EDF0F6]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'notes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!noteTitle.trim() || !noteContent.trim()) return;
              onAddNote({
                title: noteTitle.trim(),
                content: noteContent.trim(),
                category: noteCategory,
              });
              setNoteTitle('');
              setNoteContent('');
            }}
            className="lg:col-span-5 p-6 rounded-2xl metallic-panel space-y-4 h-fit"
          >
            <h2 className="font-display text-lg font-semibold text-[#EDF0F6]">
              Add Note
            </h2>
            <input
              type="text"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Title (e.g. Semester III Viva Dates)"
              className="w-full min-h-[42px] px-3 rounded-lg bg-[#0D0F15] border border-[#D4DCEA]/15 text-sm text-[#EDF0F6] focus:outline-none focus:border-[#E11D2E]"
            />
            <select
              value={noteCategory}
              onChange={(e) => setNoteCategory(e.target.value as SavedNote['category'])}
              className="w-full min-h-[42px] px-3 rounded-lg bg-[#0D0F15] border border-[#D4DCEA]/15 text-sm text-[#EDF0F6]"
            >
              <option value="Department">Department</option>
              <option value="Study">Study</option>
              <option value="Coding">Coding</option>
              <option value="Trading">Trading</option>
              <option value="Personal">Personal</option>
            </select>
            <textarea
              rows={4}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Write your note..."
              className="w-full px-3 py-2.5 rounded-lg bg-[#0D0F15] border border-[#D4DCEA]/15 text-sm text-[#EDF0F6] focus:outline-none focus:border-[#E11D2E]"
            />
            <button
              type="submit"
              className="min-h-[42px] px-4 rounded-lg bg-[#E11D2E] hover:bg-[#C81727] text-white text-sm font-medium inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Save Note</span>
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {notes.length === 0 ? (
              <div className="p-8 rounded-2xl metallic-panel text-sm text-[#707889]">
                No saved notes yet. Add department notices, lecture points, or reminders.
              </div>
            ) : (
              notes.map((n) => (
                <article
                  key={n.id}
                  className="p-5 rounded-xl metallic-panel flex items-start justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="text-xs text-[#707889]">
                      {n.category} · {new Date(n.updatedAt).toLocaleDateString()}
                    </div>
                    <h3 className="font-display text-base font-semibold text-[#EDF0F6]">
                      {n.title}
                    </h3>
                    <p className="text-sm text-[#CFD5E1] whitespace-pre-wrap leading-relaxed">
                      {n.content}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteNote(n.id)}
                    aria-label="Delete note"
                    className="p-2 text-[#707889] hover:text-[#E11D2E] shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </article>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'commands' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!cmdPhrase.trim() || !cmdTarget.trim()) return;
              onAddCommand({
                phrase: cmdPhrase.trim().toLowerCase(),
                actionType: cmdType,
                target: cmdTarget.trim(),
              });
              setCmdPhrase('');
              setCmdTarget('');
            }}
            className="lg:col-span-5 p-6 rounded-2xl metallic-panel space-y-4 h-fit"
          >
            <h2 className="font-display text-lg font-semibold text-[#EDF0F6]">
              Create Custom Command
            </h2>
            <input
              type="text"
              value={cmdPhrase}
              onChange={(e) => setCmdPhrase(e.target.value)}
              placeholder="Trigger phrase (e.g. prepare lab memo)"
              className="w-full min-h-[42px] px-3 rounded-lg bg-[#0D0F15] border border-[#D4DCEA]/15 text-sm text-[#EDF0F6]"
            />
            <select
              value={cmdType}
              onChange={(e) =>
                setCmdType(e.target.value as CustomCommand['actionType'])
              }
              className="w-full min-h-[42px] px-3 rounded-lg bg-[#0D0F15] border border-[#D4DCEA]/15 text-sm text-[#EDF0F6]"
            >
              <option value="chat_prompt">Run AI Prompt</option>
              <option value="web_search">Web Search</option>
              <option value="open_screen">Open App Screen</option>
            </select>
            {cmdType === 'open_screen' ? (
              <select
                value={cmdTarget}
                onChange={(e) => setCmdTarget(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-lg bg-[#0D0F15] border border-[#D4DCEA]/15 text-sm text-[#EDF0F6]"
              >
                <option value="">Choose screen...</option>
                {(['home', 'chat', 'voice', 'studio', 'phone', 'tools', 'api', 'permissions', 'settings'] as ScreenId[]).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            ) : (
              <textarea
                rows={3}
                value={cmdTarget}
                onChange={(e) => setCmdTarget(e.target.value)}
                placeholder={
                  cmdType === 'web_search'
                    ? 'Search query...'
                    : 'Prompt to send to ULTRON...'
                }
                className="w-full px-3 py-2.5 rounded-lg bg-[#0D0F15] border border-[#D4DCEA]/15 text-sm text-[#EDF0F6]"
              />
            )}
            <button
              type="submit"
              className="min-h-[42px] px-4 rounded-lg bg-[#E11D2E] hover:bg-[#C81727] text-white text-sm font-medium inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Add Command</span>
            </button>
          </form>

          <div className="lg:col-span-7 divide-y divide-[#D4DCEA]/10 rounded-2xl metallic-panel px-5">
            {commands.map((cmd) => (
              <div
                key={cmd.id}
                className="py-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[#EDF0F6]">
                    &ldquo;{cmd.phrase}&rdquo;
                  </div>
                  <div className="text-xs text-[#707889] truncate max-w-md">
                    {cmd.actionType.replace('_', ' ')} · {cmd.target}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onRunCommand(cmd)}
                    className="min-h-[36px] px-3 rounded-lg bg-[#1A1D26] hover:bg-[#232734] text-xs font-medium text-[#EDF0F6]"
                  >
                    Run
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCommand(cmd.id)}
                    aria-label="Delete command"
                    className="p-2 text-[#707889] hover:text-[#E11D2E]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'preferences' && (
        <div className="max-w-2xl p-6 rounded-2xl metallic-panel space-y-5">
          <h2 className="font-display text-lg font-semibold text-[#EDF0F6]">
            Owner Profile & Memory Context
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#98A1B1] mb-1.5">Owner Name</label>
              <input
                type="text"
                value={preferences.ownerName}
                onChange={(e) => onUpdatePreferences({ ownerName: e.target.value })}
                className="w-full min-h-[42px] px-3 rounded-lg bg-[#0D0F15] border border-[#D4DCEA]/15 text-sm text-[#EDF0F6]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#98A1B1] mb-1.5">Address As</label>
              <input
                type="text"
                value={preferences.addressAs}
                onChange={(e) => onUpdatePreferences({ addressAs: e.target.value })}
                className="w-full min-h-[42px] px-3 rounded-lg bg-[#0D0F15] border border-[#D4DCEA]/15 text-sm text-[#EDF0F6]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#98A1B1] mb-1.5">
              Personal / Department Context
            </label>
            <textarea
              rows={4}
              value={preferences.departmentContext}
              onChange={(e) =>
                onUpdatePreferences({ departmentContext: e.target.value })
              }
              className="w-full px-3 py-2.5 rounded-lg bg-[#0D0F15] border border-[#D4DCEA]/15 text-sm text-[#EDF0F6]"
            />
          </div>

          <div className="pt-4 border-t border-[#D4DCEA]/10 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#98A1B1]">
              Erase all saved local notes, threads, commands, and recordings.
            </span>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[38px] px-4 rounded-lg border border-[#E11D2E]/40 text-xs font-medium text-[#F8C2C7] hover:bg-[#2A1014]"
              >
                Clear All Memory
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearAllMemory();
                    setConfirmReset(false);
                  }}
                  className="min-h-[38px] px-4 rounded-lg bg-[#E11D2E] text-xs font-medium text-white"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[38px] px-3 rounded-lg bg-[#1A1D26] text-xs text-[#CFD5E1]"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'history' && (
        <div className="p-6 rounded-2xl metallic-panel space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-[#EDF0F6]">
              Chat History ({threads.length})
            </h2>
            {threads.length > 0 && (
              <button
                type="button"
                onClick={onClearThreads}
                className="text-xs font-medium text-[#E11D2E] hover:underline"
              >
                Delete all conversations
              </button>
            )}
          </div>

          {threads.length === 0 ? (
            <p className="text-sm text-[#707889] py-4">
              No saved chat history yet.
            </p>
          ) : (
            <div className="divide-y divide-[#D4DCEA]/10">
              {threads.map((t) => (
                <div
                  key={t.id}
                  className="py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#EDF0F6] truncate">
                      {t.title}
                    </div>
                    <div className="text-xs text-[#707889] tabular-nums">
                      {t.mode} · {t.messages.length} messages ·{' '}
                      {new Date(t.updatedAt).toLocaleString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteThread(t.id)}
                    aria-label="Delete thread"
                    className="p-2 text-[#707889] hover:text-[#E11D2E]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
