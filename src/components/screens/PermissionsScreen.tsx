import React, { useEffect, useState } from 'react';
import { Bell, Camera, Mic, RefreshCw } from 'lucide-react';

type PermState = 'granted' | 'denied' | 'prompt' | 'unknown';

export const PermissionsScreen: React.FC = () => {
  const [micState, setMicState] = useState<PermState>('unknown');
  const [camState, setCamState] = useState<PermState>('unknown');
  const [notifState, setNotifState] = useState<PermState>('unknown');
  const [feedback, setFeedback] = useState('');

  const probePermissions = async () => {
    try {
      if (navigator.permissions?.query) {
        const mic = await navigator.permissions
          .query({ name: 'microphone' as PermissionName })
          .catch(() => null);
        if (mic) setMicState(mic.state as PermState);

        const cam = await navigator.permissions
          .query({ name: 'camera' as PermissionName })
          .catch(() => null);
        if (cam) setCamState(cam.state as PermState);
      }
    } catch {
      // ignore unsupported permission query
    }

    if (typeof Notification !== 'undefined') {
      setNotifState(
        Notification.permission === 'default'
          ? 'prompt'
          : (Notification.permission as PermState)
      );
    }
  };

  useEffect(() => {
    void probePermissions();
  }, []);

  const requestMic = async () => {
    setFeedback('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setMicState('granted');
      setFeedback('Microphone access granted.');
    } catch {
      setMicState('denied');
      setFeedback('Microphone access was denied by the browser.');
    }
  };

  const requestCamera = async () => {
    setFeedback('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((t) => t.stop());
      setCamState('granted');
      setFeedback('Camera access granted.');
    } catch {
      setCamState('denied');
      setFeedback('Camera access was denied by the browser.');
    }
  };

  const requestNotifications = async () => {
    setFeedback('');
    if (typeof Notification === 'undefined') {
      setFeedback('Notifications API is not available in this browser.');
      return;
    }
    const result = await Notification.requestPermission();
    setNotifState(result === 'default' ? 'prompt' : (result as PermState));
    setFeedback(`Notifications permission is now: ${result}.`);
  };

  const rows = [
    {
      title: 'Microphone',
      androidPerm: 'RECORD_AUDIO · FOREGROUND_SERVICE_MICROPHONE',
      purpose: 'Speech-to-text, live voice conversation, and Voice Studio recordings.',
      state: micState,
      onRequest: requestMic,
      icon: Mic,
    },
    {
      title: 'Camera',
      androidPerm: 'CAMERA',
      purpose: 'Live camera preview from Phone Control.',
      state: camState,
      onRequest: requestCamera,
      icon: Camera,
    },
    {
      title: 'Notifications',
      androidPerm: 'POST_NOTIFICATIONS',
      purpose: 'Scheduled reminder alerts and visible foreground voice indicator.',
      state: notifState,
      onRequest: requestNotifications,
      icon: Bell,
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#EDF0F6]">
            Permissions
          </h1>
          <p className="mt-1 text-sm text-[#98A1B1]">
            ULTRON AI requests permissions explicitly and never bypasses OS security.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void probePermissions()}
          className="min-h-[40px] px-4 rounded-lg bg-[#1A1D26] hover:bg-[#232734] border border-[#D4DCEA]/15 text-xs font-medium text-[#EDF0F6] inline-flex items-center gap-2"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Recheck</span>
        </button>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-[#161922] border border-[#D4DCEA]/15 text-sm text-[#EDF0F6]">
          {feedback}
        </div>
      )}

      <div className="rounded-2xl metallic-panel divide-y divide-[#D4DCEA]/10">
        {rows.map((row) => {
          const Icon = row.icon;
          return (
            <div
              key={row.title}
              className="p-5 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3 max-w-xl">
                <Icon className="w-5 h-5 text-[#E11D2E] mt-0.5 shrink-0" />
                <div className="space-y-1">
                  <div className="text-base font-semibold text-[#EDF0F6]">
                    {row.title}{' '}
                    <span className="text-xs font-normal text-[#98A1B1] capitalize">
                      · {row.state}
                    </span>
                  </div>
                  <p className="text-sm text-[#98A1B1]">{row.purpose}</p>
                  <div className="text-[11px] font-mono text-[#707889]">
                    Android equivalent: {row.androidPerm}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void row.onRequest()}
                className="min-h-[40px] px-4 rounded-lg bg-[#E11D2E] hover:bg-[#C81727] text-white text-xs font-medium whitespace-nowrap shrink-0"
              >
                {row.state === 'granted' ? 'Verify Access' : 'Request Permission'}
              </button>
            </div>
          );
        })}
      </div>

      <div className="p-6 rounded-2xl metallic-panel space-y-2 text-sm text-[#98A1B1]">
        <h2 className="font-display text-lg font-semibold text-[#EDF0F6]">
          Optional Native Android Permissions (Motorola Edge 60 Fusion)
        </h2>
        <p className="leading-relaxed">
          Inside the downloadable Kotlin project, Notification Access
          (<span className="font-mono text-[#CFD5E1]">BIND_NOTIFICATION_LISTENER_SERVICE</span>)
          and Alarm permission (<span className="font-mono text-[#CFD5E1]">SET_ALARM</span>)
          are enabled only when you explicitly grant them inside Android Settings.
        </p>
      </div>
    </div>
  );
};
