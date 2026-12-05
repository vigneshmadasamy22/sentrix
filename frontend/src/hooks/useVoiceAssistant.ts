import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getErrorMessage } from '../types';

interface SpeechRecognitionResultEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionResultEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

const SENSITIVE_VOICE_PATTERN =
  /\b(password|api[_\s-]?key|secret|bearer|token|ssn|social security|credit card|cvv|private email|inbox_body|payment_last4)\b/i;

/**
 * Strip markdown formatting, fenced code blocks, raw URLs, and technical
 * trace markers so the voice sounds conversational and natural.
 */
function sanitizeSpeechMarkdown(raw: string): string {
  return (raw || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[*_~>#]+/g, ' ')
    .replace(/\{[\s\S]{0,400}\}/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

/**
 * Break text into natural paragraphs & sentences (~180 chars max per chunk)
 * with explicit pause durations so speech never drones on continuously.
 */
function splitTextIntoNaturalChunks(
  rawText: string
): Array<{ text: string; pauseAfterMs: number }> {
  const cleaned = sanitizeSpeechMarkdown(rawText).slice(0, 1400);
  if (!cleaned) return [];

  const paragraphs = cleaned
    .split(/\n{2,}/)
    .map((p) => p.replace(/\n+/g, ' ').trim())
    .filter(Boolean);

  const chunks: Array<{ text: string; pauseAfterMs: number }> = [];

  for (let pIdx = 0; pIdx < paragraphs.length; pIdx += 1) {
    const para = paragraphs[pIdx];
    const sentences = para
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);

    for (let sIdx = 0; sIdx < sentences.length; sIdx += 1) {
      let sentence = sentences[sIdx];
      // Further split very long sentences cleanly at commas/semicolons
      while (sentence.length > 180) {
        let splitAt = sentence.lastIndexOf(', ', 180);
        if (splitAt < 50) splitAt = sentence.lastIndexOf(' ', 180);
        if (splitAt < 40) splitAt = 180;
        const head = sentence.slice(0, splitAt + 1).trim();
        sentence = sentence.slice(splitAt + 1).trim();
        if (head) chunks.push({ text: head, pauseAfterMs: 180 });
      }
      if (sentence) {
        const isParaEnd = sIdx === sentences.length - 1;
        chunks.push({
          text: sentence,
          pauseAfterMs: isParaEnd ? 400 : 240,
        });
      }
    }
  }

  return chunks;
}

const PREFERRED_ADULT_VOICE_HINTS = [
  'natural',
  'aria',
  'guy',
  'jenny',
  'andrew',
  'ava',
  'google us english',
  'david',
  'mark',
  'samantha',
];

function selectPreferredAdultVoice(
  voices: SpeechSynthesisVoice[],
  explicitURI?: string
): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null;
  if (explicitURI) {
    const exact = voices.find((v) => v.voiceURI === explicitURI);
    if (exact) return exact;
  }
  const enVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  const pool = enVoices.length > 0 ? enVoices : voices;
  for (const hint of PREFERRED_ADULT_VOICE_HINTS) {
    const found = pool.find((v) => v.name.toLowerCase().includes(hint));
    if (found) return found;
  }
  return pool[0] || null;
}

export interface UseVoiceAssistantOptions {
  onTranscriptUpdate?: (text: string, isFinal: boolean) => void;
}

export function useVoiceAssistant(options?: UseVoiceAssistantOptions) {
  const [isRecognitionSupported] = useState<boolean>(() => getSpeechRecognitionCtor() !== null);
  const [isSynthesisSupported] = useState<boolean>(
    () => typeof window !== 'undefined' && 'speechSynthesis' in window
  );

  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [micError, setMicError] = useState<string | null>(null);

  const [autoSpeak, setAutoSpeak] = useState(false);
  const [muted, setMutedState] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [speakingPulse, setSpeakingPulse] = useState(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');

  useEffect(() => {
    if (!isSynthesisSupported) return;
    const syncVoices = () => {
      const list = window.speechSynthesis.getVoices() || [];
      if (list.length > 0) setAvailableVoices(list);
    };
    syncVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', syncVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', syncVoices);
    };
  }, [isSynthesisSupported]);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const onTranscriptRef = useRef(options?.onTranscriptUpdate);
  const playbackGenRef = useRef<number>(0);
  const pauseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const spokenMessageIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    onTranscriptRef.current = options?.onTranscriptUpdate;
  }, [options?.onTranscriptUpdate]);

  const clearPauseTimer = useCallback(() => {
    if (pauseTimerRef.current) {
      clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore if already ended
      }
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(() => {
    setMicError(null);
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setMicError(
        'Voice input is not supported in this browser. Please type your message or use Chrome/Edge.'
      );
      return;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = 'en-US';
      recognition.interimResults = true;
      recognition.continuous = false;

      recognition.onstart = () => {
        setIsListening(true);
        setInterimTranscript('');
        setMicError(null);
      };

      recognition.onresult = (event) => {
        let interim = '';
        let finalText = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const chunk = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            finalText += chunk;
          } else {
            interim += chunk;
          }
        }

        if (interim) {
          setInterimTranscript(interim.trim());
          onTranscriptRef.current?.(interim.trim(), false);
        }
        if (finalText.trim()) {
          setInterimTranscript('');
          onTranscriptRef.current?.(finalText.trim(), true);
        }
      };

      recognition.onerror = (event) => {
        const code = event.error;
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setMicError('Microphone permission denied. Allow microphone access in browser settings.');
        } else if (code === 'no-speech') {
          setMicError('No speech detected. Click the microphone and speak clearly.');
        } else if (code === 'audio-capture') {
          setMicError('No working microphone was detected on this device.');
        } else if (code !== 'aborted') {
          setMicError(`Voice recognition error: ${code}`);
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
        setInterimTranscript('');
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err: unknown) {
      setMicError(getErrorMessage(err, 'Unable to start browser microphone recognition.'));
      setIsListening(false);
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    playbackGenRef.current += 1;
    clearPauseTimer();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setSpeakingMessageId(null);
    setSpeakingPulse(false);
  }, [clearPauseTimer]);

  const speakText = useCallback(
    (
      text: string,
      opts?: {
        messageId?: string;
        manualTrigger?: boolean;
        mdcWithheldFields?: string[];
      }
    ) => {
      setSpeechNotice(null);
      if (!isSynthesisSupported) {
        if (opts?.manualTrigger) {
          setSpeechNotice('Text-to-speech playback is not supported by this browser.');
        }
        return false;
      }
      if (muted) {
        if (opts?.manualTrigger) {
          setSpeechNotice('Voice output is muted. Unmute to hear the robot speak.');
        }
        return false;
      }

      const trimmed = (text || '').trim();
      if (!trimmed) return false;

      // Never auto-speak the same assistant message twice on re-renders
      if (!opts?.manualTrigger && opts?.messageId) {
        if (spokenMessageIdsRef.current.has(opts.messageId)) {
          return false;
        }
      }

      // Guard against automatically reading sensitive material aloud
      const hasSensitiveContext =
        SENSITIVE_VOICE_PATTERN.test(trimmed) ||
        Boolean(opts?.mdcWithheldFields && opts.mdcWithheldFields.length > 0);
      if (!opts?.manualTrigger && hasSensitiveContext) {
        setSpeechNotice(
          'Auto-voice paused because sensitive or guarded fields were referenced. Click Speak to play manually.'
        );
        return false;
      }

      const chunks = splitTextIntoNaturalChunks(trimmed);
      if (chunks.length === 0) return false;

      if (opts?.messageId) {
        spokenMessageIdsRef.current.add(opts.messageId);
      }

      // Cancel any prior speech cleanly & advance generation token
      playbackGenRef.current += 1;
      const myGen = playbackGenRef.current;
      clearPauseTimer();
      window.speechSynthesis.cancel();

      const finishSpeech = () => {
        if (playbackGenRef.current !== myGen) return;
        setIsSpeaking(false);
        setSpeakingMessageId(null);
        setSpeakingPulse(false);
      };

      const speakChunkAt = (index: number) => {
        if (playbackGenRef.current !== myGen) return;
        if (index >= chunks.length) {
          finishSpeech();
          return;
        }

        try {
          const item = chunks[index];
          const utterance = new SpeechSynthesisUtterance(item.text);
          const chosenVoice = selectPreferredAdultVoice(availableVoices, selectedVoiceURI);
          if (chosenVoice) {
            utterance.voice = chosenVoice;
          }
          utterance.rate = 0.97;
          utterance.pitch = 0.97;

          utterance.onstart = () => {
            if (playbackGenRef.current !== myGen) return;
            setIsSpeaking(true);
            setSpeakingMessageId(opts?.messageId || null);
            setSpeakingPulse(true);
          };

          utterance.onboundary = () => {
            // Visual pulse driven smoothly by CSS when isSpeaking is true; avoid high-frequency React renders per word
          };

          utterance.onend = () => {
            if (playbackGenRef.current !== myGen) return;
            setSpeakingPulse(false);
            if (index + 1 >= chunks.length) {
              finishSpeech();
              return;
            }
            // Brief natural pause between sentences / paragraphs
            pauseTimerRef.current = setTimeout(() => {
              speakChunkAt(index + 1);
            }, item.pauseAfterMs);
          };

          utterance.onerror = () => {
            finishSpeech();
          };

          window.speechSynthesis.speak(utterance);
        } catch {
          finishSpeech();
        }
      };

      speakChunkAt(0);
      return true;
    },
    [clearPauseTimer, isSynthesisSupported, muted, availableVoices, selectedVoiceURI]
  );

  const setMuted = useCallback(
    (next: boolean) => {
      setMutedState(next);
      if (next) {
        stopSpeaking();
      }
    },
    [stopSpeaking]
  );

  // Stop speech & microphone when component unmounts (e.g. navigating away from chat)
  useEffect(() => {
    return () => {
      playbackGenRef.current += 1;
      clearPauseTimer();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
        recognitionRef.current = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [clearPauseTimer]);

  return useMemo(
    () => ({
      isRecognitionSupported,
      isSynthesisSupported,
      isListening,
      interimTranscript,
      micError,
      setMicError,
      autoSpeak,
      setAutoSpeak,
      muted,
      setMuted,
      isSpeaking,
      speakingMessageId,
      speakingPulse,
      speechNotice,
      setSpeechNotice,
      availableVoices,
      selectedVoiceURI,
      setSelectedVoiceURI,
      startListening,
      stopListening,
      speakText,
      stopSpeaking,
    }),
    [
      isRecognitionSupported,
      isSynthesisSupported,
      isListening,
      interimTranscript,
      micError,
      autoSpeak,
      muted,
      setMuted,
      isSpeaking,
      speakingMessageId,
      speakingPulse,
      speechNotice,
      availableVoices,
      selectedVoiceURI,
      startListening,
      stopListening,
      speakText,
      stopSpeaking,
    ]
  );
}
