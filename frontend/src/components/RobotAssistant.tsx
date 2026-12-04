import React, { memo, useEffect, useState } from 'react';
import {
  Shield,
  ShieldAlert,
  AlertTriangle,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Square,
} from 'lucide-react';
import { RobotState } from '../types/robot';

interface RobotAssistantProps {
  state: RobotState;
  gatewayHealthy?: boolean;
  speakingPulse?: boolean;
  compact?: boolean;
  blockedSummary?: string | null;
  alertSummary?: string | null;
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

const WAVEFORM_BARS = [4, 9, 15, 11, 18, 13, 20, 12, 16, 8, 5];

function mapStatusCardMeta(
  state: RobotState,
  gatewayHealthy: boolean,
  blockedSummary?: string | null,
  alertSummary?: string | null
): { heading: string; detail: string; isThreat: boolean } {
  if (!gatewayHealthy) {
    return {
      heading: 'OFFLINE',
      detail: 'Gateway connection interrupted — tool execution suspended.',
      isThreat: true,
    };
  }
  switch (state) {
    case 'ALERT':
    case 'SHIELD_DEPLOYED':
      return {
        heading: 'ALERT',
        detail: alertSummary || 'Suspicious instruction detected.',
        isThreat: true,
      };
    case 'PROTECTING':
      return {
        heading: 'PROTECTING',
        detail: blockedSummary || 'Unauthorized action blocked.',
        isThreat: true,
      };
    case 'LISTENING':
      return {
        heading: 'LISTENING',
        detail: 'Microphone active — review speech text before submitting.',
        isThreat: false,
      };
    case 'THINKING':
      return {
        heading: 'THINKING',
        detail: 'Analyzing request & checking Task Contract boundaries.',
        isThreat: false,
      };
    case 'WORKING':
      return {
        heading: 'WORKING',
        detail: 'Executing gateway-authorized tool operation.',
        isThreat: false,
      };
    case 'SPEAKING':
      return {
        heading: 'SPEAKING',
        detail: 'Speaking AI assistant response aloud.',
        isThreat: false,
      };
    case 'SUCCESS':
      return {
        heading: 'TASK COMPLETED',
        detail: 'Authorized task operation completed safely.',
        isThreat: false,
      };
    default:
      return {
        heading: 'READY',
        detail: 'Guarding tools independently under your active Task Contract.',
        isThreat: false,
      };
  }
}

export const RobotAssistant: React.FC<RobotAssistantProps> = memo(({
  state,
  gatewayHealthy = true,
  speakingPulse = false,
  compact = false,
  blockedSummary,
  alertSummary,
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

  useEffect(() => {
    let blinkTimeout: ReturnType<typeof setTimeout>;
    let resetTimeout: ReturnType<typeof setTimeout>;

    const scheduleBlink = () => {
      const delay = 2900 + Math.random() * 2300;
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

  const statusMeta = mapStatusCardMeta(state, gatewayHealthy, blockedSummary, alertSummary);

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

  const viewerLeftArmTransform = isShieldVisible
    ? 'rotate(18deg) translate(-12px, -12px)'
    : isBusy
      ? 'rotate(8deg) translate(-3px, 4px)'
      : 'rotate(0deg)';

  const viewerRightArmTransform = isProtecting
    ? 'rotate(-16deg) translate(-6px, -6px)'
    : isAlert || isShieldDeployed
      ? 'rotate(-9deg) translate(-3px, -2px)'
      : 'rotate(0deg)';

  const svgSizeClass = compact
    ? 'w-24 h-24'
    : 'w-64 h-64 lg:w-[290px] lg:h-[290px] xl:w-[340px] xl:h-[330px]';

  return (
    <div
      className={`relative flex flex-col items-center select-none ${
        compact ? 'py-1 px-1' : 'h-full w-full justify-between'
      }`}
    >
      {/* Holographic Environment + Cinematic Armored Robot */}
      <div className="relative flex-1 w-full flex items-center justify-center min-h-0 overflow-hidden">
        {/* Deep ambient red/burgundy stage glow */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute rounded-full transition-all duration-500 ${
            compact ? 'w-24 h-24' : 'w-80 h-80 xl:w-[400px] xl:h-[400px]'
          }`}
          style={{
            background: isProtecting
              ? 'radial-gradient(circle, rgba(255,48,76,0.34) 0%, rgba(225,29,72,0.14) 48%, rgba(5,5,9,0) 74%)'
              : isShieldVisible
                ? 'radial-gradient(circle, rgba(255,48,76,0.26) 0%, rgba(225,29,72,0.10) 48%, rgba(5,5,9,0) 74%)'
                : 'radial-gradient(circle, rgba(255,48,76,0.18) 0%, rgba(225,29,72,0.06) 46%, rgba(5,5,9,0) 72%)',
          }}
        />

        {/* Floating ambient holographic energy particles */}
        {!compact && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <span className="holo-particle absolute left-[18%] top-[24%] w-1.5 h-1.5 rounded-full bg-[#FF304C]" />
            <span
              className="holo-particle absolute right-[18%] top-[28%] w-1 h-1 rounded-full bg-[#FF304C]"
              style={{ animationDelay: '0.9s' }}
            />
            <span
              className="holo-particle absolute left-[24%] bottom-[22%] w-1 h-1 rounded-full bg-[#F8F8FA]/70"
              style={{ animationDelay: '1.6s' }}
            />
            <span
              className="holo-particle absolute right-[22%] bottom-[26%] w-1.5 h-1.5 rounded-full bg-[#FF304C]"
              style={{ animationDelay: '2.1s' }}
            />
          </div>
        )}

        {isListening && !isShieldVisible && !compact && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute w-72 h-72 rounded-full border border-[#FF304C]/40 robot-listen-ring"
          />
        )}

        <div className={`relative z-10 ${!isShieldVisible && !compact ? 'robot-float-anim' : ''}`}>
          <svg
            viewBox="0 0 360 355"
            className={`${svgSizeClass} drop-shadow-[0_24px_40px_rgba(0,0,0,0.92)]`}
            role="img"
            aria-label={`Live Security Guard Armored Robot — ${statusMeta.heading}`}
          >
            <defs>
              {/* Layered metallic white armor gradients */}
              <linearGradient id="armorWhiteBody" x1="15%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="42%" stopColor="#ECECF2" />
                <stop offset="82%" stopColor="#C8C8D4" />
                <stop offset="100%" stopColor="#9494A4" />
              </linearGradient>

              <linearGradient id="armorWhiteHelmet" x1="20%" y1="0%" x2="80%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="50%" stopColor="#E6E6EE" />
                <stop offset="100%" stopColor="#AEAEBC" />
              </linearGradient>

              <linearGradient id="visorGlossyBlack" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1B1B24" />
                <stop offset="45%" stopColor="#08080D" />
                <stop offset="100%" stopColor="#020204" />
              </linearGradient>

              <linearGradient id="visorHighlight" x1="0%" y1="0%" x2="90%" y2="90%">
                <stop offset="0%" stopColor="rgba(255,255,255,0.22)" />
                <stop offset="42%" stopColor="rgba(255,255,255,0.04)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0)" />
              </linearGradient>

              <linearGradient id="armorJointGunmetal" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#32323D" />
                <stop offset="100%" stopColor="#121218" />
              </linearGradient>

              <linearGradient id="holoArcGrad" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#FF304C" stopOpacity="0.95" />
                <stop offset="65%" stopColor="#E11D48" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#E11D48" stopOpacity="0" />
              </linearGradient>

              <radialGradient id="hexShieldCore" cx="48%" cy="46%" r="58%">
                <stop offset="0%" stopColor={isProtecting ? 'rgba(255,48,76,0.56)' : 'rgba(255,48,76,0.40)'} />
                <stop offset="68%" stopColor={isProtecting ? 'rgba(225,29,72,0.62)' : 'rgba(190,18,60,0.44)'} />
                <stop offset="100%" stopColor="rgba(28,6,14,0.82)" />
              </radialGradient>

              <filter id="crimsonGlow" x="-45%" y="-45%" width="190%" height="190%">
                <feGaussianBlur stdDeviation="3.8" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>

              <filter id="hexShieldBloom" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation={isProtecting ? '6.8' : '4.8'} result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* LARGE CIRCULAR HOLOGRAPHIC ARCS & ENERGY RINGS BEHIND ROBOT */}
            <circle
              cx="198"
              cy="148"
              r="116"
              fill="none"
              stroke="url(#holoArcGrad)"
              strokeWidth="3"
              filter="url(#crimsonGlow)"
            />
            <circle
              cx="198"
              cy="148"
              r="128"
              fill="none"
              stroke="rgba(255,48,76,0.22)"
              strokeWidth="1.2"
              strokeDasharray="10 14"
            />

            {/* MULTI-RING HOLOGRAPHIC PLATFORM BENEATH ROBOT */}
            <g filter="url(#crimsonGlow)">
              <ellipse cx="198" cy="322" rx="102" ry="18" fill="rgba(255,48,76,0.12)" />
              <ellipse
                cx="198"
                cy="322"
                rx="88"
                ry="13"
                fill="rgba(14,5,9,0.82)"
                stroke="#FF304C"
                strokeWidth="3"
              />
              <ellipse cx="198" cy="322" rx="64" ry="7.5" fill="rgba(255,48,76,0.20)" stroke="rgba(255,140,160,0.45)" strokeWidth="1" />
              <ellipse cx="198" cy="322" rx="34" ry="3.5" fill="rgba(255,48,76,0.45)" />
            </g>

            {/* VIEWER-RIGHT ARMORED SHOULDER, FOREARM & ARTICULATED HAND */}
            <g
              style={{
                transform: viewerRightArmTransform,
                transformOrigin: '248px 206px',
                transition: 'transform 0.36s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {/* Shoulder Pauldron */}
              <circle cx="248" cy="204" r="14" fill="url(#armorJointGunmetal)" stroke="#42424F" strokeWidth="1.2" />
              <circle cx="248" cy="204" r="7" fill="none" stroke="#FF304C" strokeWidth="1.8" opacity="0.85" />
              {/* White Armor Forearm */}
              <path
                d="M 248 200 C 270 206, 286 232, 274 258 C 268 268, 250 266, 246 254 C 242 242, 244 216, 248 200 Z"
                fill="url(#armorWhiteBody)"
                stroke="#D4D4E0"
                strokeWidth="1.1"
              />
              {/* Dark Gauntlet & Fingers */}
              <circle cx="258" cy="264" r="10.5" fill="url(#armorJointGunmetal)" stroke="#484857" strokeWidth="1.2" />
              <rect x="249" y="269" width="5" height="10" rx="2.5" fill="#D8D8E4" />
              <rect x="256" y="270" width="5" height="11" rx="2.5" fill="#D8D8E4" />
              <rect x="263" y="267" width="5" height="9" rx="2.5" fill="#D8D8E4" />
            </g>

            {/* ARTICULATED NECK COLUMN */}
            <rect x="180" y="168" width="36" height="26" rx="10" fill="url(#armorJointGunmetal)" />
            <line x1="184" y1="181" x2="212" y2="181" stroke="#FF304C" strokeWidth="1.5" opacity="0.7" />

            {/* ARMORED TORSO CHASSIS WITH CHEST SEAMS */}
            <path
              d="M 140 200 C 140 183, 256 183, 256 200 C 256 244, 234 294, 198 298 C 162 294, 140 244, 140 200 Z"
              fill="url(#armorWhiteBody)"
              stroke="#E2E2EC"
              strokeWidth="1.3"
            />
            {/* Armored collar & side panel bevels */}
            <path d="M 160 191 Q 198 205 236 191" fill="none" stroke="#1E1E26" strokeWidth="5" strokeLinecap="round" />
            <path d="M 152 214 Q 158 250 172 280" fill="none" stroke="rgba(120,120,136,0.35)" strokeWidth="1.4" />
            <path d="M 244 214 Q 238 250 224 280" fill="none" stroke="rgba(120,120,136,0.35)" strokeWidth="1.4" />

            {/* GLOWING RED CHEST SECURITY EMBLEM */}
            <g filter="url(#crimsonGlow)">
              <path
                d="M 198 214 L 222 223 V 242 C 222 257, 211 268, 198 274 C 185 268, 174 257, 174 242 V 223 Z"
                fill={isProtecting ? '#FF304C' : '#E11D48'}
                stroke="#F8F8FA"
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

            {/* VIEWER-LEFT ARMORED ARM (welcoming hand -> raises forward to project red hexagonal shield) */}
            <g
              style={{
                transform: viewerLeftArmTransform,
                transformOrigin: '148px 204px',
                transition: 'transform 0.36s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <circle cx="148" cy="204" r="14" fill="url(#armorJointGunmetal)" stroke="#42424F" strokeWidth="1.2" />
              <circle cx="148" cy="204" r="7" fill="none" stroke="#FF304C" strokeWidth="1.8" opacity="0.88" />
              <path
                d="M 148 202 C 126 218, 106 214, 94 196 C 88 187, 100 174, 114 184 C 122 190, 134 192, 146 194 Z"
                fill="url(#armorWhiteBody)"
                stroke="#D4D4E0"
                strokeWidth="1.1"
              />
              <circle
                cx="93"
                cy="184"
                r="10.5"
                fill="url(#armorJointGunmetal)"
                stroke={isShieldVisible ? '#FF304C' : '#484857'}
                strokeWidth={isShieldVisible ? '2.2' : '1.2'}
              />
              {isShieldVisible ? (
                <circle cx="93" cy="184" r="5.5" fill="#FF304C" filter="url(#crimsonGlow)" />
              ) : (
                <g fill="#D8D8E4">
                  <rect x="80" y="172" width="4" height="10" rx="2" transform="rotate(-18 80 172)" />
                  <rect x="86" y="168" width="4" height="11" rx="2" transform="rotate(-8 86 168)" />
                  <rect x="93" y="168" width="4" height="11" rx="2" transform="rotate(6 93 168)" />
                </g>
              )}
            </g>

            {/* ARMORED HELMET & GLOSSY FACEPLATE */}
            <g
              style={{
                transform: headTransform,
                transformOrigin: '198px 112px',
                transition: 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {/* Illuminated Red Ear Modules */}
              <g filter="url(#crimsonGlow)">
                <rect x="90" y="88" width="23" height="54" rx="11.5" fill="url(#armorJointGunmetal)" stroke="#3E3E4B" strokeWidth="1.2" />
                <ellipse cx="100" cy="115" rx="6" ry="15" fill="none" stroke="#FF304C" strokeWidth="2.5" />
                <ellipse cx="100" cy="115" rx="2.6" ry="8" fill="#FF304C" />

                <rect x="283" y="88" width="23" height="54" rx="11.5" fill="url(#armorJointGunmetal)" stroke="#3E3E4B" strokeWidth="1.2" />
                <ellipse cx="296" cy="115" rx="6" ry="15" fill="none" stroke="#FF304C" strokeWidth="2.5" />
                <ellipse cx="296" cy="115" rx="2.6" ry="8" fill="#FF304C" />
              </g>

              {/* Main Armored Helmet */}
              <rect
                x="107"
                y="45"
                width="182"
                height="132"
                rx="60"
                fill="url(#armorWhiteHelmet)"
                stroke="#E4E4F0"
                strokeWidth="1.5"
              />
              {/* Metallic helmet forehead crease + top sheen */}
              <path
                d="M 142 54 Q 198 46 254 54"
                fill="none"
                stroke="rgba(255,255,255,0.92)"
                strokeWidth="3.2"
                strokeLinecap="round"
              />

              {/* Glossy Black Faceplate */}
              <rect
                x="124"
                y="62"
                width="148"
                height="98"
                rx="44"
                fill="url(#visorGlossyBlack)"
                stroke={isShieldVisible ? '#FF304C' : '#2C2C38'}
                strokeWidth={isShieldVisible ? '2.4' : '1.8'}
              />
              <path
                d="M 138 78 C 162 64, 234 64, 258 78 L 242 114 C 210 98, 166 98, 134 110 Z"
                fill="url(#visorHighlight)"
              />

              {/* Expressive Glowing Red Eyes */}
              <g filter="url(#crimsonGlow)">
                {isProtecting || isShieldDeployed ? (
                  <>
                    <polygon points="149,94 181,104 179,116 151,112" fill="#FF304C" />
                    <polygon points="247,94 215,104 217,116 245,112" fill="#FF304C" />
                  </>
                ) : isAlert ? (
                  <>
                    <rect x="149" y="92" width="28" height="24" rx="10" fill="#FF304C" />
                    <rect x="219" y="92" width="28" height="24" rx="10" fill="#FF304C" />
                    <circle cx="163" cy="101" r="4.2" fill="#FFE1E6" />
                    <circle cx="233" cy="101" r="4.2" fill="#FFE1E6" />
                  </>
                ) : isBlinking ? (
                  <>
                    <rect x="150" y="106" width="28" height="4" rx="2" fill="#FF304C" />
                    <rect x="218" y="106" width="28" height="4" rx="2" fill="#FF304C" />
                  </>
                ) : state === 'LISTENING' || isBusy ? (
                  <>
                    <rect
                      x="151"
                      y={state === 'LISTENING' ? '92' : '97'}
                      width="25"
                      height={state === 'LISTENING' ? '24' : '16'}
                      rx="10"
                      fill="#FF304C"
                    />
                    <rect
                      x="220"
                      y={state === 'LISTENING' ? '92' : '97'}
                      width="25"
                      height={state === 'LISTENING' ? '24' : '16'}
                      rx="10"
                      fill="#FF304C"
                    />
                    <circle cx="160" cy="100" r="3" fill="#FFC2CB" opacity="0.88" />
                    <circle cx="229" cy="100" r="3" fill="#FFC2CB" opacity="0.88" />
                  </>
                ) : (
                  <>
                    <path
                      d="M 149 110 Q 164 92 179 110"
                      fill="none"
                      stroke="#FF304C"
                      strokeWidth="6.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 217 110 Q 232 92 247 110"
                      fill="none"
                      stroke="#FF304C"
                      strokeWidth="6.5"
                      strokeLinecap="round"
                    />
                  </>
                )}
              </g>

              {/* Digital Mouth */}
              <g>
                {state === 'SPEAKING' || isSpeaking ? (
                  <g filter="url(#crimsonGlow)">
                    {[0, 1, 2, 3, 4].map((idx) => (
                      <rect
                        key={idx}
                        x={175 + idx * 10}
                        y="126"
                        width="5"
                        height="15"
                        rx="2.5"
                        fill="#FF304C"
                        className="robot-speak-bar"
                        style={{ animationDelay: `${idx * 0.09}s` }}
                      />
                    ))}
                  </g>
                ) : isBusy ? (
                  <g filter="url(#crimsonGlow)">
                    {[0, 1, 2].map((idx) => (
                      <circle
                        key={idx}
                        cx={184 + idx * 14}
                        cy="133"
                        r={thinkDot === idx ? 4 : 2.6}
                        fill="#FF304C"
                        opacity={thinkDot === idx ? 1 : 0.35}
                      />
                    ))}
                  </g>
                ) : isShieldVisible ? (
                  <path
                    d="M 184 134 Q 198 129 212 134"
                    fill="none"
                    stroke="#FF304C"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                ) : (
                  <path
                    d="M 186 128 Q 198 139 210 128"
                    fill="none"
                    stroke="#FF304C"
                    strokeWidth="4"
                    strokeLinecap="round"
                    filter="url(#crimsonGlow)"
                  />
                )}
              </g>
            </g>

            {/* PHYSICAL GLOWING HEXAGONAL RED ENERGY SHIELD */}
            {isShieldVisible && (
              <g className="robot-shield-deploy" filter="url(#hexShieldBloom)">
                {isProtecting && (
                  <path
                    d="M 96 124 L 166 150 V 214 C 166 258, 134 288, 96 304 C 58 288, 26 258, 26 214 V 150 Z"
                    fill="none"
                    stroke="#FF304C"
                    strokeWidth="3.4"
                    className="robot-shield-impact-ring"
                  />
                )}

                <path
                  d="M 96 132 L 158 156 V 212 C 158 252, 130 278, 96 294 C 62 278, 34 252, 34 212 V 156 Z"
                  fill="url(#hexShieldCore)"
                  stroke="#FF304C"
                  strokeWidth={isProtecting ? '3.8' : '2.8'}
                  className="robot-shield-pulse"
                />

                <path
                  d="M 96 140 L 150 161 V 211 C 150 245, 125 269, 96 283 C 67 269, 42 245, 42 211 V 161 Z"
                  fill="none"
                  stroke="rgba(255, 206, 214, 0.72)"
                  strokeWidth="1.2"
                />

                <g stroke="rgba(255, 48, 76, 0.62)" strokeWidth="1.2" fill="none">
                  <polygon points="96,174 120,187 120,214 96,227 72,214 72,187" />
                  <line x1="96" y1="140" x2="96" y2="174" />
                  <line x1="96" y1="227" x2="96" y2="282" />
                  <line x1="42" y1="187" x2="72" y2="187" />
                  <line x1="120" y1="187" x2="150" y2="187" />
                  <line x1="42" y1="222" x2="72" y2="214" />
                  <line x1="120" y1="214" x2="150" y2="222" />
                </g>

                <path
                  d="M 96 188 L 109 194 V 205 C 109 213, 103 219, 96 222 C 89 219, 83 213, 83 205 V 194 Z"
                  fill="rgba(255,48,76,0.40)"
                  stroke="#F8F8FA"
                  strokeWidth="1.8"
                />
              </g>
            )}
          </svg>
        </div>
      </div>

      {/* BOTTOM RED GLASS ROBOT STATUS CARD (Section 10) */}
      {!compact && (
        <div
          className={`relative z-20 w-full rounded-[24px] p-3.5 transition-all shrink-0 ${
            statusMeta.isThreat ? 'glass-panel-red' : 'glass-panel border-[#FF304C]/30'
          }`}
        >
          <div
            onClick={onInspectSecurity}
            className="flex items-start justify-between gap-2.5 cursor-pointer"
          >
            <div className="flex items-center space-x-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[rgba(255,48,76,0.16)] border border-[#FF304C]/50 flex items-center justify-center shrink-0 shadow-[0_0_16px_-4px_rgba(255,48,76,0.5)]">
                {isProtecting ? (
                  <ShieldAlert className="w-4 h-4 text-[#FF304C]" />
                ) : isAlert || isShieldDeployed ? (
                  <AlertTriangle className="w-4 h-4 text-[#FF304C]" />
                ) : (
                  <Shield className="w-4 h-4 text-[#FF304C]" />
                )}
              </div>

              <div className="min-w-0">
                <div className="text-sm font-bold tracking-wider text-[#F8F8FA] truncate">
                  {statusMeta.heading}
                </div>
                <div className="text-[11px] text-[#A7A7B5] truncate">{statusMeta.detail}</div>
              </div>
            </div>
          </div>

          {/* Integrated Sleek Voice Controls Strip */}
          <div className="mt-3 pt-2.5 border-t border-white/[0.08] flex items-center justify-between gap-2">
            <div className="flex items-center space-x-2 min-w-0">
              <button
                type="button"
                onClick={onMicToggle}
                aria-label={isListening ? 'Stop microphone' : 'Start microphone'}
                className={`w-7 h-7 rounded-full flex items-center justify-center transition shrink-0 ${
                  isListening
                    ? 'bg-[#FF304C] text-white shadow-[0_0_14px_rgba(255,48,76,0.75)]'
                    : 'bg-[rgba(255,48,76,0.18)] text-[#F8F8FA] border border-[#FF304C]/45 hover:bg-[#FF304C]/30'
                }`}
              >
                {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              </button>

              <div className="flex items-center space-x-0.5 h-5">
                {WAVEFORM_BARS.map((h, idx) => (
                  <span
                    key={idx}
                    className={`w-[2.5px] rounded-full ${
                      isAudioActive ? 'bg-[#FF304C] robot-speak-bar' : 'bg-[#FF304C]/45'
                    }`}
                    style={{
                      height: isAudioActive ? `${h}px` : `${Math.max(4, Math.round(h * 0.4))}px`,
                      animationDelay: `${idx * 0.07}s`,
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center space-x-1.5 shrink-0">
              {isSpeaking && onStopSpeaking && (
                <button
                  type="button"
                  onClick={onStopSpeaking}
                  className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-[#FF304C]/20 border border-[#FF304C]/60 text-[10.5px] text-[#F8F8FA] hover:bg-[#FF304C]/35 transition"
                >
                  <Square className="w-2.5 h-2.5 fill-current text-[#FF304C]" />
                  <span>Stop</span>
                </button>
              )}

              {onToggleAutoSpeak && (
                <button
                  type="button"
                  onClick={onToggleAutoSpeak}
                  aria-pressed={autoSpeak}
                  aria-label={autoSpeak ? 'Turn auto-speak voice off' : 'Turn auto-speak voice on'}
                  className={`px-2 py-0.5 rounded-full text-[10.5px] border transition ${
                    autoSpeak
                      ? 'bg-[#FF304C]/20 border-[#FF304C]/60 text-[#F8F8FA]'
                      : 'bg-white/[0.04] border-white/10 text-[#A7A7B5] hover:text-[#F8F8FA]'
                  }`}
                >
                  {autoSpeak ? 'Voice On' : 'Voice Off'}
                </button>
              )}

              {onToggleMute && (
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-pressed={muted}
                  aria-label={muted ? 'Unmute voice' : 'Mute voice'}
                  className="p-1 rounded-full bg-white/[0.04] border border-white/10 text-[#A7A7B5] hover:text-[#F8F8FA] transition"
                >
                  {muted ? <VolumeX className="w-3 h-3 text-[#FF304C]" aria-hidden="true" /> : <Volume2 className="w-3 h-3" aria-hidden="true" />}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
