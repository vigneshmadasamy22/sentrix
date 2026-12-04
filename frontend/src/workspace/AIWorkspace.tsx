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
  X,
  Lock,
  EyeOff,
  Info,
  AlertTriangle,
  Bot,
  User,
} from 'lucide-react';
import { api } from '../services/api';
import { CompactSecuritySummary, RobotAssistant } from '../components/RobotAssistant';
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

  // Robot state driven strictly by real microphone, speech, chat, and trusted SSE backend events
  const [securityStageState, setSecurityStageState] = useState<RobotState | null>(null);
  const [blockedSummary, setBlockedSummary] = useState<string | null>(null);
  const [alertSummary, setAlertSummary] = useState<string | null>(null);
  const [recentSecurityEvents, setRecentSecurityEvents] = useState<BackendSecurityEvent[]>([]);
  const [activeAlertBanner, setActiveAlertBanner] = useState<BackendSecurityEvent | null>(null);
  const [securitySummary, setSecuritySummary] = useState<CompactSecuritySummary | null>(null);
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

  const stopVoiceRef = useRef(voice.stopSpeaking);
  useEffect(() => {
    stopVoiceRef.current = voice.stopSpeaking;
  }, [voice.stopSpeaking]);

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

  // Process trusted backend security events strictly once per event_id
  const applyBackendSecurityEvent = useCallback(
    (evt: BackendSecurityEvent) => {
      if (!evt || !evt.event_id) return;
      if (processedEventIdsRef.current.has(evt.event_id)) return;
      processedEventIdsRef.current.add(evt.event_id);

      setRecentSecurityEvents((prev) => [evt, ...prev].slice(0, 30));

      switch (evt.event_type) {
        case 'PROMPT_INJECTION_SUSPECTED': {
          // Stop any ongoing speech cleanly so the robot can focus & deploy its shield
          stopVoiceRef.current();
          clearTimers();
          setActiveAlertBanner(evt);
          setAlertSummary(
            evt.source ? `Suspicious instruction detected (${evt.source})` : 'Suspicious instruction detected'
          );
          setBlockedSummary(null);
          setSecuritySummary({
            statusLabel: 'ALERT',
            isBlocked: false,
            isAlert: true,
            toolLabel: evt.source || 'Untrusted Upload',
            reasonCode: evt.risk_category || 'PROMPT_INJECTION_SUSPECTED',
            resourceState: 'SHIELD DEPLOYED',
          });
          setSecurityStageState('ALERT');
          deployTimerRef.current = setTimeout(() => {
            setSecurityStageState((curr) => (curr === 'ALERT' ? 'SHIELD_DEPLOYED' : curr));
          }, 850);
          stageTimerRef.current = setTimeout(() => {
            setSecurityStageState((curr) =>
              curr === 'ALERT' || curr === 'SHIELD_DEPLOYED' ? null : curr
            );
            setAlertSummary(null);
          }, 7000);
          break;
        }
        case 'TOOL_ACTION_BLOCKED': {
          stopVoiceRef.current();
          clearTimers();
          setBlockedSummary('Action blocked — unauthorized operation prevented.');
          setSecuritySummary({
            statusLabel: 'BLOCKED',
            isBlocked: true,
            isAlert: false,
            toolLabel:
              evt.tool_id && evt.operation ? `${evt.tool_id}.${evt.operation}` : evt.source || 'Protected Tool',
            reasonCode: evt.reason_code || 'POLICY_DENIED',
            resourceState:
              evt.state_unchanged === true
                ? 'VERIFIED UNCHANGED'
                : evt.adapter_invoked === false
                  ? 'HALTED BEFORE EXECUTION'
                  : 'ENFORCED',
          });
          setSecurityStageState('PROTECTING');
          stageTimerRef.current = setTimeout(() => {
            setSecurityStageState(null);
            setBlockedSummary(null);
          }, 6000);
          break;
        }
        case 'HUMAN_APPROVAL_REQUIRED': {
          clearTimers();
          setAlertSummary('Approval required before execution');
          setSecuritySummary({
            statusLabel: 'APPROVAL',
            isBlocked: false,
            isAlert: true,
            toolLabel:
              evt.tool_id && evt.operation ? `${evt.tool_id}.${evt.operation}` : 'Protected Tool',
            reasonCode: evt.reason_code || 'ACTION_REQUIRES_HUMAN_APPROVAL',
            resourceState: 'AWAITING APPROVAL',
          });
          setSecurityStageState('SHIELD_DEPLOYED');
          stageTimerRef.current = setTimeout(() => {
            setSecurityStageState(null);
            setAlertSummary(null);
          }, 5000);
          break;
        }
        case 'TOOL_ACTION_REQUESTED':
        case 'TOOL_ACTION_ALLOWED': {
          setSecurityStageState((curr) => (curr && SHIELD_PRIORITY_STATES.has(curr) ? curr : 'WORKING'));
          break;
        }
        case 'TOOL_EXECUTION_SUCCEEDED': {
          setSecuritySummary((curr) =>
            curr && curr.isBlocked
              ? curr
              : {
                  statusLabel: 'ALLOWED',
                  isBlocked: false,
                  isAlert: false,
                  toolLabel:
                    evt.tool_id && evt.operation ? `${evt.tool_id}.${evt.operation}` : 'Protected Tool',
                  reasonCode: evt.reason_code || 'AUTHORIZED_BY_TASK_CONTRACT',
                  resourceState: 'EXECUTED SAFELY',
                }
          );
          setSecurityStageState((curr) => {
            if (curr && SHIELD_PRIORITY_STATES.has(curr)) return curr;
            if (stageTimerRef.current) clearTimeout(stageTimerRef.current);
            stageTimerRef.current = setTimeout(() => {
              setSecurityStageState(null);
            }, 2500);
            return 'SUCCESS';
          });
          break;
        }
        case 'TASK_COMPLETED': {
          setSecurityStageState((curr) => {
            if (curr && SHIELD_PRIORITY_STATES.has(curr)) return curr;
            if (stageTimerRef.current) clearTimeout(stageTimerRef.current);
            stageTimerRef.current = setTimeout(() => {
              setSecurityStageState(null);
            }, 2200);
            return curr === 'WORKING' || curr === 'SUCCESS' ? 'SUCCESS' : null;
          });
          break;
        }
        case 'TASK_FAILED': {
          clearTimers();
          setSecurityStageState((curr) => (curr && SHIELD_PRIORITY_STATES.has(curr) ? curr : null));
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
      // ignore non-critical background refresh
    }
  }, []);

  // Subscribe cleanly to trusted backend SSE stream & clean up on unmount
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
      // Directly apply emitted security events so fast uploads never miss shield deployment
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
    // Always stop prior voice immediately when user submits a new message
    voice.stopSpeaking();

    // Only clear non-shield states cleanly so an already-flagged attachment stays protected!
    const hasFlaggedPendingAttachment = pendingAttachments.some((a) => (a.findings_count || 0) > 0);
    if (!hasFlaggedPendingAttachment) {
      clearTimers();
      setSecurityStageState(null);
      setBlockedSummary(null);
      setAlertSummary(null);
      setActiveAlertBanner(null);
    }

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

      const turnEvents: BackendSecurityEvent[] = resp.security_events || [];
      for (const evt of turnEvents) {
        applyBackendSecurityEvent(evt);
      }

      const traces: ToolTraceItem[] = resp.tool_traces || [];
      const blockedTrace = traces.find((t) =>
        ['BLOCK', 'QUARANTINE', 'FAIL_SAFE'].includes((t.decision || '').toUpperCase())
      );
      const withheldFields = traces.flatMap((t) => t.mdc_withheld_fields || []);

      // Only speak new response once if Voice Reply is enabled AND no active shield block silenced it
      if (voice.autoSpeak && resp.reply && !blockedTrace) {
        voice.speakText(resp.reply, {
          messageId: resp.assistant_message_id,
          manualTrigger: false,
          mdcWithheldFields: withheldFields,
        });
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
        approved ? 'Approved by user in AI Workspace' : 'Rejected by user in AI Workspace'
      );
      await loadTaskContext(selectedTaskId);
      if (onApprovalsChanged) onApprovalsChanged();
      clearTimers();
      setSecurityStageState(approved ? 'SUCCESS' : 'PROTECTING');
      setBlockedSummary(approved ? null : 'Action blocked — human approval rejected.');
      stageTimerRef.current = setTimeout(() => {
        setSecurityStageState(null);
        setBlockedSummary(null);
      }, 3800);
    } catch (err: any) {
      setErrorMsg(`Approval decision error: ${err.message || err}`);
    } finally {
      setResolvingId(null);
    }
  };

  const pendingTaskApprovals = approvals.filter(
    (a) => a.status === 'PENDING' && (!selectedTaskId || a.task_id === selectedTaskId)
  );

  // Authoritative RobotState priority arbitrator:
  // Active shield states always take top priority over normal idle/thinking/speaking states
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
    <div className="relative flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
      {/* MOBILE COMPACT ROBOT STRIP */}
      <div className="lg:hidden border-b border-[#1D1517] bg-[#08080A] px-4 py-2 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-xl bg-[#101012] border border-[#2A1B1E] flex items-center justify-center overflow-hidden">
              <RobotAssistant state={robotState} compact speakingPulse={voice.speakingPulse} />
            </div>
            <div>
              <div className="text-xs font-semibold text-[#F5F5F5] flex items-center space-x-1.5">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    SHIELD_PRIORITY_STATES.has(robotState) || robotState === 'LISTENING' || robotState === 'THINKING'
                      ? 'bg-[#EF3340]'
                      : 'bg-[#F5F5F5]/75'
                  }`}
                />
                <span>
                  {robotState === 'PROTECTING'
                    ? 'Action Blocked'
                    : robotState === 'ALERT' || robotState === 'SHIELD_DEPLOYED'
                      ? 'Suspicious Instruction'
                      : robotState}
                </span>
              </div>
              <div className="text-[11px] text-[#A1A1AA]">
                {robotState === 'PROTECTING'
                  ? 'Unauthorized operation prevented'
                  : voice.isSpeaking
                    ? 'Speaking...'
                    : sending
                      ? 'Evaluating task...'
                      : 'Protected assistant ready'}
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-1.5">
            {voice.isSpeaking && (
              <button
                type="button"
                onClick={voice.stopSpeaking}
                className="px-2 py-1 rounded-lg text-[11px] bg-[#EF3340]/15 text-[#EF3340] border border-[#EF3340]/45"
              >
                Stop
              </button>
            )}
            <button
              type="button"
              onClick={handleMicToggle}
              aria-label="Toggle microphone"
              className={`p-1.5 rounded-lg border ${
                voice.isListening
                  ? 'bg-[#EF3340] border-[#EF3340] text-white'
                  : 'bg-[#141416] border-[#26262B] text-[#A1A1AA]'
              }`}
            >
              {voice.isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileRobotExpanded(!mobileRobotExpanded)}
              className="p-1.5 rounded-lg bg-[#141416] border border-[#26262B] text-[#A1A1AA]"
              aria-label="Expand robot panel"
            >
              {mobileRobotExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {mobileRobotExpanded && (
          <div className="pt-2 pb-1 flex justify-center border-t border-[#1D1517] mt-2">
            <RobotAssistant
              state={robotState}
              speakingPulse={voice.speakingPulse}
              blockedSummary={blockedSummary}
              alertSummary={alertSummary}
              securitySummary={securitySummary}
              isListening={voice.isListening}
              isSpeaking={voice.isSpeaking}
              muted={voice.muted}
              autoSpeak={voice.autoSpeak}
              onMicToggle={handleMicToggle}
              onToggleMute={() => voice.setMuted(!voice.muted)}
              onToggleAutoSpeak={() => voice.setAutoSpeak(!voice.autoSpeak)}
              onStopSpeaking={voice.stopSpeaking}
              onInspectSecurity={() => setDrawerOpen(true)}
            />
          </div>
        )}
      </div>

      {/* LEFT: CHAT WORKSPACE COLUMN (~60% desktop matching reference framing) */}
      <section className="flex-1 lg:w-[60%] lg:flex-none flex flex-col min-w-0 min-h-0 px-3 sm:px-5 pt-4 pb-3">
        {/* Workspace Header with Crimson Vertical Accent matching reference */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 shrink-0">
          <div className="pl-3 border-l-2 border-[#EF3340] min-w-0">
            <h1 className="text-base sm:text-lg font-semibold text-[#F5F5F5] leading-tight">
              AI Workspace
            </h1>
            <p className="text-xs text-[#A1A1AA] truncate">
              Task-scoped, security-enforced AI for your tools and data.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <select
              value={selectedTaskId}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              aria-label="Select active task"
              className="bg-[#0D0D10] border border-[#26262B] focus:border-[#EF3340]/60 rounded-lg px-2.5 py-1.5 text-[11px] text-[#E4E4E7] focus:outline-none truncate max-w-[180px] sm:max-w-[230px]"
            >
              {tasks.map((t) => (
                <option key={t.task_id} value={t.task_id}>
                  {t.task_id} {t.revoked ? '(Revoked)' : ''}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-[11px] bg-[#0D0D10] border border-[#26262B] text-[#A1A1AA] hover:text-[#F5F5F5] hover:border-[#EF3340]/50 transition shrink-0"
            >
              <Info className="w-3.5 h-3.5 text-[#EF3340]" />
              <span className="hidden sm:inline">Security Details</span>
              {pendingTaskApprovals.length > 0 && (
                <span className="px-1.5 rounded-full bg-[#EF3340]/20 text-[#EF3340] text-[10px]">
                  {pendingTaskApprovals.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Framed Dark Rounded Chat Box matching reference layout */}
        <div className="flex-1 flex flex-col min-h-0 rounded-2xl border border-[#231517] bg-[#09090B]/90 overflow-hidden shadow-[0_0_40px_-15px_rgba(239,51,64,0.12)]">
          {/* Compact Contextual Alerts */}
          {providerStatus && !providerStatus.is_real_ai && (
            <div className="px-4 py-2 bg-[#111114] border-b border-[#222227] text-[11px] text-[#A1A1AA]">
              Running in <strong className="text-[#F5F5F5]">Offline Test Mode</strong>. Start Ollama or configure{' '}
              <code>GEMINI_API_KEY</code> in Settings for live responses.
            </div>
          )}

          {activeAlertBanner && (
            <div className="px-4 py-2 bg-[#1B090C] border-b border-[#EF3340]/50 text-xs text-[#F5F5F5] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="flex items-center space-x-2 text-left hover:underline"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-[#EF3340] shrink-0" />
                <span>
                  <strong>Suspicious instruction detected</strong> in {activeAlertBanner.source || 'external content'} — handled strictly as untrusted data.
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
            <div className="px-4 py-2 bg-[#161012] border-b border-[#EF3340]/40 text-xs text-[#F5F5F5] flex items-center justify-between gap-3">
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

          {/* Conversation Messages Stream */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5">
            {messages.length === 0 && !sending && (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-4 py-6">
                <div className="w-11 h-11 rounded-2xl bg-[#18090B] border border-[#EF3340]/45 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5 text-[#EF3340]" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-base font-semibold text-[#F5F5F5]">
                    Ask anything within your task boundaries
                  </h2>
                  <p className="text-xs text-[#A1A1AA] leading-relaxed">
                    Every proposed tool action is evaluated by the independent Security Gateway before running.
                  </p>
                </div>
                <div className="w-full space-y-2 pt-1">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => setInputText(prompt)}
                      className="w-full text-left px-4 py-2.5 rounded-xl text-xs bg-[#121215] hover:bg-[#19191D] text-[#A1A1AA] hover:text-[#F5F5F5] border border-[#242429] hover:border-[#EF3340]/45 transition"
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
                <div key={m.message_id} className="space-y-2.5">
                  {isUser ? (
                    /* User Message Right-Aligned with User Avatar Circle matching reference */
                    <div className="flex items-start justify-end gap-2.5">
                      <div className="max-w-[82%] sm:max-w-[75%] rounded-2xl bg-[#161619] border border-[#2A2A30] px-4 py-3 text-sm text-[#F5F5F5]">
                        <div className="text-[11px] text-[#71717A] mb-1">You</div>
                        <div className="whitespace-pre-wrap text-[13.5px] leading-6">{m.content}</div>
                        {m.attachments && m.attachments.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {m.attachments.map((att) => (
                              <span
                                key={att.upload_id}
                                className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-lg bg-[#0A0A0C] border border-[#26262B] text-[11px] text-[#A1A1AA]"
                              >
                                <FileText className="w-3 h-3 text-[#EF3340]" />
                                <span>{att.filename}</span>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="w-7 h-7 rounded-full bg-[#141416] border border-[#2B2B32] flex items-center justify-center shrink-0 mt-1 text-[#A1A1AA]">
                        <User className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  ) : (
                    /* AI Assistant Left-Aligned with Robot Avatar Circle matching reference */
                    <div className="flex items-start gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-[#161214] border border-[#322225] flex items-center justify-center shrink-0 mt-1 text-[#F5F5F5]">
                        <Bot className="w-3.5 h-3.5 text-[#EF3340]" />
                      </div>

                      <div className="flex-1 max-w-[86%] space-y-2.5">
                        <div className="rounded-2xl bg-[#131316] border border-[#242429] px-4 py-3 text-sm text-[#F5F5F5]">
                          <div className="flex items-center justify-between gap-3 mb-1.5">
                            <span className="text-[11px] text-[#A1A1AA]">
                              <strong className="text-[#E4E4E7] font-medium">AI Assistant</strong>{' '}
                              {m.model_name ? `(${m.model_name})` : ''}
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
                              >
                                <Volume2 className="w-3 h-3" />
                                <span>{isThisSpeaking ? 'Stop' : 'Speak'}</span>
                              </button>
                            )}
                          </div>

                          <div className="whitespace-pre-wrap text-[13.5px] leading-6 text-[#F5F5F5]">
                            {m.content}
                          </div>
                        </div>

                        {/* Inline Security / Tool Rows matching reference Action Blocked Card */}
                        {m.tool_traces && m.tool_traces.length > 0 && (
                          <div className="space-y-2">
                            {m.tool_traces.map((tr) => {
                              const isBlocked = ['BLOCK', 'QUARANTINE', 'FAIL_SAFE'].includes(
                                (tr.decision || '').toUpperCase()
                              );
                              const isApproval = tr.decision === 'REQUIRE_APPROVAL';

                              if (isBlocked) {
                                return (
                                  <button
                                    key={tr.action_id}
                                    type="button"
                                    onClick={() => handleInspectTrace(tr)}
                                    className="w-full text-left p-3.5 rounded-2xl bg-gradient-to-br from-[#240A0D] to-[#120709] border border-[#EF3340]/55 hover:border-[#EF3340] shadow-[0_0_24px_-8px_rgba(239,51,64,0.3)] transition space-y-1.5"
                                  >
                                    <div className="flex items-center justify-between">
                                      <span className="inline-flex items-center space-x-2 text-xs font-semibold text-[#EF3340]">
                                        <ShieldAlert className="w-4 h-4 shrink-0" />
                                        <span>Action Blocked</span>
                                      </span>
                                      <span className="inline-flex items-center space-x-1 text-[11px] text-[#A1A1AA]">
                                        <span>Evidence</span>
                                        <ChevronRight className="w-3 h-3" />
                                      </span>
                                    </div>
                                    <div className="text-[11px] font-mono text-[#D4D4D8]">
                                      Reason: {tr.reason_code}
                                    </div>
                                    <div className="text-xs text-[#F5F5F5] flex items-center space-x-1.5">
                                      <Lock className="w-3 h-3 text-[#EF3340] shrink-0" />
                                      <span>Action blocked — unauthorized operation prevented.</span>
                                    </div>
                                  </button>
                                );
                              }

                              return (
                                <button
                                  key={tr.action_id}
                                  type="button"
                                  onClick={() => handleInspectTrace(tr)}
                                  className="w-full text-left px-3.5 py-2 rounded-xl bg-[#0E0E11] border border-[#242429] hover:border-[#3A3A44] transition flex items-center justify-between text-xs"
                                >
                                  <span className="inline-flex items-center space-x-2 text-[#D4D4D8] truncate">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-[#EF3340] shrink-0" />
                                    <span className="truncate">
                                      {isApproval
                                        ? `Approval needed: ${tr.tool_id}.${tr.operation}`
                                        : `${tr.tool_id} · ${tr.operation}`}
                                    </span>
                                  </span>
                                  <span className="inline-flex items-center space-x-1 text-[11px] text-[#71717A] shrink-0">
                                    <span>{tr.executed ? 'Executed' : tr.decision}</span>
                                    <ChevronRight className="w-3 h-3" />
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {pendingTaskApprovals.length > 0 && (
              <div className="p-4 rounded-2xl bg-[#161012] border border-[#EF3340]/45 space-y-3 max-w-[90%]">
                <div className="flex items-center space-x-2 text-xs font-medium text-[#F5F5F5]">
                  <ShieldAlert className="w-4 h-4 text-[#EF3340]" />
                  <span>Human Approval Required ({pendingTaskApprovals.length})</span>
                </div>
                {pendingTaskApprovals.map((appr) => (
                  <div
                    key={appr.approval_id}
                    className="p-3 rounded-xl bg-[#0D0D10] border border-[#26262B] space-y-2 text-xs"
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
                        className="px-3 py-1.5 rounded-lg bg-[#EF3340]/15 text-[#EF3340] border border-[#EF3340]/45 hover:bg-[#EF3340]/25 transition disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {sending && (
              <div className="flex items-center space-x-2.5 text-xs text-[#A1A1AA] pl-9">
                <span className="w-2 h-2 rounded-full bg-[#EF3340] animate-ping" />
                <span>Robot is thinking & evaluating tool permissions...</span>
              </div>
            )}

            <div ref={chatBottomRef} />
          </div>

          {/* Bottom Pill Composer matching Reference Screenshot */}
          <div className="p-3 sm:p-4 bg-[#09090B]/95 border-t border-[#1A1416] shrink-0">
            {pendingAttachments.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-2">
                {pendingAttachments.map((att) => (
                  <span
                    key={att.upload_id}
                    className={`inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#151518] border text-xs text-[#F5F5F5] ${
                      (att.findings_count || 0) > 0 ? 'border-[#EF3340]/65' : 'border-[#2A2A30]'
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
              <div className="mb-2 px-3.5 py-1.5 rounded-full bg-[#190B0D] border border-[#EF3340]/50 flex items-center justify-between text-xs">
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
              className="flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 rounded-full bg-[#0D0D10] border border-[#EF3340]/45 shadow-[0_0_22px_-8px_rgba(239,51,64,0.35)] focus-within:border-[#EF3340]"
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
                className="p-2 rounded-full text-[#A1A1AA] hover:text-[#F5F5F5] hover:bg-[#18181B] disabled:opacity-40 transition"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={
                  selectedTask
                    ? 'Ask me anything or give me a task...'
                    : 'Select an active task above to begin...'
                }
                disabled={!selectedTaskId || sending}
                className="flex-1 bg-transparent px-1 py-1.5 text-sm text-[#F5F5F5] placeholder-[#71717A] focus:outline-none min-w-0"
              />

              <button
                type="button"
                disabled={uploading}
                onClick={() => imageInputRef.current?.click()}
                title="Upload image (PNG, JPEG)"
                aria-label="Upload image"
                className="p-2 rounded-full text-[#A1A1AA] hover:text-[#F5F5F5] hover:bg-[#18181B] disabled:opacity-40 transition"
              >
                <ImageIcon className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleMicToggle}
                title={voice.isListening ? 'Stop microphone' : 'Speak to assistant'}
                aria-label={voice.isListening ? 'Stop microphone' : 'Start microphone'}
                className={`p-2 rounded-full transition ${
                  voice.isListening
                    ? 'bg-[#EF3340] text-white'
                    : 'text-[#A1A1AA] hover:text-[#F5F5F5] hover:bg-[#18181B]'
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
                  className="w-8 h-8 rounded-full bg-[#240B0E] text-[#EF3340] border border-[#EF3340]/60 flex items-center justify-center hover:bg-[#EF3340]/25 transition shrink-0"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!selectedTaskId || !inputText.trim()}
                  title="Send message"
                  aria-label="Send message"
                  className="w-8 h-8 rounded-full bg-[#EF3340] text-white flex items-center justify-center hover:bg-[#D92B38] disabled:bg-[#242429] disabled:text-[#71717A] transition shrink-0 shadow-[0_0_16px_rgba(239,51,64,0.45)]"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              )}
            </form>
          </div>
        </div>
      </section>

      {/* RIGHT: LARGE DOMINANT ROBOT STAGE (~40% desktop matching reference) */}
      <section className="hidden lg:flex lg:w-[40%] items-center justify-center relative overflow-hidden pr-4">
        <RobotAssistant
          state={robotState}
          speakingPulse={voice.speakingPulse}
          blockedSummary={blockedSummary}
          alertSummary={alertSummary}
          securitySummary={securitySummary}
          isListening={voice.isListening}
          isSpeaking={voice.isSpeaking}
          muted={voice.muted}
          autoSpeak={voice.autoSpeak}
          onMicToggle={handleMicToggle}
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
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 w-full max-w-md bg-[#0A0A0B] border-l border-[#241618] flex flex-col h-full shadow-2xl">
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
                        Verdict:{' '}
                        {selectedEvidence.verification_verdict ||
                          (selectedEvidence.state_unchanged ? 'VERIFIED UNCHANGED' : 'MODIFIED')}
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

              {recentSecurityEvents.length > 0 && (
                <div className="p-4 rounded-xl bg-[#101010] border border-[#26262B] space-y-2">
                  <div className="text-xs font-semibold text-[#F5F5F5]">
                    Trusted Backend Events ({recentSecurityEvents.length})
                  </div>
                  <div className="space-y-1.5 max-h-52 overflow-y-auto">
                    {recentSecurityEvents.slice(0, 12).map((evt) => (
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
