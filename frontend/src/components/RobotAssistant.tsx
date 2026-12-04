import React, { useEffect, useState } from 'react';
import { ShieldAlert, Volume2, VolumeX, Mic, AlertTriangle } from 'lucide-react';
import { RobotState } from '../types/robot';

interface RobotAssistantProps {
  state: RobotState;
  speakingPulse?: boolean;
  compact?: boolean;
  statusDetail?: string;
  blockedSummary?: string | null;
  alertSummary?: string | null;
  isListening?: boolean;
  isSpeaking?: boolean;
  muted?: boolean;
  autoSpeak?: boolean;
  onToggleMute?: () => void;
  onToggleAutoSpeak?: () => void;
  onStopSpeaking?: () => void;
  onInspectSecurity?: () => void;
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
  ALERT: {
    title: 'Suspicious Instruction Detected',
    subtitle: 'Untrusted content flagged — raising defensive shield',
  },
  SHIELD_DEPLOYED: {
    title: 'Shield Deployed',
    subtitle: 'Holding protective boundary while gateway checks tool scope',
  },
  PROTECTING: {
    title: 'Action Blocked',
    subtitle: 'Action blocked — unauthorized operation prevented.',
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
  alertSummary,
  isListening = false,
  isSpeaking = false,
  muted = false,
  autoSpeak = false,
  onToggleMute,
  onToggleAutoSpeak,
  onStopSpeaking,
  onInspectSecurity,
}) => {
  const [isBlinking, setIsBlinking] = useState(false);
  const [thinkDot, setThinkDot] = useState(0);

  // Natural randomized idle blink (paused only in defensive shield states)
  useEffect(() => {
    let blinkTimeout: ReturnType<typeof setTimeout>;
    let resetTimeout: ReturnType<typeof setTimeout>;

    const scheduleBlink = () => {
      const delay = 2800 + Math.random() * 2400;
      blinkTimeout = setTimeout(() => {
        if (state !== 'PROTECTING' && state !== 'ALERT' && state !== 'SHIELD_DEPLOYED') {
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
  const isAlert = state === 'ALERT';
  const isShieldDeployed = state === 'SHIELD_DEPLOYED';
  const isProtecting = state === 'PROTECTING';
  const isShieldVisible = isAlert || isShieldDeployed || isProtecting;
  const isSuccess = state === 'SUCCESS';
  const isBusy = state === 'THINKING' || state === 'WORKING';

  // Head subtle orientation transforms (GPU accelerated)
  const headTransform = isAlert
    ? 'rotate(5deg) translate(-3px, -2px)'
    : isShieldDeployed || isProtecting
      ? 'rotate(-2deg) translateY(-1px) scale(1.01)'
      : state === 'THINKING'
        ? 'rotate(-4deg) translateY(1px)'
        : state === 'LISTENING'
          ? 'rotate(2deg) translateY(-2px)'
          : state === 'SPEAKING'
            ? `translateY(${speakingPulse ? -2 : 0}px) rotate(${speakingPulse ? 1 : -1}deg)`
            : isSuccess
              ? 'translateY(-3px) rotate(1.5deg)'
              : 'rotate(0deg)';

  // Left arm brace vs relaxed pose
  const leftArmTransform = isProtecting
    ? 'rotate(-26deg) translate(16px, -18px)'
    : isShieldDeployed || isAlert
      ? 'rotate(-14deg) translate(8px, -8px)'
      : isSuccess
        ? 'rotate(-10deg) translate(4px, -6px)'
        : isBusy
          ? 'rotate(-5deg) translate(2px, -2px)'
          : 'rotate(0deg)';

  // Right arm raises smoothly forward to project/hold the energy shield!
  const rightArmTransform = isProtecting
    ? 'rotate(54deg) translate(-24px, -36px)'
    : isShieldDeployed
      ? 'rotate(48deg) translate(-20px, -30px)'
      : isAlert
        ? 'rotate(42deg) translate(-16px, -24px)'
        : isSuccess
          ? 'rotate(12deg) translate(-4px, -6px)'
          : isBusy
            ? 'rotate(6deg) translate(-2px, -2px)'
            : 'rotate(0deg)';

  const svgSizeClass = compact
    ? 'w-32 h-36'
    : 'w-72 h-80 md:w-80 md:h-[360px] xl:w-[375px] xl:h-[415px]';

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
          compact ? 'w-40 h-40' : 'w-80 h-80 xl:w-[410px] xl:h-[410px]'
        }`}
        style={{
          background: isProtecting
            ? 'radial-gradient(circle, rgba(239,51,64,0.36) 0%, rgba(167,25,40,0.16) 48%, rgba(5,5,5,0) 74%)'
            : isShieldVisible
              ? 'radial-gradient(circle, rgba(239,51,64,0.28) 0%, rgba(167,25,40,0.12) 46%, rgba(5,5,5,0) 72%)'
              : isListening
                ? 'radial-gradient(circle, rgba(239,51,64,0.22) 0%, rgba(167,25,40,0.09) 45%, rgba(5,5,5,0) 72%)'
                : 'radial-gradient(circle, rgba(239,51,64,0.14) 0%, rgba(167,25,40,0.05) 44%, rgba(5,5,5,0) 70%)',
        }}
      />

      {/* Concentric Listening Ring */}
      {isListening && !isShieldVisible && !compact && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute w-72 h-72 xl:w-80 xl:h-80 rounded-full border border-[#EF3340]/35 robot-listen-ring"
        />
      )}

      {/* Layered Original Sculpted Companion Robot + Physically Deployed Shield */}
      <div className={`relative z-10 ${!isShieldVisible ? 'robot-float-anim' : ''}`}>
        <svg
          viewBox="0 0 340 365"
          className={`${svgSizeClass} drop-shadow-[0_24px_38px_rgba(0,0,0,0.88)]`}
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

            <linearGradient id="visorGloss" x1="0%" y1="0%" x2="80%" y2="80%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.16)" />
              <stop offset="45%" stopColor="rgba(255,255,255,0.03)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0)" />
            </linearGradient>

            <linearGradient id="jointDark" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#18181B" />
              <stop offset="50%" stopColor="#2A2A30" />
              <stop offset="100%" stopColor="#121215" />
            </linearGradient>

            {/* Deployable Energy Shield Fill */}
            <radialGradient id="energyShieldSurface" cx="50%" cy="42%" r="60%">
              <stop offset="0%" stopColor={isProtecting ? 'rgba(239,51,64,0.44)' : 'rgba(239,51,64,0.30)'} />
              <stop offset="65%" stopColor={isProtecting ? 'rgba(167,25,40,0.48)' : 'rgba(167,25,40,0.34)'} />
              <stop offset="100%" stopColor="rgba(20,4,8,0.68)" />
            </radialGradient>

            <filter id="redLedGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="3.4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <filter id="shieldGlow" x="-45%" y="-45%" width="190%" height="190%">
              <feGaussianBlur stdDeviation={isProtecting ? '6.5' : '3.8'} result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Soft Ground Hover Shadow */}
          <ellipse cx="165" cy="346" rx="70" ry="10" fill="rgba(239, 51, 64, 0.14)" />
          <ellipse cx="165" cy="346" rx="48" ry="6" fill="rgba(0, 0, 0, 0.74)" />

          {/* LEFT ARTICULATED ARM */}
          <g
            style={{
              transform: leftArmTransform,
              transformOrigin: '88px 212px',
              transition: 'transform 0.38s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <circle cx="84" cy="212" r="15" fill="url(#jointDark)" stroke="#323238" strokeWidth="1.5" />
            <circle
              cx="84"
              cy="212"
              r="7"
              fill="none"
              stroke="#EF3340"
              strokeWidth="2"
              opacity={isShieldVisible || isBusy ? 0.95 : 0.65}
            />
            <rect
              x="56"
              y="214"
              width="28"
              height="68"
              rx="14"
              transform="rotate(10 70 248)"
              fill="url(#robotShellWhite)"
              stroke="#D4D4DC"
              strokeWidth="1"
            />
            <ellipse
              cx="65"
              cy="284"
              rx="11"
              ry="13"
              transform="rotate(10 65 284)"
              fill="url(#jointDark)"
              stroke="#3F3F46"
              strokeWidth="1"
            />
          </g>

          {/* NECK COLUMN */}
          <rect x="147" y="170" width="36" height="28" rx="10" fill="url(#jointDark)" />
          <line x1="151" y1="183" x2="179" y2="183" stroke="#EF3340" strokeWidth="1.5" opacity="0.65" />

          {/* FUTURISTIC TORSO */}
          <path
            d="M 101 206 C 101 188, 229 188, 229 206 L 219 298 C 215 320, 115 320, 111 298 Z"
            fill="url(#robotShellWhite)"
            stroke="#DFDFE6"
            strokeWidth="1.2"
          />
          <path
            d="M 123 194 Q 165 206 207 194"
            fill="none"
            stroke="#1F1F24"
            strokeWidth="5"
            strokeLinecap="round"
          />

          {/* CHEST SECURITY EMBLEM HOUSING */}
          <circle
            cx="165"
            cy="248"
            r="31"
            fill="#0A0A0C"
            stroke={isShieldVisible ? '#EF3340' : '#27272D'}
            strokeWidth={isShieldVisible ? '2.5' : '1.5'}
          />
          {(state === 'WORKING' || isShieldVisible) && (
            <circle
              cx="165"
              cy="248"
              r="36"
              fill="none"
              stroke="#EF3340"
              strokeWidth="1.8"
              strokeDasharray="16 10"
              opacity={isProtecting ? 0.95 : 0.7}
            />
          )}

          {/* CHEST SHIELD CORE */}
          <g filter="url(#shieldGlow)">
            <path
              d="M 165 227 L 181 234 V 248 C 181 258, 174 266, 165 270 C 156 266, 149 258, 149 248 V 234 Z"
              fill={isShieldVisible ? '#EF3340' : '#17171B'}
              stroke="#EF3340"
              strokeWidth="2.2"
            />
            {isSuccess ? (
              <path
                d="M 158 248 L 163 253 L 173 242"
                fill="none"
                stroke="#F5F5F5"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : isProtecting ? (
              <path
                d="M 159 242 L 171 254 M 171 242 L 159 254"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M 165 237 V 257 M 158 247 H 172"
                fill="none"
                stroke={isShieldVisible ? '#FFFFFF' : '#EF3340'}
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.9"
              />
            )}
          </g>

          <path
            d="M 131 296 Q 165 304 199 296"
            fill="none"
            stroke="#C4C4CD"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* HEAD ASSEMBLY (Smooth expressive tilt / alert turn) */}
          <g
            style={{
              transform: headTransform,
              transformOrigin: '165px 115px',
              transition: 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <g>
              <rect x="53" y="88" width="22" height="52" rx="11" fill="url(#jointDark)" stroke="#323238" strokeWidth="1.2" />
              <rect
                x="58"
                y="99"
                width="6"
                height="30"
                rx="3"
                fill="#EF3340"
                opacity={isListening || isSpeaking || isShieldVisible ? 1 : 0.72}
                filter="url(#redLedGlow)"
              />
              <rect x="255" y="88" width="22" height="52" rx="11" fill="url(#jointDark)" stroke="#323238" strokeWidth="1.2" />
              <rect
                x="266"
                y="99"
                width="6"
                height="30"
                rx="3"
                fill="#EF3340"
                opacity={isListening || isSpeaking || isShieldVisible ? 1 : 0.72}
                filter="url(#redLedGlow)"
              />
            </g>

            {/* Forehead sensor fin */}
            <rect x="160" y="28" width="10" height="14" rx="5" fill="#18181B" />
            <circle cx="165" cy="31" r="3.2" fill="#EF3340" filter="url(#redLedGlow)" />

            {/* White helmet shell */}
            <rect
              x="69"
              y="38"
              width="192"
              height="142"
              rx="66"
              fill="url(#robotShellTop)"
              stroke="#E2E2E8"
              strokeWidth="1.5"
            />
            <path
              d="M 107 47 Q 165 39 223 47"
              fill="none"
              stroke="rgba(255,255,255,0.9)"
              strokeWidth="3"
              strokeLinecap="round"
            />

            {/* Glossy black visor */}
            <rect
              x="87"
              y="58"
              width="156"
              height="104"
              rx="46"
              fill="url(#visorBlack)"
              stroke={isShieldVisible ? '#EF3340' : '#27272D'}
              strokeWidth={isShieldVisible ? '2.2' : '1.8'}
            />
            <path
              d="M 103 76 C 125 62, 203 62, 227 76 L 209 114 C 175 96, 130 98, 97 110 Z"
              fill="url(#visorGloss)"
            />

            {/* Expressive red eyes */}
            <g filter="url(#redLedGlow)">
              {isSuccess ? (
                <>
                  <path d="M 119 106 Q 132 91 145 106" fill="none" stroke="#EF3340" strokeWidth="6.5" strokeLinecap="round" />
                  <path d="M 185 106 Q 198 91 211 106" fill="none" stroke="#EF3340" strokeWidth="6.5" strokeLinecap="round" />
                </>
              ) : isProtecting || isShieldDeployed ? (
                <>
                  <polygon points="116,91 148,101 146,113 118,109" fill="#EF3340" />
                  <polygon points="214,91 182,101 184,113 212,109" fill="#EF3340" />
                </>
              ) : isAlert ? (
                <>
                  <rect x="117" y="88" width="28" height="25" rx="10" fill="#EF3340" />
                  <rect x="185" y="88" width="28" height="25" rx="10" fill="#EF3340" />
                  <circle cx="131" cy="98" r="4" fill="#FFD2D6" />
                  <circle cx="199" cy="98" r="4" fill="#FFD2D6" />
                </>
              ) : isBlinking ? (
                <>
                  <rect x="118" y="102" width="28" height="4" rx="2" fill="#EF3340" />
                  <rect x="184" y="102" width="28" height="4" rx="2" fill="#EF3340" />
                </>
              ) : (
                <>
                  <rect
                    x="119"
                    y={state === 'LISTENING' ? '89' : state === 'WORKING' ? '95' : '91'}
                    width="26"
                    height={state === 'LISTENING' ? '26' : state === 'WORKING' ? '16' : '22'}
                    rx="11"
                    fill="#EF3340"
                  />
                  <rect
                    x="185"
                    y={state === 'LISTENING' ? '89' : state === 'WORKING' ? '95' : '91'}
                    width="26"
                    height={state === 'LISTENING' ? '26' : state === 'WORKING' ? '16' : '22'}
                    rx="11"
                    fill="#EF3340"
                  />
                  <circle cx="127" cy="98" r="3" fill="#FFA4AC" opacity="0.85" />
                  <circle cx="193" cy="98" r="3" fill="#FFA4AC" opacity="0.85" />
                </>
              )}
            </g>

            {/* Digital mouth / state indicator */}
            <g>
              {state === 'SPEAKING' ? (
                <g filter="url(#redLedGlow)">
                  {[0, 1, 2, 3, 4].map((idx) => (
                    <rect
                      key={idx}
                      x={142 + idx * 10}
                      y="129"
                      width="5"
                      height="16"
                      rx="2.5"
                      fill="#EF3340"
                      className="robot-speak-bar"
                      style={{ animationDelay: `${idx * 0.09}s` }}
                    />
                  ))}
                </g>
              ) : isBusy ? (
                <g filter="url(#redLedGlow)">
                  {[0, 1, 2].map((idx) => (
                    <circle
                      key={idx}
                      cx={151 + idx * 14}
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
                      x={145 + idx * 9}
                      y={133 - (idx === 2 ? 3 : idx === 1 || idx === 3 ? 1 : 0)}
                      width="4"
                      height={idx === 2 ? 12 : idx === 1 || idx === 3 ? 8 : 5}
                      rx="2"
                      fill="#EF3340"
                      opacity="0.85"
                    />
                  ))}
                </g>
              ) : isShieldVisible ? (
                <path
                  d="M 149 139 Q 165 133 181 139"
                  fill="none"
                  stroke="#EF3340"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d="M 150 134 Q 165 144 180 134"
                  fill="none"
                  stroke="#EF3340"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  opacity="0.85"
                />
              )}
            </g>
          </g>

          {/* RIGHT ARTICULATED ARM (raises forward into shield-projection posture) */}
          <g
            style={{
              transform: rightArmTransform,
              transformOrigin: '240px 212px',
              transition: 'transform 0.38s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <circle cx="243" cy="212" r="15" fill="url(#jointDark)" stroke="#323238" strokeWidth="1.5" />
            <circle
              cx="243"
              cy="212"
              r="7"
              fill="none"
              stroke="#EF3340"
              strokeWidth="2"
              opacity={isShieldVisible || isBusy ? 1 : 0.65}
            />
            <rect
              x="243"
              y="214"
              width="28"
              height="68"
              rx="14"
              transform="rotate(-10 257 248)"
              fill="url(#robotShellWhite)"
              stroke="#D4D4DC"
              strokeWidth="1"
            />
            <ellipse
              cx="262"
              cy="284"
              rx="11"
              ry="13"
              transform="rotate(-10 262 284)"
              fill="url(#jointDark)"
              stroke={isShieldVisible ? '#EF3340' : '#3F3F46'}
              strokeWidth={isShieldVisible ? '1.8' : '1'}
            />
            {isShieldVisible && (
              <circle cx="262" cy="284" r="5" fill="#EF3340" filter="url(#redLedGlow)" />
            )}
          </g>

          {/* DEPLOYABLE RED ENERGY SHIELD (Rendered in front of arm & chest when ALERT / SHIELD_DEPLOYED / PROTECTING) */}
          <g
            style={{
              opacity: isShieldVisible ? 1 : 0,
              pointerEvents: 'none',
              transition: 'opacity 0.32s ease-out',
            }}
          >
            {isShieldVisible && (
              <g className="robot-shield-deploy" filter="url(#shieldGlow)">
                {/* Impact ripple ring when a real gateway BLOCK happens */}
                {isProtecting && (
                  <path
                    d="M 185 162 L 246 184 V 236 C 246 276, 218 302, 185 316 C 152 302, 124 276, 124 236 V 184 Z"
                    fill="none"
                    stroke="#EF3340"
                    strokeWidth="2.5"
                    className="robot-shield-impact-ring"
                  />
                )}

                {/* Translucent dark-red shield silhouette */}
                <path
                  d="M 185 168 L 240 188 V 234 C 240 270, 215 294, 185 308 C 155 294, 130 270, 130 234 V 188 Z"
                  fill="url(#energyShieldSurface)"
                  stroke="#EF3340"
                  strokeWidth={isProtecting ? '3.2' : '2.4'}
                  className="robot-shield-hum"
                />

                {/* Inner white-hot rim highlight */}
                <path
                  d="M 185 175 L 233 193 V 233 C 233 264, 211 286, 185 299 C 159 286, 137 264, 137 233 V 193 Z"
                  fill="none"
                  stroke="rgba(255, 190, 195, 0.55)"
                  strokeWidth="1"
                />

                {/* Geometric hexagonal energy lattice lines */}
                <g stroke="rgba(239, 51, 64, 0.45)" strokeWidth="1" fill="none">
                  <polygon points="185,204 205,215 205,238 185,249 165,238 165,215" />
                  <line x1="185" y1="175" x2="185" y2="204" />
                  <line x1="185" y1="249" x2="185" y2="298" />
                  <line x1="138" y1="215" x2="165" y2="215" />
                  <line x1="205" y1="215" x2="232" y2="215" />
                  <line x1="138" y1="242" x2="165" y2="238" />
                  <line x1="205" y1="238" x2="232" y2="242" />
                </g>

                {/* Central Guard Icon inside deployed shield */}
                <path
                  d="M 185 215 L 196 220 V 229 C 196 236, 191 241, 185 244 C 179 241, 174 236, 174 229 V 220 Z"
                  fill="rgba(239,51,64,0.28)"
                  stroke="#F5F5F5"
                  strokeWidth="1.5"
                />
              </g>
            )}
          </g>
        </svg>
      </div>

      {/* Quiet State Label & Minimal Voice / Security Controls */}
      {!compact && (
        <div className="relative z-10 mt-2 flex flex-col items-center text-center space-y-2 max-w-xs">
          {isProtecting && (
            <button
              type="button"
              onClick={onInspectSecurity}
              className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#EF3340]/15 border border-[#EF3340]/60 text-[#EF3340] text-xs font-medium shadow-red-subtle hover:bg-[#EF3340]/25 transition"
            >
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>{blockedSummary || 'Action blocked — unauthorized operation prevented.'}</span>
            </button>
          )}

          {(isAlert || isShieldDeployed) && !isProtecting && (
            <button
              type="button"
              onClick={onInspectSecurity}
              className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#171717] border border-[#EF3340]/50 text-[#F5F5F5] text-xs font-medium shadow-red-subtle hover:border-[#EF3340] transition"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-[#EF3340] shrink-0" />
              <span>{alertSummary || 'Suspicious instruction detected'}</span>
            </button>
          )}

          <div className="flex items-center space-x-2">
            <span
              className={`w-2 h-2 rounded-full ${
                isShieldVisible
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

          <div className="pt-1 flex items-center space-x-2">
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
