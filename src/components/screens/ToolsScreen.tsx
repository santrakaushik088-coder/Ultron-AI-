import React, { useState } from 'react';
import {
  BookOpen,
  Briefcase,
  Code2,
  Copy,
  Languages,
  Send,
  TrendingUp,
  Volume2,
} from 'lucide-react';
import { AssistantLanguage, AssistantMode, UserPreferences } from '../../types/ultron';

interface ToolsScreenProps {
  preferences: UserPreferences;
  onSpeak: (text: string, language: AssistantLanguage) => void;
}

const TOOL_CARDS: Array<{
  id: AssistantMode;
  title: string;
  subtitle: string;
  placeholder: string;
  samples: string[];
  icon: React.FC<{ className?: string }>;
}> = [
  {
    id: 'department',
    title: 'Assistant Professor Dept. Helper',
    subtitle: 'Notices, lecture plans, lab rubrics, syllabus outlines, and memos.',
    placeholder: 'Describe the notice, lecture topic, rubric, or departmental memo...',
    samples: [
      'Draft an internal exam schedule notice for undergraduate students with placeholders.',
      'Create a 60-minute lecture outline on Data Structures: Binary Search Trees.',
      'Write a concise practical viva evaluation rubric (20 marks total).',
    ],
    icon: Briefcase,
  },
  {
    id: 'coding',
    title: 'Coding Assistant',
    subtitle: 'Kotlin, Jetpack Compose, TypeScript, Express, and debugging help.',
    placeholder: 'Paste a coding goal or error message...',
    samples: [
      'Write a safe Kotlin Retrofit repository wrapper with sealed Result states.',
      'Explain StateFlow vs SharedFlow in Jetpack Compose with one concise example.',
    ],
    icon: Code2,
  },
  {
    id: 'study',
    title: 'Study Coach',
    subtitle: 'Break down tough chapters with step-by-step explanations and quizzes.',
    placeholder: 'Enter the subject or concept you want explained...',
    samples: [
      'Explain DBMS normalization (1NF to 3NF) with simple classroom examples.',
      'Create 5 quick revision questions on Operating System deadlocks.',
    ],
    icon: BookOpen,
  },
  {
    id: 'trading',
    title: 'Trading Education',
    subtitle: 'Risk rules, market structure, and position sizing concepts (educational only).',
    placeholder: 'Ask about a chart concept or risk-management principle...',
    samples: [
      'Explain support, resistance, and false breakouts with beginner examples.',
      'Show how to calculate position size using a 1% risk limit.',
    ],
    icon: TrendingUp,
  },
  {
    id: 'translation',
    title: 'Multilingual Translator',
    subtitle: 'Natural translation between English, Hindi, and Bengali.',
    placeholder: 'Enter text to translate between English, Hindi, and Bengali...',
    samples: [
      'Translate "All students must submit their project report before 4 PM" into Hindi and Bengali.',
    ],
    icon: Languages,
  },
];

export const ToolsScreen: React.FC<ToolsScreenProps> = ({ preferences, onSpeak }) => {
  const [selectedTool, setSelectedTool] = useState<AssistantMode>('department');
  const [language, setLanguage] = useState<AssistantLanguage>(preferences.preferredLanguage);
  const [prompt, setPrompt] = useState('');
  const [output, setOutput] = useState('');
  const [meta, setMeta] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const activeTool = TOOL_CARDS.find((t) => t.id === selectedTool) || TOOL_CARDS[0];

  const runTool = async (textToRun: string) => {
    const cleaned = textToRun.trim();
    if (!cleaned || loading) return;
    setLoading(true);
    setError('');
    setOutput('');
    setMeta('');

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', content: cleaned }],
          model: preferences.preferredModel,
          language,
          mode: selectedTool,
          ownerName: preferences.ownerName,
          addressAs: preferences.addressAs,
          customPreferences: preferences.departmentContext,
        }),
      });
      const data = (await res.json()) as {
        reply?: string;
        provider?: string;
        model?: string;
        error?: string;
      };
      if (!res.ok || !data.reply) {
        setError(data.error || 'Could not generate tool response.');
        return;
      }
      setOutput(data.reply);
      setMeta(`${data.provider === 'groq' ? 'Groq' : 'Gemini fallback'} · ${data.model || ''}`);
    } catch {
      setError('Network error calling ULTRON backend.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#EDF0F6]">
          AI Tools
        </h1>
        <p className="mt-1 text-sm text-[#98A1B1]">
          Focused workflows powered by your backend AI brain — including the
          Assistant Professor Department Helper.
        </p>
      </div>

      {/* Tool selector tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {TOOL_CARDS.map((tool) => {
          const Icon = tool.icon;
          const active = tool.id === selectedTool;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => {
                setSelectedTool(tool.id);
                setOutput('');
                setError('');
              }}
              className={`p-4 rounded-xl text-left border transition-colors ${
                active
                  ? 'bg-[#1A1D26] border-[#E11D2E]/60 text-[#EDF0F6]'
                  : 'bg-[#111319] border-[#D4DCEA]/10 text-[#98A1B1] hover:text-[#EDF0F6]'
              }`}
            >
              <Icon
                className={`w-4 h-4 mb-2 ${active ? 'text-[#E11D2E]' : 'text-[#707889]'}`}
              />
              <div className="text-sm font-semibold leading-tight">{tool.title}</div>
            </button>
          );
        })}
      </div>

      {/* Active tool workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 p-6 rounded-2xl metallic-panel space-y-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#EDF0F6]">
              {activeTool.title}
            </h2>
            <p className="mt-1 text-sm text-[#98A1B1]">{activeTool.subtitle}</p>
          </div>

          <div>
            <label className="block text-xs text-[#98A1B1] mb-1.5">
              Output Language
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as AssistantLanguage)}
              className="w-full min-h-[42px] px-3 rounded-lg bg-[#0D0F15] border border-[#D4DCEA]/15 text-sm text-[#EDF0F6]"
            >
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="bn">Bengali</option>
            </select>
          </div>

          <textarea
            rows={5}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={activeTool.placeholder}
            className="w-full px-3.5 py-3 rounded-xl bg-[#0D0F15] border border-[#D4DCEA]/15 focus:border-[#E11D2E]/70 focus:outline-none text-sm text-[#EDF0F6]"
          />

          <button
            type="button"
            disabled={loading || !prompt.trim()}
            onClick={() => void runTool(prompt)}
            className="w-full min-h-[44px] rounded-lg bg-[#E11D2E] hover:bg-[#C81727] disabled:opacity-45 text-white text-sm font-medium inline-flex items-center justify-center gap-2"
          >
            <Send className="w-4 h-4" />
            <span>{loading ? 'Generating...' : 'Run Tool'}</span>
          </button>

          <div className="pt-3 border-t border-[#D4DCEA]/10 space-y-2">
            <div className="text-xs text-[#707889]">Quick templates</div>
            {activeTool.samples.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setPrompt(s);
                  void runTool(s);
                }}
                className="w-full text-left text-xs text-[#CFD5E1] hover:text-white p-2.5 rounded-lg bg-[#0D0F15] hover:bg-[#171B24] border border-[#D4DCEA]/8 transition-colors"
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 p-6 rounded-2xl metallic-panel flex flex-col min-h-[380px]">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#D4DCEA]/10">
            <div className="text-xs text-[#98A1B1]">
              {meta || 'Result workspace'}
            </div>
            {output && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSpeak(output, language)}
                  className="min-h-[34px] px-3 rounded-lg bg-[#1A1D26] text-xs text-[#EDF0F6] inline-flex items-center gap-1.5"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Listen</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(output).catch(() => undefined);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  }}
                  className="min-h-[34px] px-3 rounded-lg bg-[#1A1D26] text-xs text-[#EDF0F6] inline-flex items-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 pt-4">
            {error && (
              <div className="p-3.5 rounded-xl bg-[#2A1014] border border-[#E11D2E]/40 text-sm text-[#F8C2C7]">
                {error}
              </div>
            )}
            {!error && !output && !loading && (
              <p className="text-sm text-[#707889] py-12 text-center">
                Enter a request or choose a quick template to generate structured
                output.
              </p>
            )}
            {loading && (
              <p className="text-sm text-[#98A1B1] py-12 text-center">
                Preparing output for {preferences.addressAs}...
              </p>
            )}
            {output && (
              <div className="text-sm text-[#EDF0F6] whitespace-pre-wrap leading-relaxed">
                {output}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
