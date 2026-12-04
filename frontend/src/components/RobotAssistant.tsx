import React, { useEffect, useState } from 'react';
import { ShieldAlert, Volume2, VolumeX, Mic } from 'lucide-react';
import { RobotState } from '../types/robot';

interface RobotAssistantProps {
  state: RobotState;
  speakingPulse?: boolean;
  compact?: boolean;
  statusDetail?: string;
  blockedSummary?: string | null;
  isListening?: boolean;
  isSpeaking?: boolean;
  muted?: boolean;
  autoSpeak?: boolean;
  onToggleMute?: () => void;
  onToggleAutoSpeak?: () => void;
  onStopSpeaking?: () => void;
}

const STATE_LABELS: Record<RobotState, { title: string; subtitle: string }> = {
  IDLE: {
    title: 'Guard Active',
    subtitle: 'Ready to assist within task boundaries',
  },
  LISTENING: {
    title: 'Listening',
    subtitle: 'Speak clearly — review text before sending',
  },
  THINKING: {
    title: 'Thinking',
    subtitle: 'Processing request & evaluating permissions',
  },
  WORKING: {
    title: 'Working',
    subtitle: 'Executing gateway-authorized tool operation',
  },
  SPEAKING: {
    title: 'Speaking',
    subtitle: 'Reading AI assistant response aloud',
  },
  PROTECTING: {
    title: 'Action Blocked',
    subtitle: 'Blocked unauthorized action before execution',
  },
  SUCCESS: {
    title: 'Completed',
    subtitle: 'Authorized operation completed cleanly',
  },
};

export const RobotAssistant: React.FC<RobotAssistantProps> = ({
  state,
  speakingPulse = false,
  compact = false,
  statusDetail,
  blockedSummary,
  isListening = false,
  isSpeaking = false,
  muted = false,
  autoSpeak = false,
  onToggleMute,
  onToggleAutoSpeak,
  onStopSpeaking,
}) => {
  const [isBlinking, setIsBlinking] = useState(false);
  const [thinkDot, setThinkDot] = useState(0);

  // Natural randomized idle blink (disabled only during THINKING / PROTECTING)
  useEffect(() => {
    let blinkTimeout: ReturnType<typeof setTimeout>;
    let resetTimeout: ReturnType<typeof setTimeout>;

    const scheduleBlink = () => {
      const delay = 2800 + Math.random() * 2400;
      blinkTimeout = setTimeout(() => {
        if (state !== 'PROTECTING') {
          setIsBlinking(true);
          resetTimeout = setTimeout(() => {
            setIsBlinking(false);
            scheduleBlink();
          }, 135);
        } else {
          scheduleBlink();
        }
      }, delay);
    };

    scheduleBlink();
    return () => {
      clearTimeout(blinkTimeout);
      clearTimeout(resetTimeout);
    };
  }, [state]);

  // Subtle indicator dot cycle for THINKING / WORKING
  useEffect(() => {
    if (state !== 'THINKING' && state !== 'WORKING') return;
    const interval = setInterval(() => {
      setThinkDot((d) => (d + 1) % 3);
    }, 340);
    return () => clearInterval(interval);
  }, [state]);

  const meta = STATE_LABELS[state];
  const isProtecting = state === 'PROTECTING';
  const isSuccess = state === 'SUCCESS';
  const isBusy = state === 'THINKING' || state === 'WORKING';

  // Head subtle orientation transforms (GPU accelerated)
  const headTransform =
    state === 'THINKING'
      ? 'rotate(-4deg) translateY(1px)'
      : state === 'LISTENING'
        ? 'rotate(2deg) translateY(-2px)'
        : state === 'SPEAKING'
          ? `translateY(${speakingPulse ? -2 : 0}px) rotate(${speakingPulse ? 1 : -1}deg)`
          : state === 'SUCCESS'
            ? 'translateY(-3px) rotate(1.5deg)'
            : state === 'PROTECTING'
              ? 'translateY(-1px) scale(1.01)'
              : 'rotate(0deg)';

  // Arm protective posture transforms
  const leftArmTransform = isProtecting
    ? 'rotate(-24deg) translate(14px, -16px)'
    : isSuccess
      ? 'rotate(-10deg) translate(4px, -6px)'
      : isBusy
        ? 'rotate(-5deg) translate(2px, -2px)'
        : 'rotate(0deg)';

  const rightArmTransform = isProtecting
    ? 'rotate(24deg) translate(-14px, -16px)'
    : isSuccess
      ? 'rotate(10deg) translate(-4px, -6px)'
      : isBusy
        ? 'rotate(5deg) translate(-2px, -2px)'
        : 'rotate(0deg)';

  const svgSizeClass = compact ? 'w-32 h-36' : 'w-72 h-80 md:w-80 md:h-[360px] xl:w-[360px] xl:h-[400px]';

  return (
    <div
      className={`relative flex flex-col items-center justify-center select-none ${
        compact ? 'py-2 px-4' : 'h-full w-full px-6 py-6'
      }`}
    >
      {/* Restrained red ambient radial lighting */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute rounded-full transition-all duration-500 ${
          compact ? 'w-40 h-40' : 'w-80 h-80 xl:w-96 xl:h-96'
        }`}
        style={{
          background: isProtecting
            ? 'radial-gradient(circle, rgba(239,51,64,0.34) 0%, rgba(167,25,40,0.14) 48%, rgba(5,5,5,0) 74%)'
            : isListening
              ? 'radial-gradient(circle, rgba(239,51,64,0.24) 0%, rgba(167,25,40,0.10) 45%, rgba(5,5,5,0) 72%)'
              : 'radial-gradient(circle, rgba(239,51,64,0.16) 0%, rgba(167,25,40,0.06) 44%, rgba(5,5,5,0) 70%)',
        }}
      />

      {/* Concentric pulse ring during Listening / Protecting */}
      {(isListening || isProtecting) && !compact && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute w-72 h-72 xl:w-80 xl:h-80 rounded-full border ${
            isProtecting
              ? 'border-[#EF3340]/55 robot-protect-ring'
              : 'border-[#EF3340]/35 robot-listen-ring'
          }`}
        />
      )}

      {/* Layered Original Sculpted Companion Robot */}
      <div className={`relative z-10 ${state !== 'PROTECTING' ? 'robot-float-anim' : ''}`}>
        <svg
          viewBox="0 0 320 360"
          className={`${svgSizeClass} drop-shadow-[0_24px_38px_rgba(0,0,0,0.85)]`}
          role="img"
          aria-label={`Live Security Guard AI Robot — Status: ${meta.title}`}
        >
          <defs>
            {/* Pearl white metallic body gradient */}
            <linearGradient id="robotShellWhite" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="52%" stopColor="#EBEBEF" />
              <stop offset="100%" stopColor="#C4C4CC" />
            </linearGradient>

            {/* Subtle top highlight */}
            <linearGradient id="robotShellTop" x1="50%" y1="0%" x2="50%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#DEDEE4" />
            </linearGradient>

            {/* Glossy obsidian black face visor */}
            <linearGradient id="visorBlack" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#141418" />
              <stop offset="50%" stopColor="#08080A" />
              <stop offset="100%" stopColor="#030304" />
            </linearGradient>

            {/* Glass reflection highlight */}
            <linearGradient id="visorGloss" x1="0%" y1="0%" x2="80%" y2="80%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.16)" />
              <stop offset="45%" stopColor="rgba(255,255,255,0.03)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0)" />
            </linearGradient>

            {/* Dark articulated joint */}
            <linearGradient id="jointDark" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#18181B" />
              <stop offset="50%" stopColor="#2A2A30" />
              <stop offset="100%" stopColor="#121215" />
            </linearGradient>

            {/* Illuminated Red LED Glow Filter */}
            <filter id="redLedGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="3.4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <filter id="shieldGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation={isProtecting ? '5.5' : '3'} result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Soft Ground Hover Shadow */}
          <ellipse cx="160" cy="342" rx="68" ry="10" fill="rgba(239, 51, 64, 0.14)" />
          <ellipse cx="160" cy="342" rx="46" ry="6" fill="rgba(0, 0, 0, 0.72)" />

          {/* LEFT ARTICULATED ARM */}
          <g
            style={{
              transform: leftArmTransform,
              transformOrigin: '86px 212px',
              transition: 'transform 0.36s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {/* Shoulder socket joint */}
            <circle cx="82" cy="212" r="15" fill="url(#jointDark)" stroke="#323238" strokeWidth="1.5" />
            <circle
              cx="82"
              cy="212"
              r="7"
              fill="none"
              stroke="#EF3340"
              strokeWidth="2"
              opacity={isProtecting || isBusy ? 0.95 : 0.65}
            />
            {/* Forearm capsule */}
            <rect
              x="54"
              y="214"
              width="28"
              height="68"
              rx="14"
              transform="rotate(10 68 248)"
              fill="url(#robotShellWhite)"
              stroke="#D4D4DC"
              strokeWidth="1"
            />
            {/* Hand fin */}
            <ellipse
              cx="63"
              cy="284"
              rx="11"
              ry="13"
              transform="rotate(10 63 284)"
              fill="url(#jointDark)"
              stroke="#3F3F46"
              strokeWidth="1"
            />
          </g>

          {/* RIGHT ARTICULATED ARM */}
          <g
            style={{
              transform: rightArmTransform,
              transformOrigin: '234px 212px',
              transition: 'transform 0.36s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {/* Shoulder socket joint */}
            <circle cx="238" cy="212" r="15" fill="url(#jointDark)" stroke="#323238" strokeWidth="1.5" />
            <circle
              cx="238"
              cy="212"
              r="7"
              fill="none"
              stroke="#EF3340"
              strokeWidth="2"
              opacity={isProtecting || isBusy ? 0.95 : 0.65}
            />
            {/* Forearm capsule */}
            <rect
              x="238"
              y="214"
              width="28"
              height="68"
              rx="14"
              transform="rotate(-10 252 248)"
              fill="url(#robotShellWhite)"
              stroke="#D4D4DC"
              strokeWidth="1"
            />
            {/* Hand fin */}
            <ellipse
              cx="257"
              cy="284"
              rx="11"
              ry="13"
              transform="rotate(-10 257 284)"
              fill="url(#jointDark)"
              stroke="#3F3F46"
              strokeWidth="1"
            />
          </g>

          {/* NECK COLUMN */}
          <rect x="142" y="170" width="36" height="28" rx="10" fill="url(#jointDark)" />
          <line x1="146" y1="183" x2="174" y2="183" stroke="#EF3340" strokeWidth="1.5" opacity="0.6" />

          {/* FUTURISTIC TORSO */}
          <path
            d="M 96 206 C 96 188, 224 188, 224 206 L 214 298 C 210 320, 110 320, 106 298 Z"
            fill="url(#robotShellWhite)"
            stroke="#DFDFE6"
            strokeWidth="1.2"
          />
          {/* Dark collar trim */}
          <path
            d="M 118 194 Q 160 206 202 194"
            fill="none"
            stroke="#1F1F24"
            strokeWidth="5"
            strokeLinecap="round"
          />

          {/* CHEST SECURITY EMBLEM HOUSING */}
          <circle
            cx="160"
            cy="248"
            r="31"
            fill="#0A0A0C"
            stroke={isProtecting ? '#EF3340' : '#27272D'}
            strokeWidth={isProtecting ? '2.5' : '1.5'}
          />
          {(state === 'WORKING' || isProtecting) && (
            <circle
              cx="160"
              cy="248"
              r="36"
              fill="none"
              stroke="#EF3340"
              strokeWidth="1.8"
              strokeDasharray="16 10"
              opacity={isProtecting ? 0.95 : 0.65}
            />
          )}

          {/* GLOWING RED CHEST SHIELD */}
          <g filter="url(#shieldGlow)">
            <path
              d="M 160 227 L 176 234 V 248 C 176 258, 169 266, 160 270 C 151 266, 144 258, 144 248 V 234 Z"
              fill={isProtecting ? '#EF3340' : '#17171B'}
              stroke="#EF3340"
              strokeWidth="2.2"
            />
            {/* Shield Core Accent */}
            {isSuccess ? (
              <path
                d="M 153 248 L 158 253 L 168 242"
                fill="none"
                stroke="#F5F5F5"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : isProtecting ? (
              <path
                d="M 154 242 L 166 254 M 166 242 L 154 254"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M 160 237 V 257 M 153 247 H 167"
                fill="none"
                stroke="#EF3340"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.9"
              />
            )}
          </g>

          {/* Lower abdomen accent seam */}
          <path
            d="M 126 296 Q 160 304 194 296"
            fill="none"
            stroke="#C4C4CD"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* HEAD ASSEMBLY (Smooth expressive tilt/nod) */}
          <g
            style={{
              transform: headTransform,
              transformOrigin: '160px 115px',
              transition: 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {/* LEFT & RIGHT EAR AUDIO PODS */}
            <g>
              <rect x="48" y="88" width="22" height="52" rx="11" fill="url(#jointDark)" stroke="#323238" strokeWidth="1.2" />
              <rect
                x="53"
                y="99"
                width="6"
                height="30"
                rx="3"
                fill="#EF3340"
                opacity={isListening || isSpeaking || isProtecting ? 1 : 0.72}
                filter="url(#redLedGlow)"
              />
              <rect x="250" y="88" width="22" height="52" rx="11" fill="url(#jointDark)" stroke="#323238" strokeWidth="1.2" />
              <rect
                x="261"
                y="99"
                width="6"
                height="30"
                rx="3"
                fill="#EF3340"
                opacity={isListening || isSpeaking || isProtecting ? 1 : 0.72}
                filter="url(#redLedGlow)"
              />
            </g>

            {/* Small sleek forehead sensor fin */}
            <rect x="155" y="28" width="10" height="14" rx="5" fill="#18181B" />
            <circle cx="160" cy="31" r="3" fill="#EF3340" filter="url(#redLedGlow)" />

            {/* MAIN WHITE HELMET SHELL */}
            <rect
              x="64"
              y="38"
              width="192"
              height="142"
              rx="66"
              fill="url(#robotShellTop)"
              stroke="#E2E2E8"
              strokeWidth="1.5"
            />
            {/* Top specular rim */}
            <path
              d="M 102 47 Q 160 39 218 47"
              fill="none"
              stroke="rgba(255,255,255,0.9)"
              strokeWidth="3"
              strokeLinecap="round"
            />

            {/* GLOSSY BLACK DIGITAL FACE VISOR */}
            <rect
              x="82"
              y="58"
              width="156"
              height="104"
              rx="46"
              fill="url(#visorBlack)"
              stroke={isProtecting ? '#EF3340' : '#27272D'}
              strokeWidth={isProtecting ? '2.2' : '1.8'}
            />
            {/* Visor angled glass reflection */}
            <path
              d="M 98 76 C 120 62, 198 62, 222 76 L 204 114 C 170 96, 125 98, 92 110 Z"
              fill="url(#visorGloss)"
            />

            {/* EXPRESSIVE ILLUMINATED RED EYES */}
            <g filter="url(#redLedGlow)">
              {state === 'SUCCESS' ? (
                <>
                  <path
                    d="M 114 106 Q 127 91 140 106"
                    fill="none"
                    stroke="#EF3340"
                    strokeWidth="6.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 180 106 Q 193 91 206 106"
                    fill="none"
                    stroke="#EF3340"
                    strokeWidth="6.5"
                    strokeLinecap="round"
                  />
                </>
              ) : isProtecting ? (
                <>
                  {/* Firm protective angled eyes */}
                  <polygon points="112,92 142,101 140,113 114,109" fill="#EF3340" />
                  <polygon points="208,92 178,101 180,113 206,109" fill="#EF3340" />
                </>
              ) : isBlinking ? (
                <>
                  <rect x="113" y="102" width="28" height="4" rx="2" fill="#EF3340" />
                  <rect x="179" y="102" width="28" height="4" rx="2" fill="#EF3340" />
                </>
              ) : (
                <>
                  {/* Friendly expressive pill eyes */}
                  <rect
                    x="114"
                    y={state === 'LISTENING' ? '89' : state === 'WORKING' ? '95' : '91'}
                    width="26"
                    height={state === 'LISTENING' ? '26' : state === 'WORKING' ? '16' : '22'}
                    rx="11"
                    fill="#EF3340"
                  />
                  <rect
                    x="180"
                    y={state === 'LISTENING' ? '89' : state === 'WORKING' ? '95' : '91'}
                    width="26"
                    height={state === 'LISTENING' ? '26' : state === 'WORKING' ? '16' : '22'}
                    rx="11"
                    fill="#EF3340"
                  />
                  {/* Subtle bright catchlight inside red LED eyes */}
                  <circle cx="122" cy="98" r="3" fill="#FFA4AC" opacity="0.85" />
                  <circle cx="188" cy="98" r="3" fill="#FFA4AC" opacity="0.85" />
                </>
              )}
            </g>

            {/* DIGITAL MOUTH / STATE INDICATOR */}
            <g>
              {state === 'SPEAKING' ? (
                <g filter="url(#redLedGlow)">
                  {[0, 1, 2, 3, 4].map((idx) => (
                    <rect
                      key={idx}
                      x={137 + idx * 10}
                      y="129"
                      width="5"
                      height="16"
                      rx="2.5"
                      fill="#EF3340"
                      className="robot-speak-bar"
                      style={{
                        animationDelay: `${idx * 0.09}s`,
                      }}
                    />
                  ))}
                </g>
              ) : isBusy ? (
                <g filter="url(#redLedGlow)">
                  {[0, 1, 2].map((idx) => (
                    <circle
                      key={idx}
                      cx={146 + idx * 14}
                      cy="137"
                      r={thinkDot === idx ? 4.2 : 2.8}
                      fill="#EF3340"
                      opacity={thinkDot === idx ? 1 : 0.35}
                    />
                  ))}
                </g>
              ) : state === 'LISTENING' ? (
                <g filter="url(#redLedGlow)">
                  {[0, 1, 2, 3, 4].map((idx) => (
                    <rect
                      key={idx}
                      x={140 + idx * 9}
                      y={133 - (idx === 2 ? 3 : idx === 1 || idx === 3 ? 1 : 0)}
                      width="4"
                      height={idx === 2 ? 12 : idx === 1 || idx === 3 ? 8 : 5}
                      rx="2"
                      fill="#EF3340"
                      opacity="0.85"
                    />
                  ))}
                </g>
              ) : isProtecting ? (
                <path
                  d="M 144 139 Q 160 133 176 139"
                  fill="none"
                  stroke="#EF3340"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d="M 145 134 Q 160 144 175 134"
                  fill="none"
                  stroke="#EF3340"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  opacity="0.85"
                />
              )}
            </g>
          </g>
        </svg>
      </div>

      {/* Quiet State Label & Minimal Voice Status Controls */}
      {!compact && (
        <div className="relative z-10 mt-3 flex flex-col items-center text-center space-y-2 max-w-xs">
          {isProtecting && (
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#EF3340]/15 border border-[#EF3340]/50 text-[#EF3340] text-xs font-medium shadow-red-subtle">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>{blockedSummary || 'Action Blocked'}</span>
            </div>
          )}

          <div className="flex items-center space-x-2">
            <span
              className={`w-2 h-2 rounded-full ${
                isProtecting
                  ? 'bg-[#EF3340] animate-ping'
                  : isListening || isSpeaking || isBusy
                    ? 'bg-[#EF3340]'
                    : 'bg-[#F5F5F5]/70'
              }`}
            />
            <span className="text-sm font-medium tracking-wide text-[#F5F5F5]">{meta.title}</span>
          </div>

          <p className="text-xs text-[#A1A1AA] leading-relaxed">
            {statusDetail || meta.subtitle}
          </p>

          {/* Restrained Voice Playback Bar */}
          <div className="pt-2 flex items-center space-x-2">
            {isListening && (
              <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-[#EF3340]/15 border border-[#EF3340]/40 text-[11px] text-[#EF3340]">
                <Mic className="w-3 h-3" />
                <span>Mic Active</span>
              </span>
            )}

            {isSpeaking && onStopSpeaking && (
              <button
                type="button"
                onClick={onStopSpeaking}
                className="px-2.5 py-1 rounded-full bg-[#EF3340]/15 border border-[#EF3340]/45 text-[11px] text-[#F5F5F5] hover:bg-[#EF3340]/25 transition"
              >
                Stop Speaking
              </button>
            )}

            {onToggleAutoSpeak && (
              <button
                type="button"
                onClick={onToggleAutoSpeak}
                className={`px-2.5 py-1 rounded-full text-[11px] border transition ${
                  autoSpeak
                    ? 'bg-[#EF3340]/15 border-[#EF3340]/45 text-[#F5F5F5]'
                    : 'bg-[#101010] border-[#26262B] text-[#A1A1AA] hover:text-[#F5F5F5]'
                }`}
                title="Automatically read new AI replies aloud"
              >
                {autoSpeak ? 'Voice Reply: On' : 'Voice Reply: Off'}
              </button>
            )}

            {onToggleMute && (
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Unmute robot voice' : 'Mute robot voice'}
                title={muted ? 'Unmute voice output' : 'Mute voice output'}
                className="p-1.5 rounded-full bg-[#101010] border border-[#26262B] text-[#A1A1AA] hover:text-[#F5F5F5] hover:border-[#EF3340]/40 transition"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5 text-[#EF3340]" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
