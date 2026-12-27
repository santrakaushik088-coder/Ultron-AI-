import React from 'react';
import { RobotState } from '../types/ultron';

interface VoiceWaveformProps {
  state: RobotState;
  bars?: number;
  level?: number;
  compact?: boolean;
  reducedMotion?: boolean;
}

export const VoiceWaveform: React.FC<VoiceWaveformProps> = ({
  state,
  bars = 24,
  level = 0,
  compact = false,
  reducedMotion = false,
}) => {
  const isActive = state === 'listening' || state === 'speaking' || state === 'thinking';
  const heightClass = compact ? 'h-8' : 'h-12';

  return (
    <div
      className={`flex items-center justify-center gap-1 ${heightClass}`}
      aria-label={`Audio waveform: ${state}`}
      role="img"
    >
      {Array.from({ length: bars }).map((_, idx) => {
        const centerDist = Math.abs(idx - (bars - 1) / 2) / ((bars - 1) / 2);
        const envelope = 1 - centerDist * 0.65;
        const dynamicHeight =
          level > 0.02
            ? Math.max(0.18, Math.min(1, level * 1.45 * envelope))
            : isActive
              ? Math.max(0.24, envelope * (state === 'thinking' ? 0.52 : 0.88))
              : 0.16 * envelope + 0.08;

        const barColor =
          state === 'listening' || state === 'speaking'
            ? 'bg-[#E11D2E]'
            : state === 'thinking'
              ? 'bg-[#CBD2DF]'
              : 'bg-[#4D5566]';

        return (
          <span
            key={idx}
            className={`w-[3px] rounded-full transition-transform duration-150 ${barColor} ${
              isActive && !reducedMotion && level <= 0.02 ? 'animate-wave-bar' : ''
            }`}
            style={{
              height: '100%',
              transform: `scaleY(${dynamicHeight.toFixed(2)})`,
              animationDelay: `${(idx % 7) * 90}ms`,
              animationDuration: state === 'thinking' ? '1.3s' : '0.78s',
              opacity: isActive ? 0.55 + envelope * 0.45 : 0.45,
            }}
          />
        );
      })}
    </div>
  );
};
