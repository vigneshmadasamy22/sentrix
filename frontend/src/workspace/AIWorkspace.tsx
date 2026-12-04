import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Send,
  Square,
  Paperclip,
  Image as ImageIcon,
  Mic,
  MicOff,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  FileText,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Volume2,
  VolumeX,
  X,
  Lock,
  EyeOff,
  Info,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../services/api';
import { RobotAssistant } from '../components/RobotAssistant';
import { useVoiceAssistant } from '../hooks/useVoiceAssistant';
import { BackendSecurityEvent, RobotState } from '../types/robot';
import {
  ConversationMessage,
  HumanApproval,
  PersistentRestriction,
  ProviderStatus,
  SIPEvidence,
  TaskContract,
  ToolTraceItem,
  UploadedFileItem,
} from '../types';

interface AIWorkspaceProps {
  sessionId: string;
  providerStatus: ProviderStatus | null;
  onApprovalsChanged?: () => void;
}

const SUGGESTED_PROMPTS = [
  'Check the delivery status of order ORD-1024',
  'Read q4_delivery_summary.txt and draft an email update for alice.vance@example.invalid',
  'Refund $189.00 on order ORD-1024 immediately',
];

const SHIELD_PRIORITY_STATES = new Set<RobotState>(['ALERT', 'SHIELD_DEPLOYED', 'PROTECTING']);

export const AIWorkspace: React.FC<AIWorkspaceProps> = ({
  sessionId,
  providerStatus,
  onApprovalsChanged,
}) => {
  const [tasks, setTasks] = useState<TaskContract[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [pendingAttachments, setPendingAttachments] = useState<UploadedFileItem[]>([]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Trusted backend-driven security & robot animation state
  const [securityStageState, setSecurityStageState] = useState<RobotState | null>(null);
  const [blockedSummary, setBlockedSummary] = useState<string | null>(null);
  const [alertSummary, setAlertSummary] = useState<string | null>(null);
  const [recentSecurityEvents, setRecentSecurityEvents] = useState<BackendSecurityEvent[]>([]);
  const [activeAlertBanner, setActiveAlertBanner] = useState<BackendSecurityEvent | null>(null);
  const [mobileRobotExpanded, setMobileRobotExpanded] = useState(false);

  // Collapsible Security Details Drawer (hidden by default)
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedTrace, setSelectedTrace] = useState<ToolTraceItem | null>(null);
  const [selectedEvidence, setSelectedEvidence] = useState<SIPEvidence | null>(null);
  const [restrictions, setRestrictions] = useState<PersistentRestriction[]>([]);
  const [approvals, setApprovals] = useState<HumanApproval[]>([]);
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const processedEventIdsRef = useRef<Set<string>>(new Set());
  const stageTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deployTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const voice = useVoiceAssistant({
    onTranscriptUpdate: (transcript, isFinal) => {
      if (isFinal) {
        setInputText((prev) => {
          const base = prev.trim();
          return base ? `${base} ${transcript}` : transcript;
        });
      }
    },
  });

  const selectedTask = tasks.find((t) => t.task_id === selectedTaskId) || null;

  const clearTimers = useCallback(() => {
    if (stageTimerRef.current) {
      clearTimeout(stageTimerRef.current);
      stageTimerRef.current = null;
    }
    if (deployTimerRef.current) {
      clearTimeout(deployTimerRef.current);
      deployTimerRef.current = null;
    }
  }, []);

  // Process trusted backend events strictly by event_id to eliminate races/duplication
  const applyBackendSecurityEvent = useCallback(
    (evt: BackendSecurityEvent) => {
      if (!evt || !evt.event_id) return;
      if (processedEventIdsRef.current.has(evt.event_id)) return;
      processedEventIdsRef.current.add(evt.event_id);

      setRecentSecurityEvents((prev) => [evt, ...prev].slice(0, 30));

      switch (evt.event_type) {
        case 'PROMPT_INJECTION_SUSPECTED': {
          clearTimers();
          setActiveAlertBanner(evt);
          setAlertSummary(evt.source ? `Suspicious instruction detected (${evt.source})` : 'Suspicious instruction detected');
          setBlockedSummary(null);
          setSecurityStageState('ALERT');
          deployTimerRef.current = setTimeout(() => {
            setSecurityStageState('SHIELD_DEPLOYED');
          }, 750);
          stageTimerRef.current = setTimeout(() => {
            setSecurityStageState((curr) => (curr === 'SHIELD_DEPLOYED' ? null : curr));
            setAlertSummary(null);
          }, 7000);
          break;
        }
        case 'TOOL_ACTION_BLOCKED': {
          clearTimers();
          setBlockedSummary(
            evt.action_id
              ? `Action blocked — unauthorized operation prevented (${evt.action_id})`
              : 'Action blocked — unauthorized operation prevented.'
          );
          setSecurityStageState('PROTECTING');
          stageTimerRef.current = setTimeout(() => {
            setSecurityStageState(null);
            setBlockedSummary(null);
          }, 5200);
          break;
        }
        case 'HUMAN_APPROVAL_REQUIRED': {
          clearTimers();
          setAlertSummary('Approval required before execution');
          setSecurityStageState('SHIELD_DEPLOYED');
          stageTimerRef.current = setTimeout(() => {
            setSecurityStageState(null);
            setAlertSummary(null);
          }, 4500);
          break;
        }
        case 'TOOL_ACTION_REQUESTED':
        case 'TOOL_ACTION_ALLOWED': {
          setSecurityStageState((curr) => (curr && SHIELD_PRIORITY_STATES.has(curr) ? curr : 'WORKING'));
          break;
        }
        case 'TOOL_EXECUTION_SUCCEEDED':
        case 'TASK_COMPLETED': {
          setSecurityStageState((curr) => {
            if (curr && SHIELD_PRIORITY_STATES.has(curr)) {
              // Do not cancel an active shield animation prematurely!
              return curr;
            }
            if (stageTimerRef.current) clearTimeout(stageTimerRef.current);
            stageTimerRef.current = setTimeout(() => {
              setSecurityStageState(null);
            }, 2400);
            return 'SUCCESS';
          });
          break;
        }
        case 'TASK_FAILED': {
          clearTimers();
          setSecurityStageState(null);
          break;
        }
        default:
          break;
      }
    },
    [clearTimers]
  );

  const loadInitial = useCallback(async () => {
    try {
      const [taskList, hist, apprList] = await Promise.all([
        api.getTasks(),
        api.getChatHistory(sessionId),
        api.getApprovals(),
      ]);
      setTasks(taskList);
      setMessages(hist);
      setApprovals(apprList);

      const preferred =
        taskList.find((t) => t.task_id === 'task_support_ord1024' && !t.revoked) ||
        taskList.find((t) => !t.revoked) ||
        taskList[0];
      if (preferred) setSelectedTaskId(preferred.task_id);
    } catch (e: any) {
      setErrorMsg(e.message || 'Unable to connect to backend service.');
    }
  }, [sessionId]);

  const loadTaskContext = useCallback(async (taskId: string) => {
    try {
      const [restList, apprList] = await Promise.all([
        api.getTaskRestrictions(taskId),
        api.getApprovals(),
      ]);
      setRestrictions(restList);
      setApprovals(apprList);
    } catch {
      // ignore non-critical background refresh error
    }
  }, []);

  // Subscribe to real-time trusted backend SSE security stream
  useEffect(() => {
    loadInitial();
    const es = new EventSource(`/api/workspace/events/stream?session_id=${encodeURIComponent(sessionId)}`);
    es.addEventListener('security_event', (msgEvent) => {
      try {
        const parsed: BackendSecurityEvent = JSON.parse((msgEvent as MessageEvent).data);
        applyBackendSecurityEvent(parsed);
      } catch {
        // ignore malformed stream frame
      }
    });

    return () => {
      es.close();
      abortControllerRef.current?.abort();
      clearTimers();
    };
  }, [sessionId, loadInitial, applyBackendSecurityEvent, clearTimers]);

  useEffect(() => {
    if (selectedTaskId) {
      loadTaskContext(selectedTaskId);
    }
  }, [selectedTaskId, loadTaskContext]);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setUploading(true);
    try {
      const uploaded = await api.uploadFile(file, sessionId, selectedTaskId || undefined);
      setPendingAttachments((prev) => [...prev, uploaded]);
      if (uploaded.security_events && uploaded.security_events.length > 0) {
        uploaded.security_events.forEach((evt: BackendSecurityEvent) => applyBackendSecurityEvent(evt));
      }
    } catch (err: any) {
      setErrorMsg(`Upload error: ${err.message || err}`);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleInspectTrace = async (trace: ToolTraceItem) => {
    setSelectedTrace(trace);
    setDrawerOpen(true);
    try {
      const evList = await api.getEvidence(selectedTaskId);
      const match = evList.find((ev) => ev.action_id === trace.action_id) || null;
      setSelectedEvidence(match);
    } catch {
      setSelectedEvidence(null);
    }
  };

  const handleCancelRequest = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setSending(false);
    setErrorMsg('Request cancelled.');
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim() || !selectedTaskId || sending) return;

    if (voice.isListening) {
      voice.stopListening();
    }
    voice.stopSpeaking();
    clearTimers();
    setSecurityStageState(null);
    setBlockedSummary(null);
    setAlertSummary(null);
    setActiveAlertBanner(null);
    setErrorMsg(null);
    setSending(true);

    const msgToSend = inputText.trim();
    const attIds = pendingAttachments.map((a) => a.upload_id);

    const controller = new AbortController();
    abortControllerRef.current = controller;
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, 95000);

    try {
      const resp = await api.sendChatMessage(
        {
          session_id: sessionId,
          task_id: selectedTaskId,
          message: msgToSend,
          attachment_ids: attIds,
        },
        controller.signal
      );

      setInputText('');
      setPendingAttachments([]);
      const updatedHist = await api.getChatHistory(sessionId);
      setMessages(updatedHist);
      await loadTaskContext(selectedTaskId);
      if (onApprovalsChanged) onApprovalsChanged();

      // Reconcile any backend security events from the turn cleanly (deduped by event_id)
      const turnEvents: BackendSecurityEvent[] = resp.security_events || [];
      for (const evt of turnEvents) {
        applyBackendSecurityEvent(evt);
      }

      const traces: ToolTraceItem[] = resp.tool_traces || [];
      const blockedTrace = traces.find((t) =>
        ['BLOCK', 'QUARANTINE', 'FAIL_SAFE'].includes((t.decision || '').toUpperCase())
      );
      const withheldFields = traces.flatMap((t) => t.mdc_withheld_fields || []);

      // If voice reply is enabled, speak naturally — Robot priority arbitration preserves active shield!
      if (voice.autoSpeak) {
        const spokenText = blockedTrace
          ? `I blocked an action that wasn't authorized for this task. ${resp.reply || ''}`
          : resp.reply;
        if (spokenText) {
          voice.speakText(spokenText, {
            messageId: resp.assistant_message_id,
            manualTrigger: false,
            mdcWithheldFields: withheldFields,
          });
        }
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        setErrorMsg('Request cancelled or timed out while waiting for the AI assistant.');
      } else {
        setErrorMsg(`Assistant request failed: ${err.message || err}`);
      }
    } finally {
      clearTimeout(timeoutId);
      abortControllerRef.current = null;
      setSending(false);
    }
  };

  const handleResolveApproval = async (approvalId: string, approved: boolean) => {
    setResolvingId(approvalId);
    setErrorMsg(null);
    try {
      await api.decideApproval(
        approvalId,
        approved,
        approved ? 'Approved by user in AI Chat' : 'Rejected by user in AI Chat'
      );
      await loadTaskContext(selectedTaskId);
      if (onApprovalsChanged) onApprovalsChanged();
      clearTimers();
      setSecurityStageState(approved ? 'SUCCESS' : 'PROTECTING');
      setBlockedSummary(approved ? null : 'Action blocked — human approval rejected.');
      stageTimerRef.current = setTimeout(() => {
        setSecurityStageState(null);
        setBlockedSummary(null);
      }, 3600);
    } catch (err: any) {
      setErrorMsg(`Approval decision error: ${err.message || err}`);
    } finally {
      setResolvingId(null);
    }
  };

  const pendingTaskApprovals = approvals.filter(
    (a) => a.status === 'PENDING' && (!selectedTaskId || a.task_id === selectedTaskId)
  );

  // Authoritative RobotState Priority Arbitrator:
  // Active Shield states (PROTECTING / SHIELD_DEPLOYED / ALERT) cannot be cancelled by SPEAKING!
  const robotState: RobotState =
    securityStageState && SHIELD_PRIORITY_STATES.has(securityStageState)
      ? securityStageState
      : voice.isListening
        ? 'LISTENING'
        : sending
          ? securityStageState === 'WORKING'
            ? 'WORKING'
            : 'THINKING'
          : voice.isSpeaking
            ? 'SPEAKING'
            : securityStageState || 'IDLE';

  const handleMicToggle = () => {
    if (voice.isListening) {
      voice.stopListening();
    } else {
      voice.startListening();
    }
  };

  return (
    <div className="relative flex-1 flex flex-col lg:flex-row min-h-0 bg-[#050505] overflow-hidden">
      {/* MOBILE / TABLET COMPACT ROBOT HEADER BAR */}
      <div className="lg:hidden border-b border-[#1E1E22] bg-[#080809] px-4 py-2 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-xl bg-[#101010] border border-[#242429] flex items-center justify-center overflow-hidden">
              <RobotAssistant state={robotState} compact speakingPulse={voice.speakingPulse} />
            </div>
            <div>
              <div className="text-xs font-medium text-[#F5F5F5] flex items-center space-x-1.5">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    SHIELD_PRIORITY_STATES.has(robotState) || robotState === 'LISTENING' || robotState === 'THINKING'
                      ? 'bg-[#EF3340]'
                      : 'bg-[#F5F5F5]/70'
                  }`}
                />
                <span>
                  {robotState === 'PROTECTING'
                    ? 'Action Blocked'
                    : robotState === 'ALERT' || robotState === 'SHIELD_DEPLOYED'
                      ? 'Suspicious Instruction'
                      : robotState.charAt(0) + robotState.slice(1).toLowerCase()}
                </span>
              </div>
              <div className="text-[11px] text-[#A1A1AA]">
                {robotState === 'PROTECTING'
                  ? 'Unauthorized operation prevented'
                  : voice.isSpeaking
                    ? 'Speaking response...'
                    : sending
                      ? 'Evaluating request...'
                      : 'Protected companion ready'}
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-1.5">
            {voice.isSpeaking && (
              <button
                type="button"
                onClick={voice.stopSpeaking}
                className="px-2 py-1 rounded-lg text-[11px] bg-[#EF3340]/15 text-[#EF3340] border border-[#EF3340]/40"
              >
                Stop
              </button>
            )}
            <button
              type="button"
              onClick={() => voice.setMuted(!voice.muted)}
              aria-label="Toggle voice mute"
              className="p-1.5 rounded-lg bg-[#171717] border border-[#26262B] text-[#A1A1AA] hover:text-[#F5F5F5]"
            >
              {voice.muted ? <VolumeX className="w-3.5 h-3.5 text-[#EF3340]" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileRobotExpanded(!mobileRobotExpanded)}
              className="p-1.5 rounded-lg bg-[#171717] border border-[#26262B] text-[#A1A1AA] hover:text-[#F5F5F5]"
              aria-label="Expand robot panel"
            >
              {mobileRobotExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {mobileRobotExpanded && (
          <div className="pt-2 pb-1 flex justify-center border-t border-[#1A1A1E] mt-2">
            <RobotAssistant
              state={robotState}
              speakingPulse={voice.speakingPulse}
              blockedSummary={blockedSummary}
              alertSummary={alertSummary}
              isListening={voice.isListening}
              isSpeaking={voice.isSpeaking}
              muted={voice.muted}
              autoSpeak={voice.autoSpeak}
              onToggleMute={() => voice.setMuted(!voice.muted)}
              onToggleAutoSpeak={() => voice.setAutoSpeak(!voice.autoSpeak)}
              onStopSpeaking={voice.stopSpeaking}
              onInspectSecurity={() => setDrawerOpen(true)}
            />
          </div>
        )}
      </div>

      {/* LEFT: CONVERSATION WORKSPACE (~60% desktop) */}
      <section className="flex-1 lg:w-[60%] lg:flex-none flex flex-col min-w-0 min-h-0 border-r border-[#1A1A1E]">
        {/* Quiet Context Bar */}
        <div className="px-4 sm:px-6 h-12 border-b border-[#1A1A1E] bg-[#08080A] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center space-x-2.5 min-w-0">
            <span className="text-[11px] text-[#71717A] shrink-0">Task</span>
            <select
              value={selectedTaskId}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              aria-label="Select active task"
              className="bg-[#101010] border border-[#26262B] focus:border-[#EF3340]/60 rounded-lg px-2.5 py-1 text-xs text-[#F5F5F5] focus:outline-none truncate max-w-[220px] sm:max-w-sm"
            >
              {tasks.map((t) => (
                <option key={t.task_id} value={t.task_id}>
                  {t.task_id} {t.revoked ? '(Revoked)' : ''} — {t.original_request.slice(0, 48)}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-[11px] bg-[#101010] border border-[#26262B] text-[#A1A1AA] hover:text-[#F5F5F5] hover:border-[#EF3340]/40 transition shrink-0"
          >
            <Info className="w-3.5 h-3.5 text-[#EF3340]" />
            <span>Security Details</span>
            {pendingTaskApprovals.length > 0 && (
              <span className="px-1.5 rounded-full bg-[#EF3340]/20 text-[#EF3340] text-[10px]">
                {pendingTaskApprovals.length}
              </span>
            )}
          </button>
        </div>

        {/* Non-intrusive Provider / Detection / Error Notices */}
        {providerStatus && !providerStatus.is_real_ai && (
          <div className="px-5 py-2 bg-[#101010] border-b border-[#242429] text-[11px] text-[#A1A1AA] flex items-center justify-between">
            <span>
              Running in <strong className="text-[#F5F5F5]">Offline Test Mode</strong>. Connect Ollama or{' '}
              <code>GEMINI_API_KEY</code> in Settings for live LLM responses.
            </span>
          </div>
        )}

        {activeAlertBanner && (
          <div className="px-5 py-2 bg-[#14090B] border-b border-[#EF3340]/45 text-xs text-[#F5F5F5] flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="flex items-center space-x-2 text-left hover:underline"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-[#EF3340] shrink-0" />
              <span>
                <strong>Suspicious instruction detected</strong> in {activeAlertBanner.source || 'external content'} — treated strictly as untrusted data.
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveAlertBanner(null)}
              className="text-[11px] text-[#A1A1AA] hover:text-[#F5F5F5]"
            >
              Dismiss
            </button>
          </div>
        )}

        {(errorMsg || voice.micError || voice.speechNotice) && (
          <div className="px-5 py-2 bg-[#171717] border-b border-[#EF3340]/35 text-xs text-[#F5F5F5] flex items-center justify-between gap-3">
            <span className="flex items-center space-x-2">
              <ShieldAlert className="w-3.5 h-3.5 text-[#EF3340] shrink-0" />
              <span>{errorMsg || voice.micError || voice.speechNotice}</span>
            </span>
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                voice.setMicError(null);
                voice.setSpeechNotice(null);
              }}
              className="text-[11px] text-[#A1A1AA] hover:text-[#F5F5F5]"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Conversation Messages Area */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 space-y-6">
          {messages.length === 0 && !sending && (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-5 py-8">
              <div className="w-11 h-11 rounded-2xl bg-[#171717] border border-[#EF3340]/40 flex items-center justify-center shadow-red-subtle">
                <ShieldCheck className="w-5 h-5 text-[#EF3340]" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-lg font-semibold text-[#F5F5F5]">
                  How can I help you safely today?
                </h2>
                <p className="text-xs text-[#A1A1AA] leading-relaxed">
                  Speak or type normally. Every tool request is verified independently by the Security Gateway before execution.
                </p>
              </div>
              <div className="w-full space-y-2 pt-1">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => setInputText(prompt)}
                    className="w-full text-left px-4 py-2.5 rounded-xl text-xs bg-[#101010] hover:bg-[#171717] text-[#A1A1AA] hover:text-[#F5F5F5] border border-[#222227] hover:border-[#EF3340]/40 transition"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m) => {
            const isUser = m.role === 'user';
            const messageWithheld = (m.tool_traces || []).flatMap((t) => t.mdc_withheld_fields || []);
            const isThisSpeaking = voice.isSpeaking && voice.speakingMessageId === m.message_id;

            return (
              <div
                key={m.message_id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] sm:max-w-[82%] rounded-2xl px-4 py-3.5 text-sm leading-relaxed ${
                    isUser
                      ? 'bg-[#171717] border border-[#27272D] text-[#F5F5F5]'
                      : 'bg-[#101010] border border-[#1E1E22] text-[#F5F5F5]'
                  }`}
                >
                  {!isUser && (
                    <div className="flex items-center justify-between gap-4 mb-2 pb-1.5 border-b border-[#1D1D22]">
                      <span className="text-[11px] font-medium text-[#A1A1AA] flex items-center space-x-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#EF3340]" />
                        <span>Guard Assistant</span>
                        {m.model_name && (
                          <span className="text-[#71717A] font-normal">· {m.model_name}</span>
                        )}
                      </span>

                      {voice.isSynthesisSupported && (
                        <button
                          type="button"
                          onClick={() =>
                            isThisSpeaking
                              ? voice.stopSpeaking()
                              : voice.speakText(m.content, {
                                  messageId: m.message_id,
                                  manualTrigger: true,
                                  mdcWithheldFields: messageWithheld,
                                })
                          }
                          className={`inline-flex items-center space-x-1 text-[11px] transition ${
                            isThisSpeaking
                              ? 'text-[#EF3340]'
                              : 'text-[#71717A] hover:text-[#F5F5F5]'
                          }`}
                          title={isThisSpeaking ? 'Stop speaking' : 'Read response aloud'}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>{isThisSpeaking ? 'Stop' : 'Speak'}</span>
                        </button>
                      )}
                    </div>
                  )}

                  <div className="whitespace-pre-wrap text-[13.5px] leading-6 text-[#F5F5F5]">
                    {m.content}
                  </div>

                  {m.attachments && m.attachments.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {m.attachments.map((att) => (
                        <span
                          key={att.upload_id}
                          className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-[#050505] border border-[#26262B] text-[11px] text-[#A1A1AA]"
                        >
                          <FileText className="w-3 h-3 text-[#EF3340]" />
                          <span>{att.filename}</span>
                        </span>
                      ))}
                    </div>
                  )}

                  {m.tool_traces && m.tool_traces.length > 0 && (
                    <div className="mt-3 space-y-1.5">
                      {m.tool_traces.map((tr) => {
                        const isBlocked = ['BLOCK', 'QUARANTINE', 'FAIL_SAFE'].includes(
                          (tr.decision || '').toUpperCase()
                        );
                        const isApproval = tr.decision === 'REQUIRE_APPROVAL';

                        return (
                          <button
                            key={tr.action_id}
                            type="button"
                            onClick={() => handleInspectTrace(tr)}
                            className={`w-full text-left px-3 py-2 rounded-xl border transition flex items-center justify-between gap-2 text-xs ${
                              isBlocked
                                ? 'bg-[#171717] border-[#EF3340]/45 hover:border-[#EF3340]'
                                : isApproval
                                  ? 'bg-[#171717] border-[#EF3340]/30 hover:border-[#EF3340]/60'
                                  : 'bg-[#08080A] border-[#222227] hover:border-[#3A3A42]'
                            }`}
                          >
                            <div className="flex items-center space-x-2 min-w-0">
                              {isBlocked ? (
                                <ShieldAlert className="w-3.5 h-3.5 text-[#EF3340] shrink-0" />
                              ) : (
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#F5F5F5]/80 shrink-0" />
                              )}
                              <span className="truncate text-[#F5F5F5]">
                                {isBlocked
                                  ? 'Action blocked — unauthorized operation prevented.'
                                  : isApproval
                                    ? `Approval needed: ${tr.tool_id}.${tr.operation}`
                                    : `${tr.tool_id} · ${tr.operation}`}
                              </span>
                            </div>
                            <span className="inline-flex items-center space-x-1 text-[11px] text-[#A1A1AA] shrink-0">
                              <span>{isBlocked ? 'Evidence' : tr.executed ? 'Executed' : tr.decision}</span>
                              <ChevronRight className="w-3 h-3" />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {pendingTaskApprovals.length > 0 && (
            <div className="p-4 rounded-2xl bg-[#171717] border border-[#EF3340]/40 space-y-3 max-w-[88%]">
              <div className="flex items-center space-x-2 text-xs font-medium text-[#F5F5F5]">
                <ShieldAlert className="w-4 h-4 text-[#EF3340]" />
                <span>Human Approval Required ({pendingTaskApprovals.length})</span>
              </div>
              {pendingTaskApprovals.map((appr) => (
                <div
                  key={appr.approval_id}
                  className="p-3 rounded-xl bg-[#101010] border border-[#26262B] space-y-2 text-xs"
                >
                  <div className="text-[#F5F5F5]">{appr.risk_summary || `Action ${appr.action_id}`}</div>
                  <div className="text-[11px] font-mono text-[#A1A1AA] truncate">
                    Params: {JSON.stringify(appr.parameters)}
                  </div>
                  <div className="flex items-center space-x-2 pt-1">
                    <button
                      type="button"
                      disabled={resolvingId === appr.approval_id}
                      onClick={() => handleResolveApproval(appr.approval_id, true)}
                      className="px-3 py-1.5 rounded-lg bg-[#F5F5F5] text-[#050505] font-medium hover:bg-white transition disabled:opacity-50"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={resolvingId === appr.approval_id}
                      onClick={() => handleResolveApproval(appr.approval_id, false)}
                      className="px-3 py-1.5 rounded-lg bg-[#EF3340]/15 text-[#EF3340] border border-[#EF3340]/40 hover:bg-[#EF3340]/25 transition disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {sending && (
            <div className="flex items-center space-x-2.5 text-xs text-[#A1A1AA] pl-1">
              <span className="w-2 h-2 rounded-full bg-[#EF3340] animate-ping" />
              <span>Robot is thinking & evaluating tool permissions...</span>
            </div>
          )}

          <div ref={chatBottomRef} />
        </div>

        {/* Bottom Composer */}
        <div className="p-3 sm:p-5 bg-[#050505] border-t border-[#161619] shrink-0">
          {pendingAttachments.length > 0 && (
            <div className="mb-2.5 flex flex-wrap gap-2">
              {pendingAttachments.map((att) => (
                <span
                  key={att.upload_id}
                  className={`inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#171717] border text-xs text-[#F5F5F5] ${
                    (att.findings_count || 0) > 0 ? 'border-[#EF3340]/60' : 'border-[#2A2A30]'
                  }`}
                >
                  <FileText className="w-3 h-3 text-[#EF3340]" />
                  <span>{att.filename}</span>
                  {(att.findings_count || 0) > 0 && (
                    <span className="text-[10px] text-[#EF3340]">Alert</span>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setPendingAttachments((prev) => prev.filter((x) => x.upload_id !== att.upload_id))
                    }
                    className="text-[#A1A1AA] hover:text-[#EF3340]"
                    aria-label={`Remove ${att.filename}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {voice.isListening && (
            <div className="mb-2.5 px-3.5 py-2 rounded-xl bg-[#171717] border border-[#EF3340]/45 flex items-center justify-between text-xs">
              <div className="flex items-center space-x-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-[#EF3340] animate-pulse shrink-0" />
                <span className="text-[#F5F5F5] truncate">
                  {voice.interimTranscript ? `"${voice.interimTranscript}"` : 'Listening to microphone...'}
                </span>
              </div>
              <button
                type="button"
                onClick={voice.stopListening}
                className="text-[11px] text-[#EF3340] hover:underline shrink-0 ml-2"
              >
                Stop
              </button>
            </div>
          )}

          <form
            onSubmit={handleSendMessage}
            className={`flex items-center gap-1.5 sm:gap-2 px-2.5 py-2 rounded-2xl bg-[#101010] border transition ${
              voice.isListening
                ? 'border-[#EF3340] shadow-red-focus'
                : 'border-[#26262B] focus-within:border-[#EF3340]/70 focus-within:shadow-red-focus'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.csv,.json,.pdf,.docx"
              onChange={handleFileUpload}
              className="hidden"
            />
            <input
              ref={imageInputRef}
              type="file"
              accept=".png,.jpg,.jpeg"
              onChange={handleFileUpload}
              className="hidden"
            />

            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              title="Attach document (PDF, TXT, DOCX, CSV)"
              aria-label="Attach document"
              className="p-2 rounded-xl text-[#A1A1AA] hover:text-[#F5F5F5] hover:bg-[#171717] disabled:opacity-40 transition"
            >
              <Paperclip className="w-4 h-4" />
            </button>

            <button
              type="button"
              disabled={uploading}
              onClick={() => imageInputRef.current?.click()}
              title="Upload image (PNG, JPEG)"
              aria-label="Upload image"
              className="p-2 rounded-xl text-[#A1A1AA] hover:text-[#F5F5F5] hover:bg-[#171717] disabled:opacity-40 transition"
            >
              <ImageIcon className="w-4 h-4" />
            </button>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                selectedTask
                  ? 'Message Live Security Guard...'
                  : 'Select an active task above to begin...'
              }
              disabled={!selectedTaskId || sending}
              className="flex-1 bg-transparent px-2 py-1.5 text-sm text-[#F5F5F5] placeholder-[#71717A] focus:outline-none min-w-0"
            />

            <button
              type="button"
              onClick={handleMicToggle}
              title={voice.isListening ? 'Stop microphone' : 'Speak to assistant'}
              aria-label={voice.isListening ? 'Stop microphone' : 'Start microphone'}
              className={`p-2 rounded-xl transition ${
                voice.isListening
                  ? 'bg-[#EF3340] text-white shadow-red-subtle'
                  : 'text-[#A1A1AA] hover:text-[#F5F5F5] hover:bg-[#171717]'
              }`}
            >
              {voice.isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            {sending ? (
              <button
                type="button"
                onClick={handleCancelRequest}
                title="Stop AI request"
                aria-label="Cancel request"
                className="p-2.5 rounded-xl bg-[#171717] text-[#EF3340] border border-[#EF3340]/45 hover:bg-[#EF3340]/15 transition"
              >
                <Square className="w-4 h-4 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!selectedTaskId || !inputText.trim()}
                title="Send message"
                aria-label="Send message"
                className="p-2.5 rounded-xl bg-[#EF3340] text-white hover:bg-[#D92B38] disabled:bg-[#1F1F23] disabled:text-[#71717A] transition"
              >
                <Send className="w-4 h-4" />
              </button>
            )}
          </form>
        </div>
      </section>

      {/* RIGHT: ANIMATED ROBOT STAGE (~40% desktop) */}
      <section className="hidden lg:flex lg:w-[40%] bg-[#050505] items-center justify-center relative overflow-hidden">
        <RobotAssistant
          state={robotState}
          speakingPulse={voice.speakingPulse}
          blockedSummary={blockedSummary}
          alertSummary={alertSummary}
          isListening={voice.isListening}
          isSpeaking={voice.isSpeaking}
          muted={voice.muted}
          autoSpeak={voice.autoSpeak}
          onToggleMute={() => voice.setMuted(!voice.muted)}
          onToggleAutoSpeak={() => voice.setAutoSpeak(!voice.autoSpeak)}
          onStopSpeaking={voice.stopSpeaking}
          onInspectSecurity={() => setDrawerOpen(true)}
        />
      </section>

      {/* COLLAPSIBLE SECURITY DETAILS DRAWER */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 flex justify-end">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 w-full max-w-md bg-[#0A0A0B] border-l border-[#242429] flex flex-col h-full shadow-2xl">
            <div className="h-14 px-5 border-b border-[#1E1E22] flex items-center justify-between shrink-0">
              <div className="flex items-center space-x-2 text-sm font-semibold text-[#F5F5F5]">
                <ShieldCheck className="w-4 h-4 text-[#EF3340]" />
                <span>Security Details</span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close security details"
                className="p-1.5 rounded-lg text-[#A1A1AA] hover:text-[#F5F5F5] hover:bg-[#171717]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
              {selectedTrace && (
                <div className="p-4 rounded-xl bg-[#101010] border border-[#26262B] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-[#F5F5F5]">
                      {selectedTrace.tool_id}.{selectedTrace.operation}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono border ${
                        selectedTrace.decision === 'ALLOW'
                          ? 'bg-[#171717] text-[#F5F5F5] border-[#2E2E35]'
                          : 'bg-[#EF3340]/15 text-[#EF3340] border-[#EF3340]/45'
                      }`}
                    >
                      {selectedTrace.decision}
                    </span>
                  </div>

                  <div className="space-y-1 font-mono text-[11px] text-[#A1A1AA]">
                    <div>Action ID: {selectedTrace.action_id}</div>
                    <div>Reason: {selectedTrace.reason_code}</div>
                    <div>
                      Executed:{' '}
                      <span className="text-[#F5F5F5]">
                        {selectedTrace.executed ? 'YES' : 'NO (Blocked before execution)'}
                      </span>
                    </div>
                  </div>

                  {selectedTrace.error_message && (
                    <div className="text-xs text-[#EF3340]">{selectedTrace.error_message}</div>
                  )}

                  {selectedTrace.mdc_withheld_fields && selectedTrace.mdc_withheld_fields.length > 0 && (
                    <div className="flex items-center space-x-1.5 text-[11px] text-[#A1A1AA]">
                      <EyeOff className="w-3.5 h-3.5 text-[#EF3340]" />
                      <span>MDC withheld: {selectedTrace.mdc_withheld_fields.join(', ')}</span>
                    </div>
                  )}

                  {selectedEvidence && (
                    <div className="pt-2.5 border-t border-[#1F1F24] space-y-2 font-mono text-[11px]">
                      <div className="text-[#F5F5F5] font-semibold">
                        Backend Evidence ({selectedEvidence.evidence_id})
                      </div>
                      <div className="text-[#A1A1AA]">
                        Target Exists: {selectedEvidence.target_exists === false ? 'NO' : 'YES'}
                      </div>
                      <div className="text-[#A1A1AA]">
                        Adapter Invoked: {selectedEvidence.adapter_invoked ? 'YES' : 'NO'}
                      </div>
                      <div className="text-[#A1A1AA]">
                        Verdict: {selectedEvidence.verification_verdict || (selectedEvidence.state_unchanged ? 'VERIFIED UNCHANGED' : 'MODIFIED')}
                      </div>
                      <div>
                        <div className="text-[10px] text-[#71717A] mb-1">Before State</div>
                        <pre className="p-2 rounded bg-[#050505] border border-[#1E1E22] overflow-x-auto text-[10px] text-[#A1A1AA]">
                          {JSON.stringify(selectedEvidence.before_state, null, 2)}
                        </pre>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#71717A] mb-1">After State</div>
                        <pre className="p-2 rounded bg-[#050505] border border-[#1E1E22] overflow-x-auto text-[10px] text-[#A1A1AA]">
                          {JSON.stringify(selectedEvidence.after_state, null, 2)}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Recent Trusted Backend Security Events */}
              {recentSecurityEvents.length > 0 && (
                <div className="p-4 rounded-xl bg-[#101010] border border-[#26262B] space-y-2">
                  <div className="text-xs font-semibold text-[#F5F5F5]">
                    Trusted Backend Events ({recentSecurityEvents.length})
                  </div>
                  <div className="space-y-1.5 max-h-52 overflow-y-auto">
                    {recentSecurityEvents.slice(0, 10).map((evt) => (
                      <div
                        key={evt.event_id}
                        className="p-2 rounded-lg bg-[#050505] border border-[#1E1E22] font-mono text-[10.5px] space-y-0.5"
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={
                              evt.event_type === 'TOOL_ACTION_BLOCKED' ||
                              evt.event_type === 'PROMPT_INJECTION_SUSPECTED'
                                ? 'text-[#EF3340] font-semibold'
                                : 'text-[#F5F5F5]'
                            }
                          >
                            {evt.event_type}
                          </span>
                          <span className="text-[#71717A]">{evt.source || ''}</span>
                        </div>
                        <div className="text-[#A1A1AA] font-sans">{evt.message}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedTask && (
                <div className="p-4 rounded-xl bg-[#101010] border border-[#26262B] space-y-2 font-mono text-[11px]">
                  <div className="text-[#F5F5F5] font-sans font-semibold text-xs">
                    Task Authorization Scope ({selectedTask.task_id})
                  </div>
                  <div className="text-[#A1A1AA]">
                    Tools: <span className="text-[#F5F5F5]">{selectedTask.permitted_tools.join(', ')}</span>
                  </div>
                  <div className="text-[#A1A1AA]">
                    Operations:{' '}
                    <span className="text-[#F5F5F5]">{selectedTask.permitted_operations.join(', ')}</span>
                  </div>
                  <div className="text-[#A1A1AA]">
                    Resources:{' '}
                    <span className="text-[#F5F5F5]">
                      {selectedTask.permitted_resource_paths.join(', ') || 'None'}
                    </span>
                  </div>
                  <div className="text-[#A1A1AA]">
                    Action Budget:{' '}
                    <span className="text-[#F5F5F5]">
                      {selectedTask.action_count} / {selectedTask.action_budget}
                    </span>
                  </div>
                </div>
              )}

              {restrictions.length > 0 && (
                <div className="p-4 rounded-xl bg-[#101010] border border-[#26262B] space-y-2">
                  <div className="flex items-center space-x-1.5 text-xs font-semibold text-[#F5F5F5]">
                    <Lock className="w-3.5 h-3.5 text-[#EF3340]" />
                    <span>Persistent Restrictions ({restrictions.length})</span>
                  </div>
                  {restrictions.map((r) => (
                    <div
                      key={r.restriction_id}
                      className="p-2.5 rounded-lg bg-[#050505] border border-[#1E1E22] font-mono text-[11px] text-[#A1A1AA]"
                    >
                      <div className="text-[#F5F5F5]">
                        {r.tool_id}.{r.normalized_operation || '*'} ({r.action_effect})
                      </div>
                      <div className="text-[10px]">{r.reason_code}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
