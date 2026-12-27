import React, { useState } from 'react';
import {
  ArrowRight,
  Mic,
  MessageSquare,
  Send,
  Smartphone,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  AssistantMode,
  RobotState,
  ScreenId,
  ServerConfigStatus,
  UserPreferences,
} from '../../types/ultron';
import { UltronRobotCore } from '../UltronRobotCore';
import { VoiceWaveform } from '../VoiceWaveform';

interface HomeScreenProps {
  robotState: RobotState;
  preferences: UserPreferences;
  configStatus: ServerConfigStatus | null;
  onNavigate: (screen: ScreenId) => void;
  onQuickPrompt: (prompt: string, mode?: AssistantMode) => void;
  onSetRobotPreviewState: (state: RobotState) => void;
  audioLevel: number;
  lastReply: string;
}

const QUICK_ACTIONS: Array<{
  title: string;
  description: string;
  prompt: string;
  mode: AssistantMode;
}> = [
  {
    title: 'Department Notice',
    description: 'Draft a formal notice for faculty or students.',
    prompt:
      'Draft a formal notice from the Assistant Professor department office about tomorrow’s practical lab schedule, including placeholders for date and room number.',
    mode: 'department',
  },
  {
    title: 'Kotlin Code Help',
    description: 'Write or debug Jetpack Compose and Android code.',
    prompt:
      'Write a clean Jetpack Compose ViewModel snippet for sending a prompt to a backend proxy safely with StateFlow.',
    mode: 'coding',
  },
  {
    title: 'Trading Education',
    description: 'Learn risk ratios and market structure safely.',
    prompt:
      'Explain the 1% risk rule and risk-to-reward ratio with a clear numeric example for beginners.',
    mode: 'trading',
  },
  {
    title: 'Multilingual Translate',
    description: 'Switch between English, Hindi, and Bengali.',
    prompt:
      'Translate "Please submit your assignment by Friday afternoon" into natural Hindi and Bengali with pronunciation guides.',
    mode: 'translation',
  },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  robotState,
  preferences,
  configStatus,
  onNavigate,
  onQuickPrompt,
  onSetRobotPreviewState,
  audioLevel,
  lastReply,
}) => {
  const [command, setCommand] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = command.trim();
    if (!trimmed) return;
    setCommand('');
    onQuickPrompt(trimmed, 'general');
  };

  const brainLabel = configStatus?.groqConfigured
    ? `Groq · ${preferences.preferredModel}`
    : configStatus?.geminiConfigured
      ? 'Gemini fallback active'
      : 'Setup required';

  const voiceLabel = configStatus?.elevenLabsConfigured
    ? 'ElevenLabs multilingual active'
    : 'Browser speech fallback';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 space-y-10">
      {/* Main hero split: balanced silver robot centerpiece & command console */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6 flex flex-col items-center justify-center">
          <UltronRobotCore
            state={robotState}
            size="xl"
            hudIntensity={preferences.hudIntensity}
            reducedMotion={preferences.reducedMotion}
            audioLevel={audioLevel}
            caption={
              robotState === 'idle'
                ? `Standing by for ${preferences.addressAs}`
                : undefined
            }
          />
          <div className="mt-4 w-full max-w-xs">
            <VoiceWaveform
              state={robotState}
              bars={28}
              level={audioLevel}
              reducedMotion={preferences.reducedMotion}
            />
          </div>

          {/* Interactive preview state switcher */}
          <div
            className="mt-4 inline-flex items-center gap-1 p-1 rounded-lg bg-[#12151C] border border-[#D4DCEA]/10"
            role="group"
            aria-label="Robot animation mode"
          >
            {(['idle', 'listening', 'thinking', 'speaking'] as RobotState[]).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => onSetRobotPreviewState(st)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap shrink-0 ${
                    robotState === st
                      ? 'bg-[#E11D2E] text-white'
                      : 'text-[#98A1B1] hover:text-[#EDF0F6]'
                  }`}
                >
                  {st}
                </button>
              )
            )}
          </div>
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-medium text-[#98A1B1]">
              Personal Assistant · {preferences.ownerName} · Motorola Edge 60 Fusion
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#EDF0F6] leading-[1.08] [text-wrap:balance]">
              Ready for your command, {preferences.addressAs}.
            </h1>
            <p className="text-base text-[#98A1B1] leading-relaxed max-w-xl">
              Speak or type in English, Hindi, or Bengali. Ask for code, academic
              department drafts, study guides, trading concepts, or device actions.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex items-center gap-2 p-2 rounded-xl bg-[#12151C] border border-[#D4DCEA]/15 focus-within:border-[#E11D2E]/70 transition-colors">
              <input
                type="text"
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                placeholder={`Ask ULTRON anything, ${preferences.addressAs}...`}
                className="flex-1 min-w-0 bg-transparent px-3 py-2 text-sm text-[#EDF0F6] placeholder-[#6D7586] focus:outline-none"
                aria-label="Quick command input"
              />
              <button
                type="submit"
                className="min-h-[42px] px-4 rounded-lg bg-[#E11D2E] hover:bg-[#C81727] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Send className="w-4 h-4" />
                <span>Send</span>
              </button>
            </div>
          </form>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('voice')}
              className="min-h-[44px] px-5 rounded-lg bg-[#1A1D26] hover:bg-[#232734] border border-[#D4DCEA]/15 text-[#EDF0F6] text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Mic className="w-4 h-4 text-[#E11D2E]" />
              <span>Voice Assistant</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('chat')}
              className="min-h-[44px] px-5 rounded-lg bg-transparent hover:bg-[#14171F] border border-[#D4DCEA]/12 text-[#CFD5E1] text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Open Chat</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="min-h-[44px] px-5 rounded-lg bg-transparent hover:bg-[#14171F] border border-[#D4DCEA]/12 text-[#CFD5E1] text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Smartphone className="w-4 h-4" />
              <span>Android Kit</span>
            </button>
          </div>

          {lastReply && (
            <div className="pt-4 border-t border-[#D4DCEA]/10">
              <div className="text-xs font-medium text-[#707889] mb-1">
                Last response
              </div>
              <p className="text-sm text-[#CFD5E1] line-clamp-3 leading-relaxed">
                {lastReply}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Engine configuration strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 border-y border-[#D4DCEA]/10 divide-y sm:divide-y-0 sm:divide-x divide-[#D4DCEA]/10">
        <button
          type="button"
          onClick={() => onNavigate('api')}
          className="py-5 sm:pr-6 text-left hover:bg-[#101218]/60 transition-colors group"
        >
          <div className="text-xs text-[#707889]">Reasoning Engine</div>
          <div className="mt-1 text-sm font-medium text-[#EDF0F6] flex items-center justify-between gap-2">
            <span className="truncate">{brainLabel}</span>
            <ArrowRight className="w-4 h-4 text-[#707889] group-hover:text-[#E11D2E] shrink-0 transition-colors" />
          </div>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('studio')}
          className="py-5 sm:px-6 text-left hover:bg-[#101218]/60 transition-colors group"
        >
          <div className="text-xs text-[#707889]">Voice Engine</div>
          <div className="mt-1 text-sm font-medium text-[#EDF0F6] flex items-center justify-between gap-2">
            <span className="truncate">{voiceLabel}</span>
            <ArrowRight className="w-4 h-4 text-[#707889] group-hover:text-[#E11D2E] shrink-0 transition-colors" />
          </div>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('tools')}
          className="py-5 sm:pl-6 text-left hover:bg-[#101218]/60 transition-colors group"
        >
          <div className="text-xs text-[#707889]">Academic & Tooling</div>
          <div className="mt-1 text-sm font-medium text-[#EDF0F6] flex items-center justify-between gap-2">
            <span className="truncate">Department Helper & Study Suite</span>
            <Wrench className="w-4 h-4 text-[#707889] group-hover:text-[#E11D2E] shrink-0 transition-colors" />
          </div>
        </button>
      </section>

      {/* Quick actions grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-xl font-semibold text-[#EDF0F6]">
            Direct Commands
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('tools')}
            className="text-xs font-medium text-[#98A1B1] hover:text-[#EDF0F6] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#E11D2E]" />
            <span>Open AI Tools</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {QUICK_ACTIONS.map((action) => (
            <button
              key={action.title}
              type="button"
              onClick={() => onQuickPrompt(action.prompt, action.mode)}
              className="p-5 rounded-xl metallic-panel hover:border-[#E11D2E]/45 text-left transition-colors flex flex-col justify-between min-h-[128px] group"
            >
              <div>
                <h3 className="font-display text-base font-semibold text-[#EDF0F6] group-hover:text-white">
                  {action.title}
                </h3>
                <p className="mt-1.5 text-sm text-[#98A1B1] leading-snug">
                  {action.description}
                </p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#CFD5E1] group-hover:text-[#E11D2E]">
                <span>Run command</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
