import React, { useEffect, useState } from 'react';
import { Copy, Download, FileCode, RotateCcw } from 'lucide-react';
import { UserPreferences } from '../../types/ultron';

interface KitFile {
  path: string;
  title: string;
  category: string;
  content: string;
}

interface SettingsApkScreenProps {
  preferences: UserPreferences;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onResetAllData: () => void;
}

export const SettingsApkScreen: React.FC<SettingsApkScreenProps> = ({
  preferences,
  onUpdatePreferences,
  onResetAllData,
}) => {
  const [kitFiles, setKitFiles] = useState<KitFile[]>([]);
  const [selectedPath, setSelectedPath] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch('/api/android-kit/manifest')
      .then((r) => r.json())
      .then((data: { files?: KitFile[] }) => {
        if (Array.isArray(data.files) && data.files.length > 0) {
          setKitFiles(data.files);
          setSelectedPath(data.files[0].path);
        }
      })
      .catch(() => undefined);
  }, []);

  const activeFile = kitFiles.find((f) => f.path === selectedPath) || kitFiles[0] || null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#EDF0F6]">
            App Settings & Android Source Kit
          </h1>
          <p className="mt-1 text-sm text-[#98A1B1]">
            Customize HUD behavior and download the complete Kotlin / Jetpack Compose
            source bundle for building the APK on Android Studio.
          </p>
        </div>

        <a
          href="/api/android-kit/download"
          className="min-h-[44px] px-5 rounded-lg bg-[#E11D2E] hover:bg-[#C81727] text-white text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>Download Android ZIP</span>
        </a>
      </div>

      {/* App preferences */}
      <div className="p-6 rounded-2xl metallic-panel grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <div>
          <label className="block text-xs text-[#98A1B1] mb-1.5">
            Robot Eye Glow Intensity
          </label>
          <select
            value={preferences.hudIntensity}
            onChange={(e) =>
              onUpdatePreferences({
                hudIntensity: e.target.value as UserPreferences['hudIntensity'],
              })
            }
            className="w-full min-h-[42px] px-3 rounded-lg bg-[#0D0F15] border border-[#D4DCEA]/15 text-sm text-[#EDF0F6]"
          >
            <option value="subtle">Subtle</option>
            <option value="balanced">Balanced</option>
            <option value="high">High</option>
          </select>
        </div>

        <label className="flex items-center gap-3 p-3 rounded-xl bg-[#0D0F15] border border-[#D4DCEA]/10 cursor-pointer text-sm text-[#CFD5E1]">
          <input
            type="checkbox"
            checked={preferences.autoSpeakReplies}
            onChange={(e) =>
              onUpdatePreferences({ autoSpeakReplies: e.target.checked })
            }
            className="w-4 h-4 accent-[#E11D2E]"
          />
          <span>Auto-speak voice replies</span>
        </label>

        <label className="flex items-center gap-3 p-3 rounded-xl bg-[#0D0F15] border border-[#D4DCEA]/10 cursor-pointer text-sm text-[#CFD5E1]">
          <input
            type="checkbox"
            checked={preferences.reducedMotion}
            onChange={(e) =>
              onUpdatePreferences({ reducedMotion: e.target.checked })
            }
            className="w-4 h-4 accent-[#E11D2E]"
          />
          <span>Reduced motion</span>
        </label>

        <button
          type="button"
          onClick={onResetAllData}
          className="min-h-[42px] px-4 rounded-xl border border-[#D4DCEA]/15 hover:border-[#E11D2E]/60 text-sm text-[#CFD5E1] inline-flex items-center justify-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset Local Data</span>
        </button>
      </div>

      {/* Transparent build note */}
      <div className="p-5 rounded-2xl bg-[#13161E] border border-[#D4DCEA]/12 text-sm text-[#CFD5E1] leading-relaxed">
        <strong className="text-[#EDF0F6]">APK Build Note:</strong> This cloud web
        workspace cannot run Android Gradle compilers to output a signed binary{' '}
        <span className="font-mono">.apk</span> directly. Download the complete
        zero-secret Kotlin / Jetpack Compose project ZIP above, open it in Android
        Studio, set <span className="font-mono">ULTRON_BACKEND_URL</span> in{' '}
        <span className="font-mono">local.properties</span>, and follow the included
        Motorola Edge 60 Fusion installation guide.
      </div>

      {/* Source code viewer */}
      <div className="rounded-2xl metallic-panel overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[480px]">
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#D4DCEA]/10 bg-[#0D0F15] p-3 space-y-1 max-h-[480px] overflow-y-auto">
          <div className="px-2 pb-2 text-xs font-medium text-[#707889]">
            Included Project Files ({kitFiles.length})
          </div>
          {kitFiles.map((f) => {
            const active = activeFile?.path === f.path;
            return (
              <button
                key={f.path}
                type="button"
                onClick={() => setSelectedPath(f.path)}
                className={`w-full px-3 py-2.5 rounded-lg text-left transition-colors flex items-start gap-2 ${
                  active
                    ? 'bg-[#1A1D26] text-[#EDF0F6]'
                    : 'text-[#98A1B1] hover:bg-[#14171F] hover:text-[#EDF0F6]'
                }`}
              >
                <FileCode
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    active ? 'text-[#E11D2E]' : 'text-[#707889]'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-medium truncate">{f.title}</div>
                  <div className="text-[11px] font-mono text-[#707889] truncate">
                    {f.path}
                  </div>
                </div>
              </button>
            );
          })}
        </aside>

        <div className="lg:col-span-8 flex flex-col min-w-0 bg-[#090A0D]">
          {activeFile && (
            <>
              <div className="px-4 py-3 border-b border-[#D4DCEA]/10 flex items-center justify-between gap-3">
                <span className="text-xs font-mono text-[#CFD5E1] truncate">
                  {activeFile.path}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard
                      .writeText(activeFile.content)
                      .catch(() => undefined);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  }}
                  className="min-h-[32px] px-3 rounded-lg bg-[#1A1D26] hover:bg-[#232734] text-xs text-[#EDF0F6] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre className="p-4 text-xs font-mono text-[#CFD5E1] overflow-auto max-h-[430px] leading-relaxed">
                <code>{activeFile.content}</code>
              </pre>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
