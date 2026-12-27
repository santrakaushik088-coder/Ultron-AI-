import React from 'react';
import { CheckCircle2, RefreshCw, ShieldAlert, XCircle } from 'lucide-react';
import { ServerConfigStatus, UserPreferences } from '../../types/ultron';

interface ApiSettingsScreenProps {
  configStatus: ServerConfigStatus | null;
  onRefreshStatus: () => Promise<void>;
  preferences: UserPreferences;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
}

export const ApiSettingsScreen: React.FC<ApiSettingsScreenProps> = ({
  configStatus,
  onRefreshStatus,
  preferences,
  onUpdatePreferences,
}) => {
  const services = [
    {
      name: 'Groq AI Brain',
      envVar: 'GROQ_API_KEY',
      ready: Boolean(configStatus?.groqConfigured),
      note: configStatus?.groqConfigured
        ? 'Connected via secure server proxy.'
        : 'Add GROQ_API_KEY in AI Studio Secrets to switch primary chat from Gemini fallback to Groq.',
    },
    {
      name: 'ElevenLabs Voice Engine',
      envVar: 'ELEVENLABS_API_KEY',
      ready: Boolean(configStatus?.elevenLabsConfigured),
      note: configStatus?.elevenLabsConfigured
        ? 'Connected via secure server proxy for multilingual TTS and consent-based voice cloning.'
        : 'Add ELEVENLABS_API_KEY in AI Studio Secrets to enable studio voices; browser speech is used as fallback.',
    },
    {
      name: 'Gemini Fallback Engine',
      envVar: 'GEMINI_API_KEY',
      ready: Boolean(configStatus?.geminiConfigured),
      note: configStatus?.geminiConfigured
        ? 'Available on server as automatic fallback when GROQ_API_KEY is unset.'
        : 'Not detected on server environment.',
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#EDF0F6]">
            API & Backend Configuration
          </h1>
          <p className="mt-1 text-sm text-[#98A1B1]">
            Private API keys never appear in the browser or Android APK. Configure
            them strictly as server-side environment secrets.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void onRefreshStatus()}
          className="min-h-[40px] px-4 rounded-lg bg-[#1A1D26] hover:bg-[#232734] border border-[#D4DCEA]/15 text-xs font-medium text-[#EDF0F6] inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Check Status</span>
        </button>
      </div>

      {/* Security advisory */}
      <div className="p-5 rounded-2xl bg-[#221215] border border-[#E11D2E]/40 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-[#E11D2E] shrink-0 mt-0.5" />
        <div className="space-y-1 text-sm text-[#F3D2D5]">
          <div className="font-semibold text-white">Security Notice</div>
          <p className="leading-relaxed">
            Any API keys previously shared in chat should be rotated immediately in
            your Groq and ElevenLabs dashboards. Do not hardcode secret keys inside
            APK builds or frontend files — add the newly generated keys to your
            server&rsquo;s <strong>Secrets</strong> panel instead.
          </p>
        </div>
      </div>

      {/* Server key readiness list */}
      <div className="rounded-2xl metallic-panel divide-y divide-[#D4DCEA]/10">
        {services.map((svc) => (
          <div
            key={svc.envVar}
            className="p-5 flex flex-wrap items-start justify-between gap-4"
          >
            <div className="space-y-1 max-w-xl">
              <div className="flex items-center gap-2">
                {svc.ready ? (
                  <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-[#98A1B1] shrink-0" />
                )}
                <h2 className="font-display text-base font-semibold text-[#EDF0F6]">
                  {svc.name}
                </h2>
              </div>
              <p className="text-xs text-[#98A1B1] leading-relaxed pl-6">
                {svc.note}
              </p>
            </div>
            <div className="text-xs font-mono text-[#CFD5E1] pl-6 sm:pl-0">
              {svc.envVar} · {svc.ready ? 'Configured' : 'Not set'}
            </div>
          </div>
        ))}
      </div>

      {/* Non-secret defaults */}
      <div className="p-6 rounded-2xl metallic-panel grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label className="block text-xs text-[#98A1B1] mb-1.5">
            Default Groq Model
          </label>
          <select
            value={preferences.preferredModel}
            onChange={(e) => onUpdatePreferences({ preferredModel: e.target.value })}
            className="w-full min-h-[42px] px-3 rounded-lg bg-[#0D0F15] border border-[#D4DCEA]/15 text-sm font-mono text-[#EDF0F6]"
          >
            {(configStatus?.allowedModels || [
              'llama-3.3-70b-versatile',
              'llama-3.1-8b-instant',
              'mixtral-8x7b-32768',
              'deepseek-r1-distill-llama-70b',
            ]).map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs text-[#98A1B1] mb-1.5">
            Default ElevenLabs Voice ID (non-secret)
          </label>
          <input
            type="text"
            value={preferences.preferredVoiceId}
            onChange={(e) =>
              onUpdatePreferences({ preferredVoiceId: e.target.value })
            }
            placeholder="e.g. 21m00Tcm4TlvDq8ikWAM"
            className="w-full min-h-[42px] px-3 rounded-lg bg-[#0D0F15] border border-[#D4DCEA]/15 text-sm font-mono text-[#EDF0F6]"
          />
        </div>
      </div>

      <div className="p-6 rounded-2xl metallic-panel space-y-3 text-sm text-[#CFD5E1]">
        <h2 className="font-display text-lg font-semibold text-[#EDF0F6]">
          How to Connect Groq & ElevenLabs Securely
        </h2>
        <ol className="list-decimal list-inside space-y-2 text-[#98A1B1] leading-relaxed">
          <li>Rotate any exposed keys in the Groq and ElevenLabs dashboards.</li>
          <li>Open your hosting environment&rsquo;s Secrets panel.</li>
          <li>
            Add <span className="font-mono text-[#EDF0F6]">GROQ_API_KEY</span> and{' '}
            <span className="font-mono text-[#EDF0F6]">ELEVENLABS_API_KEY</span>.
          </li>
          <li>Restart the server and click Check Status above to verify live connection.</li>
        </ol>
      </div>
    </div>
  );
};
