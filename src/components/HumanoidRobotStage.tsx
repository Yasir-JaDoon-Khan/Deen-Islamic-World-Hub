import React, { useEffect, useState } from 'react';
import { Bot, Maximize2 } from 'lucide-react';
import femaleRobotClosed from '../assets/images/humanoid_robot_teacher_1798550249638.jpg';
import femaleRobotOpen from '../assets/images/humanoid_robot_teacher_open_1798551759631.jpg';
import maleRobotClosed from '../assets/images/humanoid_robot_male_1798550249934.jpg';
import maleRobotOpen from '../assets/images/humanoid_robot_male_open_1798551761034.jpg';

export type HumanoidRobotState = 'idle' | 'listening' | 'thinking' | 'speaking';

interface HumanoidRobotStageProps {
  state: HumanoidRobotState;
  variant: 'female' | 'male';
  statusText: string;
  inputLevel?: number;
  onExpand?: () => void;
  className?: string;
}

const STATE_RING_CLASS: Record<HumanoidRobotState, string> = {
  idle: 'ring-1 ring-[#38BDF8]/25',
  listening: 'ring-2 ring-[#EF4444]/80 shadow-[0_0_28px_rgba(239,68,68,0.28)]',
  thinking: 'ring-2 ring-[#818CF8]/75 shadow-[0_0_26px_rgba(129,140,248,0.25)]',
  speaking: 'ring-2 ring-[#38BDF8]/85 shadow-[0_0_32px_rgba(56,189,248,0.34)]',
};

const BAR_HEIGHT_WEIGHTS = [0.55, 0.9, 1.0, 0.78, 0.5];

export const HumanoidRobotStage: React.FC<HumanoidRobotStageProps> = ({
  state,
  variant,
  statusText,
  inputLevel = 0,
  onExpand,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [mouthOpen, setMouthOpen] = useState(false);

  const closedSrc = variant === 'male' ? maleRobotClosed : femaleRobotClosed;
  const openSrc = variant === 'male' ? maleRobotOpen : femaleRobotOpen;

  const label =
    variant === 'male'
      ? 'Humanoid AI English coach beside a studio microphone'
      : 'Humanoid AI English teacher beside a studio condenser microphone';

  // Natural lip-sync mouth movement rhythm while the AI teacher is speaking
  useEffect(() => {
    if (state !== 'speaking') {
      setMouthOpen(false);
      return;
    }

    let timeoutId = 0;
    let active = true;
    const step = (openNext: boolean) => {
      if (!active) return;
      setMouthOpen(openNext);
      const delay = openNext ? 140 + Math.random() * 120 : 95 + Math.random() * 95;
      timeoutId = window.setTimeout(() => step(!openNext), delay);
    };
    step(true);

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
      setMouthOpen(false);
    };
  }, [state]);

  const isLive = state === 'listening' || state === 'speaking';
  const clampedLevel = Math.max(0.18, Math.min(1, inputLevel));
  const isClickable = typeof onExpand === 'function';

  const content = (
    <>
      {imgFailed ? (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center text-[#E2E8F0]">
          <Bot className="w-16 h-16 text-[#38BDF8]" />
          <p className="font-display text-lg font-semibold">AI Robot Teacher</p>
        </div>
      ) : (
        <div
          className={`relative w-full h-full transition-transform duration-700 ease-out ${
            state === 'speaking'
              ? 'scale-[1.03]'
              : state === 'listening'
                ? 'scale-[1.015]'
                : 'scale-100'
          }`}
        >
          {/* Closed mouth base frame */}
          <img
            src={closedSrc}
            alt={label}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-top select-none"
          />
          {/* Open mouth speaking frame crossfaded smoothly during speech */}
          <img
            src={openSrc}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className={`absolute inset-0 w-full h-full object-cover object-top select-none transition-opacity duration-75 ${
              mouthOpen ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>
      )}

      {/* Subtle corner expand cue when clickable */}
      {isClickable && (
        <span
          aria-hidden="true"
          className="absolute top-3 right-3 px-2.5 py-1.5 rounded-lg bg-[#040B1A]/65 text-white/95 text-[11px] font-medium inline-flex items-center gap-1.5 backdrop-blur-sm border border-white/15"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          Tap to open
        </span>
      )}

      {/* Subtle luminance glow only while speaking or listening */}
      {state === 'speaking' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(56,189,248,0.14),transparent_60%)]"
        />
      )}
      {state === 'listening' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(239,68,68,0.14),transparent_62%)]"
        />
      )}

      {/* Measured contrast scrim at bottom with status text + live voice equalizer */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#030A14]/92 via-[#030A14]/45 to-transparent px-4 pt-10 pb-3 flex items-end justify-between gap-3">
        <p
          className={`text-xs sm:text-[13px] font-semibold tracking-tight ${
            state === 'listening'
              ? 'text-[#FCA5A5]'
              : state === 'speaking'
                ? 'text-[#7DD3FC]'
                : state === 'thinking'
                  ? 'text-[#C7D2FE]'
                  : 'text-[#E2E8F0]'
          }`}
        >
          {statusText}
        </p>

        <div className="flex items-end gap-1 h-5" aria-hidden="true">
          {BAR_HEIGHT_WEIGHTS.map((weight, idx) => {
            const heightPct = isLive
              ? state === 'listening'
                ? Math.round(22 + clampedLevel * weight * 78)
                : Math.round(30 + ((idx % 2 === 0 ? 0.65 : 0.95) * weight) * 65)
              : state === 'thinking'
                ? Math.round(28 + (idx === 2 ? 26 : 12))
                : 18;
            return (
              <span
                key={idx}
                className={`w-1 rounded-full transition-all duration-150 ${
                  state === 'listening'
                    ? 'bg-[#F87171]'
                    : state === 'speaking'
                      ? 'bg-[#38BDF8] animate-pulse'
                      : state === 'thinking'
                        ? 'bg-[#818CF8]'
                        : 'bg-[#94A3B8]/60'
                }`}
                style={{
                  height: `${heightPct}%`,
                  animationDelay: state === 'speaking' ? `${idx * 110}ms` : undefined,
                }}
              />
            );
          })}
        </div>
      </div>
    </>
  );

  const sharedClasses = `relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#071526] via-[#0B1F35] to-[#06111F] transition-all duration-200 ${STATE_RING_CLASS[state]} ${className}`;

  if (isClickable) {
    return (
      <button
        type="button"
        onClick={onExpand}
        aria-label="Open full-screen AI teacher speaking room"
        className={`${sharedClasses} block text-left cursor-pointer hover:ring-2 hover:ring-[#38BDF8]/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]`}
      >
        {content}
      </button>
    );
  }

  return <div className={sharedClasses}>{content}</div>;
};
