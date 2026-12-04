import { useCallback, useEffect, useRef, useState } from 'react';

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
  /\b(password|api[_\s-]?key|secret|bearer|token|ssn|social security|credit card|cvv|private email|inbox_body)\b/i;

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

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const onTranscriptRef = useRef(options?.onTranscriptUpdate);

  useEffect(() => {
    onTranscriptRef.current = options?.onTranscriptUpdate;
  }, [options?.onTranscriptUpdate]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore stop failures if already ended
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
    } catch (err: any) {
      setMicError(err?.message || 'Unable to start browser microphone recognition.');
      setIsListening(false);
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setSpeakingMessageId(null);
    setSpeakingPulse(false);
  }, []);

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

      // Guard against reading sensitive material aloud automatically unless user clicked Read Aloud
      const hasSensitiveContext =
        SENSITIVE_VOICE_PATTERN.test(trimmed) ||
        Boolean(opts?.mdcWithheldFields && opts.mdcWithheldFields.length > 0);
      if (!opts?.manualTrigger && hasSensitiveContext) {
        setSpeechNotice(
          'Auto-voice paused because this response references sensitive or guarded fields. Click Read Aloud if you want to play it.'
        );
        return false;
      }

      try {
        window.speechSynthesis.cancel();
        const cleanForSpeech = trimmed.replace(/[`*_#>-]/g, ' ').replace(/\s+/g, ' ').slice(0, 1200);
        const utterance = new SpeechSynthesisUtterance(cleanForSpeech);
        utterance.rate = 1.0;
        utterance.pitch = 1.02;

        utterance.onstart = () => {
          setIsSpeaking(true);
          setSpeakingMessageId(opts?.messageId || null);
          setSpeakingPulse(true);
        };

        utterance.onboundary = () => {
          setSpeakingPulse((p) => !p);
        };

        utterance.onend = () => {
          setIsSpeaking(false);
          setSpeakingMessageId(null);
          setSpeakingPulse(false);
        };

        utterance.onerror = () => {
          setIsSpeaking(false);
          setSpeakingMessageId(null);
          setSpeakingPulse(false);
        };

        window.speechSynthesis.speak(utterance);
        return true;
      } catch {
        setIsSpeaking(false);
        setSpeakingMessageId(null);
        return false;
      }
    },
    [isSynthesisSupported, muted]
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

  // Clean up mic and speech synthesis handlers on unmount
  useEffect(() => {
    return () => {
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
  }, []);

  return {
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
    startListening,
    stopListening,
    speakText,
    stopSpeaking,
  };
}
