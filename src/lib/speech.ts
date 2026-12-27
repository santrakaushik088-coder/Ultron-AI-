import { AssistantLanguage } from '../types/ultron';

const LANG_BCP47: Record<AssistantLanguage, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  bn: 'bn-IN',
};

export interface SpeechSynthResult {
  used: 'elevenlabs' | 'browser-tts' | 'none';
  error?: string;
}

export function getBcp47Language(lang: AssistantLanguage): string {
  return LANG_BCP47[lang] || 'en-IN';
}

export function playChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.16);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.42);
    setTimeout(() => {
      ctx.close().catch(() => undefined);
    }, 500);
  } catch {
    // Ignore autoplay restriction
  }
}

export function stopActiveSpeech(audioRef: { current: HTMLAudioElement | null }): void {
  if (audioRef.current) {
    audioRef.current.pause();
    audioRef.current.src = '';
    audioRef.current = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export async function speakText(options: {
  text: string;
  language: AssistantLanguage;
  voiceId?: string;
  speed: number;
  elevenLabsConfigured: boolean;
  audioRef: { current: HTMLAudioElement | null };
  onStart?: () => void;
  onEnd?: () => void;
}): Promise<SpeechSynthResult> {
  const cleanText = options.text
    .replace(/```[\s\S]*?```/g, ' Code block omitted for voice playback. ')
    .replace(/[#*_`>]/g, '')
    .trim();

  if (!cleanText) {
    options.onEnd?.();
    return { used: 'none' };
  }

  stopActiveSpeech(options.audioRef);

  if (options.elevenLabsConfigured) {
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: cleanText.slice(0, 1800),
          voiceId: options.voiceId || undefined,
          language: options.language,
          speed: options.speed,
        }),
      });

      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audio.playbackRate = 1.0;
        options.audioRef.current = audio;

        await new Promise<void>((resolve, reject) => {
          audio.onplay = () => options.onStart?.();
          audio.onended = () => {
            URL.revokeObjectURL(url);
            if (options.audioRef.current === audio) options.audioRef.current = null;
            options.onEnd?.();
            resolve();
          };
          audio.onerror = () => {
            URL.revokeObjectURL(url);
            if (options.audioRef.current === audio) options.audioRef.current = null;
            reject(new Error('Audio playback failed'));
          };
          audio.play().catch(reject);
        });

        return { used: 'elevenlabs' };
      }
    } catch {
      // Fall back cleanly to browser TTS
    }
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    return new Promise<SpeechSynthResult>((resolve) => {
      const utterance = new SpeechSynthesisUtterance(cleanText.slice(0, 1200));
      const targetLang = getBcp47Language(options.language);
      utterance.lang = targetLang;
      utterance.rate = Math.min(1.3, Math.max(0.75, options.speed));

      const voices = window.speechSynthesis.getVoices();
      const langPrefix = targetLang.slice(0, 2);
      const preferredVoice =
        voices.find(
          (v) =>
            v.lang.toLowerCase().startsWith(targetLang.toLowerCase()) &&
            /female|heera|lekha|priya|aditi|neerja|kalpana|veena|samantha|google/i.test(v.name)
        ) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(targetLang.toLowerCase())) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix)) ||
        voices.find((v) => /en-in/i.test(v.lang));

      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }

      utterance.onstart = () => options.onStart?.();
      utterance.onend = () => {
        options.onEnd?.();
        resolve({ used: 'browser-tts' });
      };
      utterance.onerror = () => {
        options.onEnd?.();
        resolve({ used: 'browser-tts', error: 'Browser speech playback was interrupted.' });
      };

      window.speechSynthesis.speak(utterance);
    });
  }

  options.onEnd?.();
  return { used: 'none', error: 'No speech output engine is available in this browser.' };
}

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

export function createSpeechRecognition(): SpeechRecognitionLike | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
  if (!Ctor) return null;
  return new Ctor();
}
