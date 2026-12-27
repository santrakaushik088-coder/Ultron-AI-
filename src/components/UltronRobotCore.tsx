import React, { useState } from 'react';
import { Cpu } from 'lucide-react';
import { RobotState } from '../types/ultron';

interface UltronRobotCoreProps {
  state: RobotState;
  size?: 'md' | 'lg' | 'xl';
  hudIntensity?: 'subtle' | 'balanced' | 'high';
  reducedMotion?: boolean;
  audioLevel?: number;
  caption?: string;
}

const SIZE_MAP = {
  md: 'w-56 h-56 sm:w-64 sm:h-64',
  lg: 'w-64 h-64 sm:w-80 sm:h-80',
  xl: 'w-72 h-72 sm:w-96 sm:h-96',
};

const STATE_LABELS: Record<RobotState, string> = {
  idle: 'Standby',
  listening: 'Listening',
  thinking: 'Reasoning',
  speaking: 'Speaking',
};

export const UltronRobotCore: React.FC<UltronRobotCoreProps> = ({
  state,
  size = 'lg',
  hudIntensity = 'balanced',
  reducedMotion = false,
  audioLevel = 0,
  caption,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const glowStrength =
    hudIntensity === 'high' ? 1 : hudIntensity === 'subtle' ? 0.45 : 0.72;
  const activeBoost =
    state === 'speaking'
      ? Math.min(1, 0.75 + audioLevel * 0.5)
      : state === 'listening'
        ? 0.92
        : state === 'thinking'
          ? 0.8
          : 0.48;
  const eyeOpacity = Math.min(1, glowStrength * activeBoost);

  const ringColor =
    state === 'listening' || state === 'speaking'
      ? 'rgba(225, 29, 46, 0.65)'
      : state === 'thinking'
        ? 'rgba(207, 213, 225, 0.5)'
        : 'rgba(207, 213, 225, 0.22)';

  const outerScale =
    state === 'speaking' && !reducedMotion
      ? 1 + Math.min(0.06, audioLevel * 0.08)
      : 1;

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      <div
        className={`relative ${SIZE_MAP[size]} flex items-center justify-center transition-transform duration-150`}
        style={{ transform: `scale(${outerScale.toFixed(3)})` }}
      >
        {/* Outer rotating holographic precision arc */}
        <svg
          className={`absolute inset-0 w-full h-full pointer-events-none ${
            !reducedMotion ? 'animate-hud-spin' : ''
          }`}
          viewBox="0 0 360 360"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="180"
            cy="180"
            r="172"
            stroke="rgba(212,220,234,0.14)"
            strokeWidth="1"
          />
          <path
            d="M 180 8 A 172 172 0 0 1 329 94"
            stroke={ringColor}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M 180 352 A 172 172 0 0 1 31 266"
            stroke={ringColor}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>

        {/* Inner counter-rotating tick ring */}
        <svg
          className={`absolute inset-3 w-[calc(100%-1.5rem)] h-[calc(100%-1.5rem)] pointer-events-none ${
            !reducedMotion ? 'animate-hud-spin-reverse' : ''
          }`}
          viewBox="0 0 320 320"
          fill="none"
          aria-hidden="true"
          style={{ animationDuration: state === 'thinking' ? '10s' : '32s' }}
        >
          <circle
            cx="160"
            cy="160"
            r="150"
            stroke="rgba(225,29,46,0.28)"
            strokeWidth="1"
            strokeDasharray="6 14"
          />
          <circle
            cx="160"
            cy="160"
            r="142"
            stroke="rgba(212,220,234,0.1)"
            strokeWidth="1"
          />
        </svg>

        {/* Ambient red optical aura behind metallic bust */}
        <div
          className={`absolute inset-8 rounded-full pointer-events-none transition-opacity duration-300 ${
            !reducedMotion && state !== 'idle' ? 'animate-optic-breathe' : ''
          }`}
          style={{
            background:
              'radial-gradient(circle, rgba(225,29,46,0.28) 0%, rgba(16,18,24,0) 70%)',
            opacity: eyeOpacity,
          }}
        />

        {/* Circular machined metallic viewport with generated robot hero */}
        <div className="relative w-[78%] h-[78%] rounded-full overflow-hidden border border-[#CFD5E1]/25 bg-[#090A0D] shadow-[0_24px_60px_rgba(0,0,0,0.72)]">
          {!imgFailed ? (
            <img
              src="/src/assets/images/ultron_robot_hero_1798343190089.jpg"
              alt="ULTRON AI silver metallic humanoid robot with glowing red eyes"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover object-top scale-[1.06]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#1E232D] to-[#090A0D] text-[#CFD5E1]">
              <Cpu className="w-12 h-12 text-[#E11D2E] mb-2" />
              <span className="font-display text-sm font-semibold">ULTRON AI</span>
            </div>
          )}

          {/* Subtle holographic red eye optic overlays positioned over the portrait eyes */}
          {!imgFailed && (
            <>
              <div
                className={`absolute rounded-full pointer-events-none mix-blend-screen transition-opacity duration-200 ${
                  !reducedMotion && (state === 'listening' || state === 'speaking')
                    ? 'animate-optic-breathe'
                    : ''
                }`}
                style={{
                  top: '35.5%',
                  left: '36.5%',
                  width: '10.5%',
                  height: '5.5%',
                  background:
                    'radial-gradient(ellipse at center, rgba(255,90,104,0.95) 0%, rgba(225,29,46,0.55) 45%, rgba(225,29,46,0) 78%)',
                  opacity: eyeOpacity,
                }}
              />
              <div
                className={`absolute rounded-full pointer-events-none mix-blend-screen transition-opacity duration-200 ${
                  !reducedMotion && (state === 'listening' || state === 'speaking')
                    ? 'animate-optic-breathe'
                    : ''
                }`}
                style={{
                  top: '35.5%',
                  right: '36.5%',
                  width: '10.5%',
                  height: '5.5%',
                  background:
                    'radial-gradient(ellipse at center, rgba(255,90,104,0.95) 0%, rgba(225,29,46,0.55) 45%, rgba(225,29,46,0) 78%)',
                  opacity: eyeOpacity,
                }}
              />
            </>
          )}

          {/* Horizontal scan shimmer during listening / thinking */}
          {(state === 'listening' || state === 'thinking') && !reducedMotion && (
            <div
              className="absolute left-0 right-0 h-8 pointer-events-none animate-optic-scan"
              style={{
                top: '38%',
                background:
                  'linear-gradient(180deg, transparent 0%, rgba(225,29,46,0.28) 50%, transparent 100%)',
              }}
            />
          )}

          {/* Subtle bottom vignette to merge metallic frame */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#090A0D]/70 via-transparent to-[#090A0D]/20 pointer-events-none" />
        </div>
      </div>

      {/* Quiet unboxed state caption below robot */}
      <div className="mt-4 flex items-center gap-2 text-xs text-[#98A1B1]">
        <span className="font-medium text-[#EDF0F6]">{STATE_LABELS[state]}</span>
        <span aria-hidden="true">·</span>
        <span>{caption || 'Ready for Boss'}</span>
      </div>
    </div>
  );
};
