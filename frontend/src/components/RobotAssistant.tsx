import React, { useEffect, useState } from 'react';
import {
  Shield,
  ShieldAlert,
  AlertTriangle,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Square,
  Wrench,
  FileText,
  Layers,
} from 'lucide-react';
import { RobotState } from '../types/robot';

export interface CompactSecuritySummary {
  statusLabel: string;
  isBlocked: boolean;
  isAlert: boolean;
  toolLabel: string;
  reasonCode: string;
  resourceState: string;
}

interface RobotAssistantProps {
  state: RobotState;
  speakingPulse?: boolean;
  compact?: boolean;
  blockedSummary?: string | null;
  alertSummary?: string | null;
  securitySummary?: CompactSecuritySummary | null;
  isListening?: boolean;
  isSpeaking?: boolean;
  muted?: boolean;
  autoSpeak?: boolean;
  onMicToggle?: () => void;
  onToggleMute?: () => void;
  onToggleAutoSpeak?: () => void;
  onStopSpeaking?: () => void;
  onInspectSecurity?: () => void;
}

const WAVEFORM_BARS = [4, 8, 14, 10, 18, 22, 16, 12, 20, 11, 7];

export const RobotAssistant: React.FC<RobotAssistantProps> = ({
  state,
  speakingPulse = false,
  compact = false,
  blockedSummary,
  alertSummary,
  securitySummary,
  isListening = false,
  isSpeaking = false,
  muted = false,
  autoSpeak = false,
  onMicToggle,
  onToggleMute,
  onToggleAutoSpeak,
  onStopSpeaking,
  onInspectSecurity,
}) => {
  const [isBlinking, setIsBlinking] = useState(false);
  const [thinkDot, setThinkDot] = useState(0);

  // Natural randomized blink when calm
  useEffect(() => {
    let blinkTimeout: ReturnType<typeof setTimeout>;
    let resetTimeout: ReturnType<typeof setTimeout>;

    const scheduleBlink = () => {
      const delay = 3000 + Math.random() * 2400;
      blinkTimeout = setTimeout(() => {
        if (state === 'IDLE' || state === 'LISTENING' || state === 'SPEAKING' || state === 'SUCCESS') {
          setIsBlinking(true);
          resetTimeout = setTimeout(() => {
            setIsBlinking(false);
            scheduleBlink();
          }, 130);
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

  // Sequential neural dot cycle for THINKING / WORKING
  useEffect(() => {
    if (state !== 'THINKING' && state !== 'WORKING') return;
    const interval = setInterval(() => {
      setThinkDot((d) => (d + 1) % 3);
    }, 320);
    return () => clearInterval(interval);
  }, [state]);

  const isAlert = state === 'ALERT';
  const isShieldDeployed = state === 'SHIELD_DEPLOYED';
  const isProtecting = state === 'PROTECTING';
  const isShieldVisible = isAlert || isShieldDeployed || isProtecting;
  const isBusy = state === 'THINKING' || state === 'WORKING';
  const isAudioActive = isListening || state === 'SPEAKING' || isSpeaking;

  const shortStatusLabel =
    isProtecting
      ? 'Action Blocked'
      : isAlert || isShieldDeployed
        ? 'Suspicious Input'
        : isListening
          ? 'Listening...'
          : state === 'THINKING'
            ? 'Thinking...'
            : state === 'WORKING'
              ? 'Working...'
              : state === 'SPEAKING' || isSpeaking
                ? 'Speaking...'
                : state === 'SUCCESS'
                  ? 'Completed'
                  : 'Ready';

  // Head turn toward left threat side in ALERT, subtle conversational motion otherwise
  const headTransform = isAlert
    ? 'rotate(-6deg) translate(-4px, -2px)'
    : isShieldDeployed || isProtecting
      ? 'rotate(-3deg) translateY(-1px) scale(1.01)'
      : state === 'THINKING'
        ? 'rotate(4deg) translateY(1px)'
        : state === 'LISTENING'
          ? 'rotate(-2deg) translateY(-2px)'
          : state === 'SPEAKING'
            ? `translateY(${speakingPulse ? -2 : 0}px) rotate(${speakingPulse ? -1 : 1}deg)`
            : state === 'SUCCESS'
              ? 'translateY(-3px)'
              : 'rotate(0deg)';

  // Viewer-left arm: friendly welcoming open hand in calm states -> sweeps cleanly forward to deploy Energy Shield!
  const viewerLeftArmTransform = isShieldVisible
    ? 'rotate(16deg) translate(-12px, -12px)'
    : isBusy
      ? 'rotate(8deg) translate(-3px, 4px)'
      : 'rotate(0deg)';

  // Viewer-right arm: stays relaxed near hip, braces slightly during PROTECTING
  const viewerRightArmTransform = isProtecting
    ? 'rotate(-14deg) translate(-6px, -6px)'
    : isAlert || isShieldDeployed
      ? 'rotate(-8deg) translate(-3px, -2px)'
      : 'rotate(0deg)';

  const svgSizeClass = compact
    ? 'w-28 h-28'
    : 'w-72 h-72 sm:w-80 sm:h-80 xl:w-[340px] xl:h-[330px]';

  return (
    <div
      className={`relative flex flex-col items-center justify-center select-none ${
        compact ? 'py-1 px-2' : 'h-full w-full px-5 py-4 justify-between max-h-[680px]'
      }`}
    >
      {/* Top Status Callout Banner ONLY during real suspicious detection or gateway block */}
      {!compact && (isProtecting || isAlert || isShieldDeployed) && (
        <button
          type="button"
          onClick={onInspectSecurity}
          className={`relative z-20 mb-1 inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full text-xs font-medium border transition shadow-red-subtle ${
            isProtecting
              ? 'bg-[#26090D] border-[#EF3340] text-[#F5F5F5]'
              : 'bg-[#170D0F] border-[#EF3340]/65 text-[#F5F5F5]'
          }`}
        >
          {isProtecting ? (
            <ShieldAlert className="w-3.5 h-3.5 text-[#EF3340] shrink-0" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5 text-[#EF3340] shrink-0" />
          )}
          <span className="truncate max-w-[260px]">
            {isProtecting
              ? blockedSummary || 'Action blocked — unauthorized operation prevented.'
              : alertSummary || 'Suspicious instruction detected'}
          </span>
        </button>
      )}

      {/* Robot Centerpiece Stage */}
      <div className="relative flex items-center justify-center flex-1 w-full">
        {/* Soft crimson radial backdrop */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute rounded-full transition-all duration-500 ${
            compact ? 'w-28 h-28' : 'w-80 h-80 xl:w-96 xl:h-96'
          }`}
          style={{
            background: isProtecting
              ? 'radial-gradient(circle, rgba(239,51,64,0.34) 0%, rgba(167,25,40,0.14) 48%, rgba(5,5,5,0) 74%)'
              : isShieldVisible
                ? 'radial-gradient(circle, rgba(239,51,64,0.26) 0%, rgba(167,25,40,0.10) 48%, rgba(5,5,5,0) 74%)'
                : 'radial-gradient(circle, rgba(239,51,64,0.18) 0%, rgba(167,25,40,0.06) 46%, rgba(5,5,5,0) 72%)',
          }}
        />

        {isListening && !isShieldVisible && !compact && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute w-72 h-72 rounded-full border border-[#EF3340]/35 robot-listen-ring"
          />
        )}

        <div className={`relative z-10 ${!isShieldVisible && !compact ? 'robot-float-anim' : ''}`}>
          <svg
            viewBox="0 0 360 350"
            className={`${svgSizeClass} drop-shadow-[0_22px_36px_rgba(0,0,0,0.9)]`}
            role="img"
            aria-label={`Live Security Guard Robot — ${shortStatusLabel}`}
          >
            <defs>
              {/* Crisp 3D pearl-white metallic body */}
              <linearGradient id="refWhiteShell" x1="15%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="48%" stopColor="#EFEFF3" />
                <stop offset="85%" stopColor="#D2D2DA" />
                <stop offset="100%" stopColor="#A6A6B2" />
              </linearGradient>

              <linearGradient id="refHelmetShell" x1="25%" y1="0%" x2="75%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="55%" stopColor="#EAEAEF" />
                <stop offset="100%" stopColor="#B8B8C4" />
              </linearGradient>

              <linearGradient id="refVisorObsidian" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#16161B" />
                <stop offset="45%" stopColor="#08080A" />
                <stop offset="100%" stopColor="#020203" />
              </linearGradient>

              <linearGradient id="refVisorSheen" x1="0%" y1="0%" x2="90%" y2="90%">
                <stop offset="0%" stopColor="rgba(255,255,255,0.20)" />
                <stop offset="40%" stopColor="rgba(255,255,255,0.04)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0)" />
              </linearGradient>

              <linearGradient id="refJointDark" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#2A2A32" />
                <stop offset="100%" stopColor="#111115" />
              </linearGradient>

              <linearGradient id="haloArcStroke" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#FF4D58" stopOpacity="0.95" />
                <stop offset="62%" stopColor="#EF3340" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#EF3340" stopOpacity="0.0" />
              </linearGradient>

              {/* High-visibility glowing crimson energy shield surface */}
              <radialGradient id="deployedShieldFill" cx="48%" cy="46%" r="58%">
                <stop offset="0%" stopColor={isProtecting ? 'rgba(239,51,64,0.52)' : 'rgba(239,51,64,0.38)'} />
                <stop offset="68%" stopColor={isProtecting ? 'rgba(167,25,40,0.58)' : 'rgba(167,25,40,0.42)'} />
                <stop offset="100%" stopColor="rgba(35,6,12,0.78)" />
              </radialGradient>

              <filter id="refRedGlow" x="-45%" y="-45%" width="190%" height="190%">
                <feGaussianBlur stdDeviation="3.6" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>

              <filter id="refShieldBloom" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation={isProtecting ? '6.5' : '4.5'} result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* LUMINOUS CIRCULAR RED HALO BEHIND ROBOT (matching reference arc) */}
            <circle
              cx="198"
              cy="148"
              r="112"
              fill="none"
              stroke="url(#haloArcStroke)"
              strokeWidth="3"
              filter="url(#refRedGlow)"
            />

            {/* FLOATING NEON-RED PLATFORM RING BELOW TORSO */}
            <g filter="url(#refRedGlow)">
              <ellipse cx="198" cy="318" rx="92" ry="15" fill="rgba(239,51,64,0.12)" />
              <ellipse
                cx="198"
                cy="318"
                rx="82"
                ry="12"
                fill="rgba(10,4,6,0.75)"
                stroke="#EF3340"
                strokeWidth="3"
              />
              <ellipse cx="198" cy="318" rx="56" ry="6" fill="rgba(239,51,64,0.22)" />
            </g>

            {/* VIEWER-RIGHT ARM (resting naturally on right hip, slightly braced in defense) */}
            <g
              style={{
                transform: viewerRightArmTransform,
                transformOrigin: '246px 206px',
                transition: 'transform 0.36s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <circle cx="248" cy="206" r="11" fill="url(#refJointDark)" />
              <circle cx="248" cy="206" r="6" fill="none" stroke="#EF3340" strokeWidth="1.6" opacity="0.7" />
              <path
                d="M 248 202 C 268 206, 282 232, 272 256 C 266 266, 250 264, 246 254 C 242 242, 244 218, 248 202 Z"
                fill="url(#refWhiteShell)"
                stroke="#D4D4DC"
                strokeWidth="1"
              />
              {/* Mechanical articulated hand */}
              <circle cx="256" cy="264" r="10" fill="url(#refJointDark)" stroke="#3F3F46" strokeWidth="1.2" />
              <rect x="247" y="268" width="5" height="10" rx="2.5" fill="#D4D4DC" />
              <rect x="254" y="269" width="5" height="11" rx="2.5" fill="#D4D4DC" />
              <rect x="261" y="266" width="5" height="9" rx="2.5" fill="#D4D4DC" />
            </g>

            {/* NECK JOINT */}
            <rect x="180" y="168" width="36" height="26" rx="10" fill="url(#refJointDark)" />
            <line x1="184" y1="181" x2="212" y2="181" stroke="#EF3340" strokeWidth="1.4" opacity="0.65" />

            {/* TAPERED FLOATING TEARDROP WHITE TORSO (matching reference silhouette) */}
            <path
              d="M 142 200 C 142 184, 254 184, 254 200 C 254 242, 232 292, 198 296 C 164 292, 142 242, 142 200 Z"
              fill="url(#refWhiteShell)"
              stroke="#E2E2EA"
              strokeWidth="1.2"
            />
            {/* Collar dark seam */}
            <path
              d="M 162 192 Q 198 204 234 192"
              fill="none"
              stroke="#1E1E24"
              strokeWidth="4.5"
              strokeLinecap="round"
            />

            {/* GLOWING CHEST SECURITY SHIELD EMBLEM */}
            <g filter="url(#refRedGlow)">
              <path
                d="M 198 214 L 222 223 V 242 C 222 257, 211 268, 198 274 C 185 268, 174 257, 174 242 V 223 Z"
                fill={isProtecting ? '#EF3340' : '#DC2636'}
                stroke="#FFFFFF"
                strokeWidth="2.4"
              />
              {isProtecting ? (
                <path
                  d="M 190 235 L 206 251 M 206 235 L 190 251"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d="M 189 243 L 196 250 L 208 236"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
            </g>

            {/* VIEWER-LEFT ARM (welcoming hand gesture -> raises shield forward cleanly toward threat!) */}
            <g
              style={{
                transform: viewerLeftArmTransform,
                transformOrigin: '148px 206px',
                transition: 'transform 0.36s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <circle cx="148" cy="206" r="11" fill="url(#refJointDark)" />
              <circle cx="148" cy="206" r="6" fill="none" stroke="#EF3340" strokeWidth="1.6" opacity="0.8" />
              {/* Upper arm curving outward left & forward */}
              <path
                d="M 148 204 C 126 218, 108 214, 96 196 C 90 187, 102 175, 114 184 C 122 190, 134 192, 146 194 Z"
                fill="url(#refWhiteShell)"
                stroke="#D4D4DC"
                strokeWidth="1"
              />
              {/* Mechanical open hand / emitter */}
              <circle
                cx="94"
                cy="184"
                r="10"
                fill="url(#refJointDark)"
                stroke={isShieldVisible ? '#EF3340' : '#3F3F46'}
                strokeWidth={isShieldVisible ? '2' : '1.2'}
              />
              {isShieldVisible ? (
                <circle cx="94" cy="184" r="5" fill="#EF3340" filter="url(#refRedGlow)" />
              ) : (
                <g fill="#D4D4DC">
                  <rect x="81" y="172" width="4" height="10" rx="2" transform="rotate(-18 81 172)" />
                  <rect x="87" y="168" width="4" height="11" rx="2" transform="rotate(-8 87 168)" />
                  <rect x="94" y="168" width="4" height="11" rx="2" transform="rotate(6 94 168)" />
                </g>
              )}
            </g>

            {/* HEAD ASSEMBLY */}
            <g
              style={{
                transform: headTransform,
                transformOrigin: '198px 112px',
                transition: 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {/* Dual Concentric Glowing Red Ear Cups */}
              <g filter="url(#refRedGlow)">
                <rect x="92" y="88" width="22" height="52" rx="11" fill="url(#refJointDark)" stroke="#323238" strokeWidth="1.2" />
                <ellipse cx="101" cy="114" rx="5.5" ry="15" fill="none" stroke="#EF3340" strokeWidth="2.5" />
                <ellipse cx="101" cy="114" rx="2.5" ry="8" fill="#EF3340" />

                <rect x="282" y="88" width="22" height="52" rx="11" fill="url(#refJointDark)" stroke="#323238" strokeWidth="1.2" />
                <ellipse cx="295" cy="114" rx="5.5" ry="15" fill="none" stroke="#EF3340" strokeWidth="2.5" />
                <ellipse cx="295" cy="114" rx="2.5" ry="8" fill="#EF3340" />
              </g>

              {/* Sculpted White Pill Helmet */}
              <rect
                x="108"
                y="46"
                width="180"
                height="130"
                rx="60"
                fill="url(#refHelmetShell)"
                stroke="#E4E4EC"
                strokeWidth="1.5"
              />
              {/* Soft specular top curve */}
              <path
                d="M 144 55 Q 198 47 252 55"
                fill="none"
                stroke="rgba(255,255,255,0.92)"
                strokeWidth="3.2"
                strokeLinecap="round"
              />

              {/* Glossy Obsidian Face Visor */}
              <rect
                x="124"
                y="62"
                width="148"
                height="98"
                rx="44"
                fill="url(#refVisorObsidian)"
                stroke={isShieldVisible ? '#EF3340' : '#27272E'}
                strokeWidth={isShieldVisible ? '2.2' : '1.8'}
              />
              <path
                d="M 138 78 C 162 64, 234 64, 258 78 L 242 114 C 210 98, 166 98, 134 110 Z"
                fill="url(#refVisorSheen)"
              />

              {/* Expressive Glowing Red Eyes matching Reference */}
              <g filter="url(#refRedGlow)">
                {isProtecting || isShieldDeployed ? (
                  <>
                    {/* Determined protective eyes */}
                    <polygon points="150,94 180,104 178,115 152,111" fill="#EF3340" />
                    <polygon points="246,94 216,104 218,115 244,111" fill="#EF3340" />
                  </>
                ) : isAlert ? (
                  <>
                    {/* Intensified alert eyes */}
                    <rect x="150" y="92" width="28" height="24" rx="10" fill="#EF3340" />
                    <rect x="218" y="92" width="28" height="24" rx="10" fill="#EF3340" />
                    <circle cx="164" cy="101" r="4" fill="#FFD6DA" />
                    <circle cx="232" cy="101" r="4" fill="#FFD6DA" />
                  </>
                ) : isBlinking ? (
                  <>
                    <rect x="150" y="106" width="28" height="4" rx="2" fill="#EF3340" />
                    <rect x="218" y="106" width="28" height="4" rx="2" fill="#EF3340" />
                  </>
                ) : state === 'LISTENING' || isBusy ? (
                  <>
                    <rect
                      x="152"
                      y={state === 'LISTENING' ? '92' : '97'}
                      width="24"
                      height={state === 'LISTENING' ? '24' : '16'}
                      rx="10"
                      fill="#EF3340"
                    />
                    <rect
                      x="220"
                      y={state === 'LISTENING' ? '92' : '97'}
                      width="24"
                      height={state === 'LISTENING' ? '24' : '16'}
                      rx="10"
                      fill="#EF3340"
                    />
                    <circle cx="160" cy="100" r="3" fill="#FFB3BA" opacity="0.85" />
                    <circle cx="228" cy="100" r="3" fill="#FFB3BA" opacity="0.85" />
                  </>
                ) : (
                  /* Reference Friendly Smiling Crescent Eyes (^ ^) for IDLE / SPEAKING / SUCCESS */
                  <>
                    <path
                      d="M 149 110 Q 164 93 179 110"
                      fill="none"
                      stroke="#EF3340"
                      strokeWidth="6.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 217 110 Q 232 93 247 110"
                      fill="none"
                      stroke="#EF3340"
                      strokeWidth="6.5"
                      strokeLinecap="round"
                    />
                  </>
                )}
              </g>

              {/* Digital Mouth */}
              <g>
                {state === 'SPEAKING' || isSpeaking ? (
                  <g filter="url(#refRedGlow)">
                    {[0, 1, 2, 3, 4].map((idx) => (
                      <rect
                        key={idx}
                        x={175 + idx * 10}
                        y="126"
                        width="5"
                        height="15"
                        rx="2.5"
                        fill="#EF3340"
                        className="robot-speak-bar"
                        style={{ animationDelay: `${idx * 0.09}s` }}
                      />
                    ))}
                  </g>
                ) : isBusy ? (
                  <g filter="url(#refRedGlow)">
                    {[0, 1, 2].map((idx) => (
                      <circle
                        key={idx}
                        cx={184 + idx * 14}
                        cy="133"
                        r={thinkDot === idx ? 4 : 2.6}
                        fill="#EF3340"
                        opacity={thinkDot === idx ? 1 : 0.35}
                      />
                    ))}
                  </g>
                ) : isShieldVisible ? (
                  <path
                    d="M 184 134 Q 198 129 212 134"
                    fill="none"
                    stroke="#EF3340"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                ) : (
                  <path
                    d="M 186 128 Q 198 139 210 128"
                    fill="none"
                    stroke="#EF3340"
                    strokeWidth="4"
                    strokeLinecap="round"
                    filter="url(#refRedGlow)"
                  />
                )}
              </g>
            </g>

            {/* UNMISTAKABLE PHYSICAL DEPLOYABLE RED ENERGY SHIELD (foreground viewer-left facing threat!) */}
            {isShieldVisible && (
              <g className="robot-shield-deploy" filter="url(#refShieldBloom)">
                {/* Expanding impact shockwave when gateway returns TOOL_ACTION_BLOCKED */}
                {isProtecting && (
                  <path
                    d="M 96 126 L 166 152 V 214 C 166 258, 134 288, 96 304 C 58 288, 26 258, 26 214 V 152 Z"
                    fill="none"
                    stroke="#EF3340"
                    strokeWidth="3.2"
                    className="robot-shield-impact-ring"
                  />
                )}

                {/* Translucent glowing crimson energy shield */}
                <path
                  d="M 96 134 L 158 158 V 212 C 158 252, 130 278, 96 294 C 62 278, 34 252, 34 212 V 158 Z"
                  fill="url(#deployedShieldFill)"
                  stroke="#EF3340"
                  strokeWidth={isProtecting ? '3.8' : '2.8'}
                  className="robot-shield-pulse"
                />

                {/* Bright inner white-crimson edge */}
                <path
                  d="M 96 142 L 150 163 V 211 C 150 245, 125 269, 96 283 C 67 269, 42 245, 42 211 V 163 Z"
                  fill="none"
                  stroke="rgba(255, 200, 204, 0.72)"
                  strokeWidth="1.2"
                />

                {/* Geometric Hexagonal Lattice */}
                <g stroke="rgba(239, 51, 64, 0.58)" strokeWidth="1.2" fill="none">
                  <polygon points="96,174 120,187 120,214 96,227 72,214 72,187" />
                  <line x1="96" y1="142" x2="96" y2="174" />
                  <line x1="96" y1="227" x2="96" y2="282" />
                  <line x1="42" y1="187" x2="72" y2="187" />
                  <line x1="120" y1="187" x2="150" y2="187" />
                  <line x1="42" y1="222" x2="72" y2="214" />
                  <line x1="120" y1="214" x2="150" y2="222" />
                </g>

                {/* Central Shield Emblem */}
                <path
                  d="M 96 188 L 109 194 V 205 C 109 213, 103 219, 96 222 C 89 219, 83 213, 83 205 V 194 Z"
                  fill="rgba(239,51,64,0.38)"
                  stroke="#F5F5F5"
                  strokeWidth="1.8"
                />
              </g>
            )}
          </svg>
        </div>
      </div>

      {/* BOTTOM CONTROLS BELOW ROBOT (Matches reference Voice Waveform Pill + Minimal Security Status Card) */}
      {!compact && (
        <div className="relative z-20 w-full max-w-[320px] flex flex-col items-center space-y-2.5 shrink-0">
          {/* Voice Waveform Pill */}
          <div className="w-full px-3 py-2 rounded-full bg-[#0C0C0F] border border-[#EF3340]/45 shadow-[0_0_24px_-8px_rgba(239,51,64,0.35)] flex items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={onMicToggle}
              aria-label={isListening ? 'Stop microphone' : 'Start microphone'}
              title={isListening ? 'Stop microphone' : 'Talk to robot'}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition shrink-0 ${
                isListening
                  ? 'bg-[#EF3340] text-white shadow-[0_0_16px_rgba(239,51,64,0.7)]'
                  : 'bg-[#A71928] text-white hover:bg-[#EF3340]'
              }`}
            >
              {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            </button>

            {/* Red Audio Waveform Equalizer */}
            <div className="flex items-center space-x-1 h-6 flex-1 justify-center">
              {WAVEFORM_BARS.map((heightPx, idx) => (
                <span
                  key={idx}
                  className={`w-[3px] rounded-full transition-all ${
                    isAudioActive ? 'bg-[#EF3340] robot-speak-bar' : 'bg-[#EF3340]/55'
                  }`}
                  style={{
                    height: isAudioActive ? `${heightPx}px` : `${Math.max(4, Math.round(heightPx * 0.45))}px`,
                    animationDelay: `${idx * 0.07}s`,
                  }}
                />
              ))}
            </div>

            <span className="text-[11px] font-medium text-[#E4E4E7] whitespace-nowrap pr-1">
              {shortStatusLabel}
            </span>
          </div>

          {/* Quiet Voice Output Toggle Row */}
          <div className="flex items-center justify-center space-x-2">
            {isSpeaking && onStopSpeaking && (
              <button
                type="button"
                onClick={onStopSpeaking}
                className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-[#240B0E] border border-[#EF3340]/60 text-[11px] text-[#F5F5F5] hover:bg-[#EF3340]/25 transition"
              >
                <Square className="w-2.5 h-2.5 fill-current text-[#EF3340]" />
                <span>Stop</span>
              </button>
            )}

            {onToggleAutoSpeak && (
              <button
                type="button"
                onClick={onToggleAutoSpeak}
                className={`px-2.5 py-1 rounded-full text-[11px] border transition ${
                  autoSpeak
                    ? 'bg-[#1D0C0E] border-[#EF3340]/55 text-[#F5F5F5]'
                    : 'bg-[#0C0C0E] border-[#242429] text-[#A1A1AA] hover:text-[#F5F5F5]'
                }`}
              >
                {autoSpeak ? 'Voice On' : 'Voice Off'}
              </button>
            )}

            {onToggleMute && (
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Unmute voice output' : 'Mute voice output'}
                title={muted ? 'Unmute voice output' : 'Mute voice output'}
                className="p-1.5 rounded-full bg-[#0C0C0E] border border-[#242429] text-[#A1A1AA] hover:text-[#F5F5F5] hover:border-[#EF3340]/50 transition"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5 text-[#EF3340]" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>

          {/* Compact Security Status Summary Card (matches reference bottom-right card cleanly) */}
          {securitySummary && (
            <button
              type="button"
              onClick={onInspectSecurity}
              className={`w-full text-left p-3.5 rounded-2xl border transition ${
                securitySummary.isBlocked || securitySummary.isAlert
                  ? 'bg-gradient-to-br from-[#1A090B] to-[#0B090A] border-[#EF3340]/50 hover:border-[#EF3340]'
                  : 'bg-[#0C0C0F]/95 border-[#24181A] hover:border-[#EF3340]/45'
              }`}
            >
              <div className="flex items-center justify-between mb-2 pb-2 border-b border-white/[0.06]">
                <span className="inline-flex items-center space-x-1.5 text-xs font-semibold text-[#F5F5F5]">
                  <Shield className="w-3.5 h-3.5 text-[#EF3340]" />
                  <span>Security Status</span>
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border ${
                    securitySummary.isBlocked || securitySummary.isAlert
                      ? 'bg-[#EF3340]/20 text-[#EF3340] border-[#EF3340]/50'
                      : 'bg-[#17171A] text-[#F5F5F5] border-[#2E2E35]'
                  }`}
                >
                  {securitySummary.statusLabel}
                </span>
              </div>

              <div className="space-y-1 text-[11px] font-mono">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#71717A] inline-flex items-center space-x-1">
                    <Wrench className="w-3 h-3" />
                    <span>Tool</span>
                  </span>
                  <span className="text-[#E4E4E7] truncate">{securitySummary.toolLabel}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#71717A] inline-flex items-center space-x-1">
                    <FileText className="w-3 h-3" />
                    <span>Reason</span>
                  </span>
                  <span className="text-[#E4E4E7] truncate">{securitySummary.reasonCode}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#71717A] inline-flex items-center space-x-1">
                    <Layers className="w-3 h-3" />
                    <span>Resource State</span>
                  </span>
                  <span
                    className={
                      securitySummary.isBlocked || securitySummary.isAlert
                        ? 'text-[#EF3340] font-semibold'
                        : 'text-[#F5F5F5]'
                    }
                  >
                    {securitySummary.resourceState}
                  </span>
                </div>
              </div>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
