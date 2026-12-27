import React, { useEffect, useRef, useState } from 'react';
import { Download, Mic, Play, Square, Trash2, Upload } from 'lucide-react';
import {
  ElevenLabsVoice,
  ServerConfigStatus,
  UserPreferences,
  VoiceRecording,
} from '../../types/ultron';
import { VoiceWaveform } from '../VoiceWaveform';

interface VoiceStudioScreenProps {
  recordings: VoiceRecording[];
  onAddRecording: (rec: VoiceRecording) => void;
  onDeleteRecording: (id: string) => void;
  preferences: UserPreferences;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  configStatus: ServerConfigStatus | null;
  voices: ElevenLabsVoice[];
  onRefreshVoices: () => Promise<void>;
}

export const VoiceStudioScreen: React.FC<VoiceStudioScreenProps> = ({
  recordings,
  onAddRecording,
  onDeleteRecording,
  preferences,
  onUpdatePreferences,
  configStatus,
  voices,
  onRefreshVoices,
}) => {
  const [consentChecked, setConsentChecked] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [micLevel, setMicLevel] = useState(0);
  const [takeName, setTakeName] = useState('');
  const [voiceIdInput, setVoiceIdInput] = useState(preferences.preferredVoiceId);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [cloningId, setCloningId] = useState<string | null>(null);
  const [bannerFailed, setBannerFailed] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    setVoiceIdInput(preferences.preferredVoiceId);
  }, [preferences.preferredVoiceId]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (timerRef.current) window.clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      audioCtxRef.current?.close().catch(() => undefined);
    };
  }, []);

  const stopTracks = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    audioCtxRef.current?.close().catch(() => undefined);
    audioCtxRef.current = null;
    setMicLevel(0);
  };

  const startRecording = async () => {
    setErrorMessage('');
    setStatusMessage('');

    if (!consentChecked) {
      setErrorMessage('Please confirm owner recording consent before accessing the microphone.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      src.connect(analyser);
      const buffer = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteFrequencyData(buffer);
        const avg = buffer.reduce((a, b) => a + b, 0) / buffer.length;
        setMicLevel(Math.min(1, avg / 140));
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';
      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];
      mediaRecorderRef.current = recorder;

      const startedAt = Date.now();
      setSeconds(0);
      timerRef.current = window.setInterval(() => {
        setSeconds(Math.floor((Date.now() - startedAt) / 1000));
      }, 500);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        const duration = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
        const blob = new Blob(chunksRef.current, { type: mimeType.split(';')[0] });
        const reader = new FileReader();
        reader.onloadend = () => {
          const dataUrl = String(reader.result || '');
          const base64 = dataUrl.split(',')[1] || '';
          if (!base64) return;
          const rec: VoiceRecording = {
            id: `rec-${Date.now()}`,
            name: takeName.trim() || `Owner take ${recordings.length + 1}`,
            createdAt: new Date().toISOString(),
            durationSec: duration,
            mimeType: mimeType.split(';')[0],
            base64,
            consentGiven: true,
          };
          onAddRecording(rec);
          setTakeName('');
          setStatusMessage('Recording saved locally in Voice Studio.');
        };
        reader.readAsDataURL(blob);
        stopTracks();
        setIsRecording(false);
      };

      recorder.start();
      setIsRecording(true);
    } catch {
      stopTracks();
      setErrorMessage('Microphone permission was denied or no microphone was detected.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const playRecording = (rec: VoiceRecording) => {
    const audio = new Audio(`data:${rec.mimeType};base64,${rec.base64}`);
    void audio.play();
  };

  const downloadRecording = (rec: VoiceRecording) => {
    const a = document.createElement('a');
    a.href = `data:${rec.mimeType};base64,${rec.base64}`;
    a.download = `${rec.name.replace(/[^a-z0-9-_]+/gi, '_')}.webm`;
    a.click();
  };

  const submitVoiceClone = async (rec: VoiceRecording) => {
    setErrorMessage('');
    setStatusMessage('');
    if (!configStatus?.elevenLabsConfigured) {
      setErrorMessage('Add ELEVENLABS_API_KEY in server Secrets before submitting authorized voice cloning.');
      return;
    }
    setCloningId(rec.id);
    try {
      const res = await fetch('/api/voice-clone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: rec.name,
          audioBase64: rec.base64,
          mimeType: rec.mimeType,
          consent: true,
          description: `Authorized voice sample from ${preferences.ownerName}`,
        }),
      });
      const data = (await res.json()) as { voiceId?: string; error?: string };
      if (!res.ok) {
        setErrorMessage(data.error || 'Voice clone submission failed.');
        return;
      }
      if (data.voiceId) {
        onUpdatePreferences({ preferredVoiceId: data.voiceId });
        setStatusMessage(`Cloned voice created and selected (${data.voiceId}).`);
        await onRefreshVoices();
      }
    } catch {
      setErrorMessage('Network error submitting voice sample.');
    } finally {
      setCloningId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 space-y-8">
      {/* Studio banner */}
      <div className="relative rounded-2xl overflow-hidden border border-[#D4DCEA]/12 min-h-[180px] flex items-end">
        {!bannerFailed ? (
          <img
            src="/src/assets/images/ultron_studio_console_1798343191222.jpg"
            alt="Minimalist dark acoustic studio for voice recording"
            referrerPolicy="no-referrer"
            onError={() => setBannerFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-r from-[#14171F] to-[#0A0C10]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#090A0D] via-[#090A0D]/70 to-transparent" />
        <div className="relative p-6 sm:p-8 max-w-2xl">
          <h1 className="font-display text-3xl font-semibold text-[#EDF0F6]">
            Voice Studio
          </h1>
          <p className="mt-1.5 text-sm text-[#CFD5E1]">
            Record your own voice, preview takes, download samples, and optionally
            create an authorized ElevenLabs clone after explicit consent.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recorder column */}
        <div className="lg:col-span-7 p-6 rounded-2xl metallic-panel space-y-5">
          <h2 className="font-display text-lg font-semibold text-[#EDF0F6]">
            Owner Voice Capture
          </h2>

          <label className="flex items-start gap-3 p-4 rounded-xl bg-[#0D0F15] border border-[#D4DCEA]/10 cursor-pointer text-sm text-[#CFD5E1] leading-snug">
            <input
              type="checkbox"
              checked={consentChecked}
              onChange={(e) => setConsentChecked(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-[#E11D2E] shrink-0"
            />
            <span>
              I confirm this recording contains my own voice (or I have explicit
              permission from the speaker) and authorize ULTRON AI to save it locally
              and optionally send it to ElevenLabs only when I click Clone.
            </span>
          </label>

          <input
            type="text"
            value={takeName}
            onChange={(e) => setTakeName(e.target.value)}
            placeholder="Take label (e.g. Mahi Hindi Warm Sample)"
            className="w-full min-h-[42px] px-3.5 rounded-lg bg-[#0D0F15] border border-[#D4DCEA]/15 text-sm text-[#EDF0F6] placeholder-[#6D7586] focus:outline-none focus:border-[#E11D2E]"
          />

          <div className="py-4 px-3 rounded-xl bg-[#090A0D] border border-[#D4DCEA]/10">
            <VoiceWaveform
              state={isRecording ? 'listening' : 'idle'}
              bars={36}
              level={micLevel}
              reducedMotion={preferences.reducedMotion}
            />
            <div className="mt-2 text-center text-xs text-[#98A1B1] tabular-nums">
              {isRecording ? `Recording · ${seconds}s` : 'Microphone idle'}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={isRecording ? stopRecording : startRecording}
              className={`min-h-[46px] px-5 rounded-lg text-sm font-medium inline-flex items-center gap-2 transition-colors ${
                isRecording
                  ? 'bg-[#252A36] hover:bg-[#313847] text-white border border-[#E11D2E]'
                  : 'bg-[#E11D2E] hover:bg-[#C81727] text-white'
              }`}
            >
              {isRecording ? (
                <>
                  <Square className="w-4 h-4" />
                  <span>Stop & Save Take</span>
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4" />
                  <span>Start Recording</span>
                </>
              )}
            </button>
          </div>

          {statusMessage && (
            <div className="p-3 rounded-lg bg-[#14231A] border border-[#22C55E]/35 text-xs text-[#BBF7D0]">
              {statusMessage}
            </div>
          )}
          {errorMessage && (
            <div className="p-3 rounded-lg bg-[#2A1014] border border-[#E11D2E]/40 text-xs text-[#F8C2C7]">
              {errorMessage}
            </div>
          )}
        </div>

        {/* Voice ID configuration column (non-secret ID only) */}
        <div className="lg:col-span-5 p-6 rounded-2xl metallic-panel space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#EDF0F6]">
              ElevenLabs Voice Profile
            </h2>
            <p className="mt-1 text-xs text-[#98A1B1]">
              Set a Voice ID (non-secret identifier) for Hindi, Bengali, and English
              speech playback. API keys stay strictly on the backend server.
            </p>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={voiceIdInput}
              onChange={(e) => setVoiceIdInput(e.target.value)}
              placeholder="e.g. 21m00Tcm4TlvDq8ikWAM"
              className="flex-1 min-w-0 min-h-[42px] px-3 rounded-lg bg-[#0D0F15] border border-[#D4DCEA]/15 text-xs font-mono text-[#EDF0F6] focus:outline-none focus:border-[#E11D2E]"
            />
            <button
              type="button"
              onClick={() => {
                onUpdatePreferences({ preferredVoiceId: voiceIdInput.trim() });
                setStatusMessage('Preferred voice ID updated.');
              }}
              className="min-h-[42px] px-4 rounded-lg bg-[#1D212B] hover:bg-[#272C38] text-xs font-medium text-[#EDF0F6] whitespace-nowrap shrink-0"
            >
              Save ID
            </button>
          </div>

          <div className="border-t border-[#D4DCEA]/10 pt-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-[#98A1B1]">
              <span>Available account voices</span>
              <button
                type="button"
                onClick={() => void onRefreshVoices()}
                className="text-[#E11D2E] hover:underline"
              >
                Refresh
              </button>
            </div>
            {voices.length === 0 ? (
              <p className="text-xs text-[#707889]">
                No remote voices loaded yet. Add <span className="font-mono text-[#CFD5E1]">ELEVENLABS_API_KEY</span> in Secrets and refresh.
              </p>
            ) : (
              <div className="max-h-56 overflow-y-auto divide-y divide-[#D4DCEA]/8">
                {voices.map((v) => (
                  <button
                    key={v.voiceId}
                    type="button"
                    onClick={() => {
                      setVoiceIdInput(v.voiceId);
                      onUpdatePreferences({ preferredVoiceId: v.voiceId });
                    }}
                    className={`w-full py-2.5 text-left flex items-center justify-between gap-2 text-xs hover:text-white ${
                      preferences.preferredVoiceId === v.voiceId
                        ? 'text-[#E11D2E]'
                        : 'text-[#CFD5E1]'
                    }`}
                  >
                    <span className="truncate font-medium">{v.name}</span>
                    <span className="text-[#707889] shrink-0">{v.accent || v.category}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Saved takes */}
      <div className="p-6 rounded-2xl metallic-panel space-y-4">
        <h2 className="font-display text-lg font-semibold text-[#EDF0F6]">
          Saved Recordings ({recordings.length})
        </h2>

        {recordings.length === 0 ? (
          <p className="text-sm text-[#707889] py-6">
            No recordings saved yet. Check consent above and record a 10–30 second
            clear voice sample.
          </p>
        ) : (
          <div className="divide-y divide-[#D4DCEA]/10">
            {recordings.map((rec) => (
              <div
                key={rec.id}
                className="py-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[#EDF0F6] truncate">
                    {rec.name}
                  </div>
                  <div className="text-xs text-[#707889] tabular-nums">
                    {rec.durationSec}s · {new Date(rec.createdAt).toLocaleString()}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => playRecording(rec)}
                    className="min-h-[38px] px-3 rounded-lg bg-[#1A1D26] hover:bg-[#232734] text-xs font-medium text-[#EDF0F6] inline-flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Play</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadRecording(rec)}
                    className="min-h-[38px] px-3 rounded-lg bg-[#14171F] hover:bg-[#1E222D] text-xs font-medium text-[#CFD5E1] inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </button>
                  <button
                    type="button"
                    disabled={cloningId === rec.id}
                    onClick={() => void submitVoiceClone(rec)}
                    className="min-h-[38px] px-3 rounded-lg bg-[#E11D2E] hover:bg-[#C81727] disabled:opacity-50 text-xs font-medium text-white inline-flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{cloningId === rec.id ? 'Uploading...' : 'Clone'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteRecording(rec.id)}
                    aria-label="Delete recording"
                    className="min-h-[38px] px-2.5 rounded-lg text-[#707889] hover:text-[#E11D2E]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
