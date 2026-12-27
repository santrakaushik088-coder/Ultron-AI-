import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Square, Volume2 } from 'lucide-react';
import {
  AssistantLanguage,
  ElevenLabsVoice,
  RobotState,
  ServerConfigStatus,
  UserPreferences,
} from '../../types/ultron';
import {
  createSpeechRecognition,
  getBcp47Language,
  SpeechRecognitionLike,
} from '../../lib/speech';
import { UltronRobotCore } from '../UltronRobotCore';
import { VoiceWaveform } from '../VoiceWaveform';

interface VoiceAssistantScreenProps {
  robotState: RobotState;
  preferences: UserPreferences;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  configStatus: ServerConfigStatus | null;
  voices: ElevenLabsVoice[];
  audioLevel: number;
  onVoiceTurn: (transcript: string) => Promise<void>;
  onStopSpeech: () => void;
  onSetRobotState: (st: RobotState) => void;
  lastTranscript: string;
  lastReply: string;
}

export const VoiceAssistantScreen: React.FC<VoiceAssistantScreenProps> = ({
  robotState,
  preferences,
  onUpdatePreferences,
  configStatus,
  voices,
  audioLevel,
  onVoiceTurn,
  onStopSpeech,
  onSetRobotState,
  lastTranscript,
  lastReply,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [wakeStatus, setWakeStatus] = useState<'off' | 'armed' | 'unsupported'>('off');
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const wakeRecRef = useRef<SpeechRecognitionLike | null>(null);

  const stopListening = () => {
    try {
      recRef.current?.stop();
    } catch {
      // ignore
    }
    recRef.current = null;
    setIsListening(false);
    setInterimText('');
    if (robotState === 'listening') onSetRobotState('idle');
  };

  const startPushToTalk = () => {
    setErrorMsg('');
    const rec = createSpeechRecognition();
    if (!rec) {
      setErrorMsg('Browser Speech Recognition is unavailable here. Use Chrome on Android or desktop, or type in AI Chat.');
      return;
    }

    onStopSpeech();
    rec.lang = getBcp47Language(preferences.preferredLanguage);
    rec.continuous = false;
    rec.interimResults = true;
    recRef.current = rec;
    setIsListening(true);
    setInterimText('');
    onSetRobotState('listening');

    let finalTranscript = '';
    rec.onresult = (ev) => {
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const res = ev.results[i];
        if (res.isFinal) {
          finalTranscript += res[0].transcript + ' ';
        } else {
          interim += res[0].transcript;
        }
      }
      setInterimText((finalTranscript + interim).trim());
    };

    rec.onerror = (ev) => {
      setIsListening(false);
      onSetRobotState('idle');
      if (ev.error === 'not-allowed') {
        setErrorMsg('Microphone access was denied. Enable it in Permissions or browser settings.');
      } else if (ev.error !== 'no-speech') {
        setErrorMsg(`Voice capture ended (${ev.error || 'error'}).`);
      }
    };

    rec.onend = () => {
      setIsListening(false);
      recRef.current = null;
      const cleaned = finalTranscript.trim();
      setInterimText('');
      if (cleaned) {
        void onVoiceTurn(cleaned);
      } else {
        onSetRobotState('idle');
      }
    };

    try {
      rec.start();
    } catch {
      setIsListening(false);
      onSetRobotState('idle');
    }
  };

  // Optional in-tab wake phrase listener: "Hey Ultron"
  useEffect(() => {
    if (!preferences.wakeWordEnabled || isListening) {
      try {
        wakeRecRef.current?.stop();
      } catch {
        // ignore
      }
      wakeRecRef.current = null;
      if (!preferences.wakeWordEnabled) setWakeStatus('off');
      return;
    }

    const rec = createSpeechRecognition();
    if (!rec) {
      setWakeStatus('unsupported');
      return;
    }

    rec.lang = getBcp47Language(preferences.preferredLanguage);
    rec.continuous = true;
    rec.interimResults = true;
    wakeRecRef.current = rec;
    setWakeStatus('armed');

    rec.onresult = (ev) => {
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const phrase = (ev.results[i][0]?.transcript || '').toLowerCase();
        if (phrase.includes('hey ultron') || phrase.includes('ultron')) {
          const after = phrase.split(/hey ultron|ultron/).pop()?.trim() || '';
          rec.stop();
          if (after.length > 3) {
            void onVoiceTurn(after);
          } else {
            startPushToTalk();
          }
          break;
        }
      }
    };

    rec.onerror = () => {
      setWakeStatus('off');
    };

    try {
      rec.start();
    } catch {
      setWakeStatus('off');
    }

    return () => {
      try {
        rec.stop();
      } catch {
        // ignore
      }
    };
  }, [preferences.wakeWordEnabled, preferences.preferredLanguage, isListening]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#EDF0F6]">
            Voice Assistant
          </h1>
          <p className="mt-1 text-sm text-[#98A1B1]">
            Live speech conversation in English, Hindi, or Bengali.
            {configStatus?.elevenLabsConfigured
              ? ' Using ElevenLabs multilingual speech output.'
              : ' Using browser speech output until ElevenLabs is configured.'}
          </p>
        </div>

        <label className="inline-flex items-center gap-2.5 text-sm text-[#CFD5E1] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={preferences.wakeWordEnabled}
            onChange={(e) =>
              onUpdatePreferences({ wakeWordEnabled: e.target.checked })
            }
            className="w-4 h-4 accent-[#E11D2E]"
          />
          <span>Wake phrase &ldquo;Hey Ultron&rdquo;</span>
        </label>
      </div>

      {wakeStatus === 'unsupported' && (
        <div className="p-3.5 rounded-xl bg-[#161922] border border-[#D4DCEA]/12 text-xs text-[#98A1B1]">
          Continuous wake-phrase listening is not supported in this browser; use the Push to Talk button below.
        </div>
      )}

      {/* Centerpiece voice chamber */}
      <div className="rounded-2xl metallic-surface p-6 sm:p-10 flex flex-col items-center text-center space-y-6">
        <UltronRobotCore
          state={robotState}
          size="xl"
          hudIntensity={preferences.hudIntensity}
          reducedMotion={preferences.reducedMotion}
          audioLevel={audioLevel}
          caption={
            isListening
              ? 'Listening to your voice...'
              : robotState === 'thinking'
                ? 'Preparing reply...'
                : robotState === 'speaking'
                  ? 'Speaking reply...'
                  : 'Tap microphone to speak'
          }
        />

        <div className="w-full max-w-md">
          <VoiceWaveform
            state={robotState}
            bars={32}
            level={audioLevel}
            reducedMotion={preferences.reducedMotion}
          />
        </div>

        {(interimText || lastTranscript) && (
          <div className="max-w-xl w-full space-y-2 text-left">
            <div className="text-xs text-[#707889]">You said</div>
            <p className="text-sm text-[#EDF0F6] leading-relaxed">
              {interimText || lastTranscript}
            </p>
          </div>
        )}

        {lastReply && !isListening && (
          <div className="max-w-xl w-full space-y-2 text-left border-t border-[#D4DCEA]/10 pt-4">
            <div className="text-xs text-[#707889]">ULTRON replied</div>
            <p className="text-sm text-[#CFD5E1] leading-relaxed">{lastReply}</p>
          </div>
        )}

        {errorMsg && (
          <div className="max-w-xl w-full p-3 rounded-lg bg-[#2A1014] border border-[#E11D2E]/40 text-xs text-[#F8C2C7]">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={isListening ? stopListening : startPushToTalk}
            className={`min-h-[54px] px-7 rounded-full text-sm font-semibold inline-flex items-center gap-2.5 transition-colors shadow-lg ${
              isListening
                ? 'bg-[#262B38] hover:bg-[#323849] text-white border border-[#E11D2E]'
                : 'bg-[#E11D2E] hover:bg-[#C81727] text-white'
            }`}
          >
            {isListening ? (
              <>
                <MicOff className="w-5 h-5" />
                <span>Stop Listening</span>
              </>
            ) : (
              <>
                <Mic className="w-5 h-5" />
                <span>Push to Talk</span>
              </>
            )}
          </button>

          {robotState === 'speaking' && (
            <button
              type="button"
              onClick={onStopSpeech}
              className="min-h-[54px] px-5 rounded-full bg-[#171A22] hover:bg-[#222633] border border-[#D4DCEA]/15 text-sm font-medium text-[#EDF0F6] inline-flex items-center gap-2"
            >
              <Square className="w-4 h-4 text-[#E11D2E]" />
              <span>Stop Audio</span>
            </button>
          )}
        </div>
      </div>

      {/* Controls row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="p-5 rounded-xl metallic-panel space-y-2.5">
          <label className="text-xs font-medium text-[#98A1B1] block">
            Conversation Language
          </label>
          <select
            value={preferences.preferredLanguage}
            onChange={(e) =>
              onUpdatePreferences({
                preferredLanguage: e.target.value as AssistantLanguage,
              })
            }
            className="w-full min-h-[42px] px-3 rounded-lg bg-[#0C0E13] border border-[#D4DCEA]/15 text-sm text-[#EDF0F6]"
          >
            <option value="en">English (India)</option>
            <option value="hi">Hindi (हिन्दी)</option>
            <option value="bn">Bengali (বাংলা)</option>
          </select>
        </div>

        <div className="p-5 rounded-xl metallic-panel space-y-2.5">
          <label className="text-xs font-medium text-[#98A1B1] block">
            Speech Speed ({preferences.speechSpeed.toFixed(2)}×)
          </label>
          <input
            type="range"
            min={0.75}
            max={1.2}
            step={0.05}
            value={preferences.speechSpeed}
            onChange={(e) =>
              onUpdatePreferences({ speechSpeed: Number(e.target.value) })
            }
            className="w-full accent-[#E11D2E]"
          />
          <div className="flex justify-between text-[11px] text-[#707889] tabular-nums">
            <span>0.75×</span>
            <span>1.00×</span>
            <span>1.20×</span>
          </div>
        </div>

        <div className="p-5 rounded-xl metallic-panel space-y-2.5">
          <label className="text-xs font-medium text-[#98A1B1] flex items-center gap-1.5">
            <Volume2 className="w-3.5 h-3.5 text-[#E11D2E]" />
            <span>Voice Selection</span>
          </label>
          {voices.length > 0 ? (
            <select
              value={preferences.preferredVoiceId}
              onChange={(e) =>
                onUpdatePreferences({ preferredVoiceId: e.target.value })
              }
              className="w-full min-h-[42px] px-3 rounded-lg bg-[#0C0E13] border border-[#D4DCEA]/15 text-sm text-[#EDF0F6]"
            >
              <option value="">Default configured voice</option>
              {voices.map((v) => (
                <option key={v.voiceId} value={v.voiceId}>
                  {v.name} {v.accent ? `· ${v.accent}` : ''}
                </option>
              ))}
            </select>
          ) : (
            <p className="text-xs text-[#707889] leading-relaxed">
              Browser Indian/female fallback voice active. Configure ElevenLabs in
              Secrets to list studio voices.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
