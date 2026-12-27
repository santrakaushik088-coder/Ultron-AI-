import React, { useEffect, useRef, useState } from 'react';
import {
  AlarmClock,
  BatteryCharging,
  Camera,
  ExternalLink,
  Search,
  Trash2,
} from 'lucide-react';
import { ReminderItem, ScreenId } from '../../types/ultron';
import { playChime } from '../../lib/speech';

interface PhoneControlScreenProps {
  reminders: ReminderItem[];
  onAddReminder: (title: string, timeIso: string) => void;
  onDeleteReminder: (id: string) => void;
  onNavigate: (screen: ScreenId) => void;
}

interface BatteryInfo {
  supported: boolean;
  level: number;
  charging: boolean;
}

export const PhoneControlScreen: React.FC<PhoneControlScreenProps> = ({
  reminders,
  onAddReminder,
  onDeleteReminder,
  onNavigate,
}) => {
  const [battery, setBattery] = useState<BatteryInfo>({
    supported: false,
    level: -1,
    charging: false,
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [remTitle, setRemTitle] = useState('');
  const [remTime, setRemTime] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [phoneImgFailed, setPhoneImgFailed] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    const nav = navigator as unknown as {
      getBattery?: () => Promise<{
        level: number;
        charging: boolean;
        addEventListener: (ev: string, fn: () => void) => void;
      }>;
    };

    if (typeof nav.getBattery !== 'function') return;

    nav
      .getBattery()
      .then((bat) => {
        const update = () => {
          setBattery({
            supported: true,
            level: Math.round(bat.level * 100),
            charging: bat.charging,
          });
        };
        update();
        bat.addEventListener('levelchange', update);
        bat.addEventListener('chargingchange', update);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const toggleCamera = async () => {
    setCameraError('');
    if (cameraOpen) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setCameraOpen(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      setCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch {
      setCameraError('Camera access was denied or unavailable on this device.');
    }
  };

  const handleCreateReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remTitle.trim() || !remTime) return;
    const dt = new Date(remTime);
    if (Number.isNaN(dt.getTime())) return;
    onAddReminder(remTitle.trim(), dt.toISOString());
    setRemTitle('');
    setRemTime('');
    playChime();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between p-6 rounded-2xl metallic-panel space-y-4">
          <div>
            <p className="text-xs font-medium text-[#98A1B1]">
              Motorola Edge 60 Fusion · Web & Native Bridge
            </p>
            <h1 className="mt-1 font-display text-3xl font-semibold text-[#EDF0F6]">
              Phone Control
            </h1>
            <p className="mt-2 text-sm text-[#98A1B1] leading-relaxed">
              Use live browser-supported tools right now (battery status, camera,
              reminders with chimes, web search). OS-level app launching, system
              settings, and notification reading run inside the downloadable Kotlin
              Android APK.
            </p>
          </div>

          <div className="pt-4 border-t border-[#D4DCEA]/10 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <BatteryCharging className="w-6 h-6 text-[#E11D2E]" />
              <div>
                <div className="text-xs text-[#707889]">Device Battery</div>
                <div className="text-lg font-semibold text-[#EDF0F6] tabular-nums">
                  {battery.supported
                    ? `${battery.level}% ${battery.charging ? '· Charging' : '· On battery'}`
                    : 'Not exposed by this browser'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="min-h-[42px] px-4 rounded-lg bg-[#1A1D26] hover:bg-[#232734] text-xs font-medium text-[#EDF0F6] whitespace-nowrap shrink-0"
            >
              Get Android Source Kit
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-[#D4DCEA]/12 min-h-[220px]">
          {!phoneImgFailed ? (
            <img
              src="/src/assets/images/ultron_android_preview_1798343192333.jpg"
              alt="Brushed titanium Android smartphone preview"
              referrerPolicy="no-referrer"
              onError={() => setPhoneImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-[#13161E]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#090A0D]/90 via-transparent to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 text-xs text-[#CFD5E1]">
            Android 14/15 ready via official PackageManager, AlarmClock, Settings,
            and NotificationListener APIs.
          </div>
        </div>
      </div>

      {/* Live web controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Reminders & Alarms */}
        <div className="p-6 rounded-2xl metallic-panel space-y-5">
          <div className="flex items-center gap-2">
            <AlarmClock className="w-5 h-5 text-[#E11D2E]" />
            <h2 className="font-display text-lg font-semibold text-[#EDF0F6]">
              Reminders & Alarms
            </h2>
          </div>

          <form onSubmit={handleCreateReminder} className="space-y-3">
            <input
              type="text"
              value={remTitle}
              onChange={(e) => setRemTitle(e.target.value)}
              placeholder="Reminder title (e.g. Faculty meeting)"
              className="w-full min-h-[42px] px-3 rounded-lg bg-[#0D0F15] border border-[#D4DCEA]/15 text-sm text-[#EDF0F6]"
            />
            <div className="flex gap-2">
              <input
                type="datetime-local"
                value={remTime}
                onChange={(e) => setRemTime(e.target.value)}
                className="flex-1 min-w-0 min-h-[42px] px-3 rounded-lg bg-[#0D0F15] border border-[#D4DCEA]/15 text-sm text-[#EDF0F6]"
              />
              <button
                type="submit"
                className="min-h-[42px] px-4 rounded-lg bg-[#E11D2E] hover:bg-[#C81727] text-white text-sm font-medium whitespace-nowrap shrink-0"
              >
                Set
              </button>
            </div>
          </form>

          <div className="divide-y divide-[#D4DCEA]/10">
            {reminders.length === 0 ? (
              <p className="py-3 text-xs text-[#707889]">
                No active reminders scheduled.
              </p>
            ) : (
              reminders.map((r) => (
                <div
                  key={r.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-medium text-[#EDF0F6]">
                      {r.title}
                    </div>
                    <div className="text-xs text-[#707889] tabular-nums">
                      {new Date(r.timeIso).toLocaleString()}
                      {r.triggered ? ' · Triggered' : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteReminder(r.id)}
                    aria-label="Delete reminder"
                    className="p-2 text-[#707889] hover:text-[#E11D2E]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Camera & Web Search */}
        <div className="space-y-6">
          <div className="p-6 rounded-2xl metallic-panel space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-[#E11D2E]" />
                <h2 className="font-display text-lg font-semibold text-[#EDF0F6]">
                  Live Camera Preview
                </h2>
              </div>
              <button
                type="button"
                onClick={() => void toggleCamera()}
                className="min-h-[38px] px-4 rounded-lg bg-[#1A1D26] hover:bg-[#232734] text-xs font-medium text-[#EDF0F6]"
              >
                {cameraOpen ? 'Close Camera' : 'Open Camera'}
              </button>
            </div>
            {cameraError && (
              <p className="text-xs text-[#F8C2C7]">{cameraError}</p>
            )}
            {cameraOpen && (
              <video
                ref={videoRef}
                muted
                playsInline
                className="w-full rounded-xl bg-black aspect-video object-cover"
              />
            )}
          </div>

          <div className="p-6 rounded-2xl metallic-panel space-y-4">
            <div className="flex items-center gap-2">
              <Search className="w-5 h-5 text-[#E11D2E]" />
              <h2 className="font-display text-lg font-semibold text-[#EDF0F6]">
                Web Search Launcher
              </h2>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search query..."
                className="flex-1 min-w-0 min-h-[42px] px-3 rounded-lg bg-[#0D0F15] border border-[#D4DCEA]/15 text-sm text-[#EDF0F6]"
              />
              {searchQuery.trim() ? (
                <a
                  href={`https://www.google.com/search?q=${encodeURIComponent(searchQuery.trim())}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] px-4 rounded-lg bg-[#E11D2E] hover:bg-[#C81727] text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <span>Search</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="min-h-[42px] px-4 rounded-lg bg-[#1A1D26] text-xs font-medium text-[#707889] cursor-not-allowed"
                >
                  Search
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Honest Android capability matrix */}
      <div className="p-6 rounded-2xl metallic-panel overflow-x-auto">
        <h2 className="font-display text-lg font-semibold text-[#EDF0F6] mb-4">
          Android Capability Boundary Matrix
        </h2>
        <table className="w-full text-sm text-left min-w-[560px]">
          <thead>
            <tr className="border-b border-[#D4DCEA]/12 text-xs text-[#98A1B1]">
              <th className="py-2.5 pr-4 font-medium">Integration</th>
              <th className="py-2.5 px-4 font-medium">In This Web App</th>
              <th className="py-2.5 pl-4 font-medium">In Kotlin Android APK</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D4DCEA]/8 text-[#CFD5E1]">
            <tr>
              <td className="py-3 pr-4">Battery Status</td>
              <td className="py-3 px-4">Supported where browser exposes API</td>
              <td className="py-3 pl-4">BatteryManager (native)</td>
            </tr>
            <tr>
              <td className="py-3 pr-4">Camera</td>
              <td className="py-3 px-4">Live WebRTC preview above</td>
              <td className="py-3 pl-4">MediaStore camera intent</td>
            </tr>
            <tr>
              <td className="py-3 pr-4">Alarms & Reminders</td>
              <td className="py-3 px-4">In-tab timer chime & notification</td>
              <td className="py-3 pl-4">AlarmClock.ACTION_SET_ALARM</td>
            </tr>
            <tr>
              <td className="py-3 pr-4">Launch Installed Apps</td>
              <td className="py-3 px-4 text-[#98A1B1]">Requires Android APK</td>
              <td className="py-3 pl-4">PackageManager launch intent</td>
            </tr>
            <tr>
              <td className="py-3 pr-4">Read Other App Notifications</td>
              <td className="py-3 px-4 text-[#98A1B1]">Requires Android APK</td>
              <td className="py-3 pl-4">NotificationListenerService (opt-in)</td>
            </tr>
            <tr>
              <td className="py-3 pr-4">Open System Settings</td>
              <td className="py-3 px-4 text-[#98A1B1]">Requires Android APK</td>
              <td className="py-3 pl-4">Settings.ACTION_SETTINGS</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};
