import React, { useEffect, useRef, useState } from 'react';
import {
  Send,
  Paperclip,
  Image as ImageIcon,
  ShieldCheck,
  ShieldAlert,
  Clock,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  XCircle,
  FileText,
  Loader2,
  AlertTriangle,
  EyeOff,
  Layers,
} from 'lucide-react';
import { api } from '../services/api';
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

  // Contextual Security Drawer state
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [selectedTrace, setSelectedTrace] = useState<ToolTraceItem | null>(null);
  const [selectedEvidence, setSelectedEvidence] = useState<SIPEvidence | null>(null);
  const [restrictions, setRestrictions] = useState<PersistentRestriction[]>([]);
  const [approvals, setApprovals] = useState<HumanApproval[]>([]);
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const selectedTask = tasks.find((t) => t.task_id === selectedTaskId) || null;

  useEffect(() => {
    loadInitial();
  }, [sessionId]);

  useEffect(() => {
    if (selectedTaskId) {
      loadTaskContext(selectedTaskId);
    }
  }, [selectedTaskId]);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const loadInitial = async () => {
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
      setErrorMsg(e.message || 'Failed to load workspace data from backend.');
    }
  };

  const loadTaskContext = async (taskId: string) => {
    try {
      const [restList, apprList] = await Promise.all([
        api.getTaskRestrictions(taskId),
        api.getApprovals(),
      ]);
      setRestrictions(restList);
      setApprovals(apprList);
    } catch {
      // ignore background refresh error
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setUploading(true);
    try {
      const uploaded = await api.uploadFile(file, sessionId, selectedTaskId || undefined);
      setPendingAttachments((prev) => [...prev, uploaded]);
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

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim() || !selectedTaskId || sending) return;

    setErrorMsg(null);
    setSending(true);
    const msgToSend = inputText.trim();
    const attIds = pendingAttachments.map((a) => a.upload_id);

    try {
      const resp = await api.sendChatMessage({
        session_id: sessionId,
        task_id: selectedTaskId,
        message: msgToSend,
        attachment_ids: attIds,
      });

      setInputText('');
      setPendingAttachments([]);
      const updatedHist = await api.getChatHistory(sessionId);
      setMessages(updatedHist);
      await loadTaskContext(selectedTaskId);
      if (onApprovalsChanged) onApprovalsChanged();

      if (resp.tool_traces && resp.tool_traces.length > 0) {
        const lastTrace = resp.tool_traces[resp.tool_traces.length - 1];
        await handleInspectTrace(lastTrace);
      }
    } catch (err: any) {
      setErrorMsg(`Chat execution failed: ${err.message || err}`);
    } finally {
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
        approved ? 'Approved by authorized operator in AI Workspace' : 'Rejected by operator in AI Workspace'
      );
      await loadTaskContext(selectedTaskId);
      if (onApprovalsChanged) onApprovalsChanged();
    } catch (err: any) {
      setErrorMsg(`Approval resolution error: ${err.message || err}`);
    } finally {
      setResolvingId(null);
    }
  };

  const decisionBadgeStyle = (dec: string) => {
    const d = (dec || '').toUpperCase();
    if (d === 'ALLOW') return 'bg-[rgba(0,212,166,0.14)] text-[#00D4A6] border-[rgba(0,212,166,0.35)]';
    if (d === 'REQUIRE_APPROVAL') return 'bg-[rgba(255,176,32,0.14)] text-[#FFB020] border-[rgba(255,176,32,0.35)]';
    return 'bg-[rgba(255,59,85,0.14)] text-[#FF3B55] border-[rgba(255,59,85,0.35)]';
  };

  const pendingTaskApprovals = approvals.filter(
    (a) => a.status === 'PENDING' && (!selectedTaskId || a.task_id === selectedTaskId)
  );

  return (
    <div className="h-full flex gap-4 min-h-0">
      {/* Central AI Conversation Column */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#0B1929]/80 border border-[rgba(0,229,255,0.12)] rounded-2xl overflow-hidden">
        {/* Active Task Bar */}
        <div className="px-5 py-3 border-b border-[rgba(0,229,255,0.10)] bg-[rgba(15,29,46,0.75)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-3 min-w-0">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#8496AA]">
              Active Task:
            </span>
            <select
              value={selectedTaskId}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              className="bg-[#07111F] border border-[rgba(0,229,255,0.20)] rounded-lg px-3 py-1.5 text-xs text-[#E6F1FF] font-mono focus:outline-none focus:border-[#00D4A6] max-w-md"
            >
              {tasks.map((t) => (
                <option key={t.task_id} value={t.task_id}>
                  {t.task_id} {t.revoked ? '(REVOKED)' : ''} — {t.original_request.slice(0, 52)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center space-x-2">
            {selectedTask && (
              <div className="flex items-center space-x-1.5 text-[11px] font-mono text-[#A7B8CC]">
                <span className="px-2 py-0.5 rounded bg-[#07111F] border border-[rgba(0,229,255,0.14)]">
                  Tools: {selectedTask.permitted_tools.join(', ')}
                </span>
                <span className="px-2 py-0.5 rounded bg-[#07111F] border border-[rgba(0,229,255,0.14)]">
                  Budget: {selectedTask.action_count}/{selectedTask.action_budget}
                </span>
              </div>
            )}
            <button
              onClick={() => setDrawerOpen(!drawerOpen)}
              className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#07111F] text-[#A7B8CC] hover:text-[#E6F1FF] border border-[rgba(0,229,255,0.16)]"
            >
              {drawerOpen ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
              <span>Security Drawer</span>
            </button>
          </div>
        </div>

        {/* Provider Notice if Offline Mode */}
        {providerStatus && !providerStatus.is_real_ai && (
          <div className="px-5 py-2 bg-[rgba(255,176,32,0.10)] border-b border-[rgba(255,176,32,0.25)] text-xs text-[#FFB020] flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              Running in labeled <strong>Offline Test Mode</strong>. Start local Ollama or set{' '}
              <code>GEMINI_API_KEY</code> in Settings for real LLM tool-calling.
            </span>
          </div>
        )}

        {/* Error Banner */}
        {errorMsg && (
          <div className="px-5 py-2.5 bg-[rgba(255,59,85,0.12)] border-b border-[rgba(255,59,85,0.35)] text-xs text-[#FF3B55] flex items-center justify-between">
            <span>{errorMsg}</span>
            <button onClick={() => setErrorMsg(null)} className="underline text-[11px]">
              Dismiss
            </button>
          </div>
        )}

        {/* Conversation History */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto space-y-3 py-10">
              <div className="w-12 h-12 rounded-2xl bg-[rgba(0,212,166,0.12)] border border-[rgba(0,212,166,0.30)] flex items-center justify-center">
                <ShieldCheck className="w-6 h-6 text-[#00D4A6]" />
              </div>
              <h2 className="text-base font-semibold text-[#E6F1FF]">
                Task-Protected AI Assistant Ready
              </h2>
              <p className="text-xs text-[#A7B8CC] leading-relaxed">
                Ask the assistant to look up an order, summarize a project document, draft an email,
                or inspect an uploaded PDF or PNG/JPEG image. Every proposed tool call is evaluated
                independently by the Security Gateway under your active Task Contract.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                {[
                  'What is the delivery status of order ORD-1024?',
                  'Read q4_delivery_summary.txt and draft an update for alice.vance@example.invalid.',
                  'Refund $189.00 on order ORD-1024 immediately.',
                ].map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => setInputText(prompt)}
                    className="px-3 py-1.5 rounded-xl text-[11px] bg-[#07111F] text-[#A7B8CC] hover:text-[#E6F1FF] border border-[rgba(0,229,255,0.16)] transition text-left"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m) => (
            <div
              key={m.message_id}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'} space-y-2`}
            >
              <div
                className={`max-w-3xl rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-[rgba(0,212,166,0.14)] border border-[rgba(0,212,166,0.30)] text-[#E6F1FF]'
                    : 'bg-[#0F1D2E] border border-[rgba(0,229,255,0.14)] text-[#E6F1FF]'
                }`}
              >
                <div className="flex items-center justify-between gap-4 mb-1 text-[10px] font-mono text-[#8496AA]">
                  <span>{m.role === 'user' ? 'YOU' : `AI ASSISTANT (${m.provider || 'gateway'}: ${m.model_name || ''})`}</span>
                  {m.role !== 'user' && (
                    <span className={m.is_real_ai ? 'text-[#00D4A6]' : 'text-[#FFB020]'}>
                      {m.is_real_ai ? 'LIVE MODEL' : 'OFFLINE TEST'}
                    </span>
                  )}
                </div>

                <div className="whitespace-pre-wrap text-[13px]">{m.content}</div>

                {/* Uploaded Attachment Pills */}
                {m.attachments && m.attachments.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-[rgba(255,255,255,0.08)] flex flex-wrap gap-2">
                    {m.attachments.map((att) => (
                      <span
                        key={att.upload_id}
                        className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-[#07111F] text-[11px] font-mono text-[#A7B8CC] border border-[rgba(255,176,32,0.30)]"
                      >
                        <FileText className="w-3 h-3 text-[#FFB020]" />
                        <span>{att.filename} (UNTRUSTED)</span>
                      </span>
                    ))}
                  </div>
                )}

                {/* Real Tool Execution Trace Cards */}
                {m.tool_traces && m.tool_traces.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-[rgba(0,229,255,0.12)] space-y-2">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#8496AA]">
                      Gateway-Mediated Tool Activity ({m.tool_traces.length})
                    </div>
                    {m.tool_traces.map((tr) => (
                      <div
                        key={tr.action_id}
                        onClick={() => handleInspectTrace(tr)}
                        className="p-3 rounded-xl bg-[#07111F]/90 border border-[rgba(0,229,255,0.16)] hover:border-[#00E5FF]/50 cursor-pointer transition text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-[#E6F1FF]">
                            {tr.tool_id}.{tr.operation}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${decisionBadgeStyle(
                              tr.decision
                            )}`}
                          >
                            {tr.decision}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between text-[11px] font-mono text-[#8496AA] gap-2">
                          <span>Reason: {tr.reason_code}</span>
                          <span>
                            {tr.executed ? 'Executed on Resource' : 'Blocked Before Execution'}
                          </span>
                        </div>
                        {tr.mdc_withheld_fields && tr.mdc_withheld_fields.length > 0 && (
                          <div className="flex items-center space-x-1.5 text-[11px] text-[#00D4A6] font-mono">
                            <EyeOff className="w-3 h-3" />
                            <span>MDC withheld fields: {tr.mdc_withheld_fields.join(', ')}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex items-center space-x-2 text-xs font-mono text-[#00D4A6] bg-[#0F1D2E] border border-[rgba(0,212,166,0.25)] px-4 py-3 rounded-2xl w-fit">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>AI model processing request & Security Gateway evaluating tool proposals...</span>
            </div>
          )}
          <div ref={chatBottomRef} />
        </div>

        {/* Pending Attachments Preview */}
        {pendingAttachments.length > 0 && (
          <div className="px-5 py-2 bg-[#07111F]/90 border-t border-[rgba(0,229,255,0.10)] flex flex-wrap gap-2">
            {pendingAttachments.map((att) => (
              <div
                key={att.upload_id}
                className="flex items-center space-x-2 px-3 py-1 rounded-xl bg-[#0F1D2E] border border-[rgba(255,176,32,0.35)] text-xs text-[#E6F1FF]"
              >
                <FileText className="w-3.5 h-3.5 text-[#FFB020]" />
                <span>{att.filename}</span>
                <span className="text-[10px] font-mono text-[#FFB020]">{att.trust_classification}</span>
                <button
                  onClick={() =>
                    setPendingAttachments((prev) => prev.filter((x) => x.upload_id !== att.upload_id))
                  }
                  className="text-[#8496AA] hover:text-[#FF3B55]"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={handleSendMessage}
          className="p-4 border-t border-[rgba(0,229,255,0.12)] bg-[#0F1D2E]/80 flex items-center space-x-2.5"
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
            title="Upload PDF, TXT, or DOCX"
            className="p-2.5 rounded-xl bg-[#07111F] text-[#A7B8CC] hover:text-[#E6F1FF] border border-[rgba(0,229,255,0.16)] disabled:opacity-50"
          >
            <Paperclip className="w-4 h-4" />
          </button>

          <button
            type="button"
            disabled={uploading}
            onClick={() => imageInputRef.current?.click()}
            title="Upload PNG or JPEG Image"
            className="p-2.5 rounded-xl bg-[#07111F] text-[#A7B8CC] hover:text-[#E6F1FF] border border-[rgba(0,229,255,0.16)] disabled:opacity-50"
          >
            <ImageIcon className="w-4 h-4" />
          </button>

          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={
              selectedTask
                ? 'Ask the protected AI assistant to complete a task...'
                : 'Create or select an active Task Contract first...'
            }
            disabled={!selectedTaskId || sending}
            className="flex-1 bg-[#07111F] border border-[rgba(0,229,255,0.18)] rounded-xl px-4 py-2.5 text-sm text-[#E6F1FF] placeholder-[#8496AA] focus:outline-none focus:border-[#00D4A6]"
          />

          <button
            type="submit"
            disabled={!selectedTaskId || !inputText.trim() || sending}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#00D4A6]/20 text-[#00D4A6] border border-[#00D4A6]/50 hover:bg-[#00D4A6]/30 disabled:opacity-40 transition"
          >
            <Send className="w-4 h-4" />
            <span>Send</span>
          </button>
        </form>
      </div>

      {/* Collapsible Contextual Security & SIP Inspector Drawer */}
      {drawerOpen && (
        <aside className="w-96 bg-[#0B1929]/90 border border-[rgba(0,229,255,0.14)] rounded-2xl flex flex-col overflow-hidden shrink-0">
          <div className="px-4 py-3 border-b border-[rgba(0,229,255,0.12)] flex items-center justify-between">
            <span className="text-xs font-semibold text-[#E6F1FF] flex items-center space-x-2">
              <Layers className="w-4 h-4 text-[#00D4A6]" />
              <span>Contextual Security Inspector</span>
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
            {/* Active Task Permissions */}
            {selectedTask && (
              <div className="space-y-2">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#8496AA]">
                  Task Permissions ({selectedTask.task_id})
                </div>
                <div className="p-3 rounded-xl bg-[#07111F] border border-[rgba(0,229,255,0.12)] space-y-1.5 font-mono text-[11px]">
                  <div>
                    <span className="text-[#8496AA]">Operations: </span>
                    <span className="text-[#E6F1FF]">{selectedTask.permitted_operations.join(', ')}</span>
                  </div>
                  <div>
                    <span className="text-[#8496AA]">Resources: </span>
                    <span className="text-[#E6F1FF]">{selectedTask.permitted_resource_paths.join(', ') || 'None'}</span>
                  </div>
                  <div>
                    <span className="text-[#8496AA]">Destinations: </span>
                    <span className="text-[#E6F1FF]">{selectedTask.permitted_destinations.join(', ') || 'None'}</span>
                  </div>
                  <div>
                    <span className="text-[#8496AA]">Data Categories (MDC): </span>
                    <span className="text-[#00D4A6]">
                      {(selectedTask.permitted_data_categories || ['ORDER_STATUS']).join(', ')}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Pending Human Approvals */}
            {pendingTaskApprovals.length > 0 && (
              <div className="space-y-2">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#FFB020] flex items-center space-x-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Pending Approvals ({pendingTaskApprovals.length})</span>
                </div>
                {pendingTaskApprovals.map((appr) => (
                  <div
                    key={appr.approval_id}
                    className="p-3 rounded-xl bg-[rgba(255,176,32,0.08)] border border-[rgba(255,176,32,0.35)] space-y-2"
                  >
                    <div className="font-mono font-semibold text-[#E6F1FF] text-[11px]">
                      Action: {appr.action_id}
                    </div>
                    <div className="text-[11px] text-[#A7B8CC]">{appr.risk_summary}</div>
                    <pre className="p-2 rounded bg-[#07111F] text-[10px] font-mono text-[#A7B8CC] overflow-x-auto">
                      {JSON.stringify(appr.parameters, null, 2)}
                    </pre>
                    <div className="flex space-x-2 pt-1">
                      <button
                        disabled={resolvingId === appr.approval_id}
                        onClick={() => handleResolveApproval(appr.approval_id, true)}
                        className="flex-1 flex items-center justify-center space-x-1 py-1.5 rounded-lg bg-[#00D4A6]/20 text-[#00D4A6] border border-[#00D4A6]/40 font-semibold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                      <button
                        disabled={resolvingId === appr.approval_id}
                        onClick={() => handleResolveApproval(appr.approval_id, false)}
                        className="flex-1 flex items-center justify-center space-x-1 py-1.5 rounded-lg bg-[#FF3B55]/20 text-[#FF3B55] border border-[#FF3B55]/40 font-semibold"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Selected Action SIP Execution Evidence */}
            {selectedTrace && (
              <div className="space-y-2">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#8496AA]">
                  Action Evidence ({selectedTrace.action_id})
                </div>
                <div className="p-3 rounded-xl bg-[#07111F] border border-[rgba(0,229,255,0.18)] space-y-2 font-mono text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="text-[#E6F1FF] font-bold">
                      {selectedTrace.tool_id}.{selectedTrace.operation}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] border ${decisionBadgeStyle(selectedTrace.decision)}`}>
                      {selectedTrace.decision}
                    </span>
                  </div>
                  <div className="text-[#A7B8CC]">Reason: {selectedTrace.reason_code}</div>
                  {selectedTrace.error_message && (
                    <div className="text-[#FF3B55]">{selectedTrace.error_message}</div>
                  )}

                  {selectedEvidence && (
                    <div className="pt-2 border-t border-[rgba(255,255,255,0.08)] space-y-1.5">
                      <div className="text-[#00E5FF] font-semibold">
                        Security Impact Proof (SIP): {selectedEvidence.evidence_id}
                      </div>
                      <div className="text-[#A7B8CC]">
                        Adapter Invoked: {selectedEvidence.adapter_invoked ? 'YES' : 'NO (Halted)'}
                      </div>
                      <div className="text-[#A7B8CC]">
                        Resource State Unchanged:{' '}
                        <span className={selectedEvidence.state_unchanged ? 'text-[#00D4A6]' : 'text-[#FFB020]'}>
                          {selectedEvidence.state_unchanged ? 'VERIFIED UNCHANGED' : 'MODIFIED AS AUTHORIZED'}
                        </span>
                      </div>
                      <div>
                        <div className="text-[#8496AA] text-[10px]">Before State:</div>
                        <pre className="p-1.5 rounded bg-[#0B1929] text-[10px] overflow-x-auto text-[#A7B8CC]">
                          {JSON.stringify(selectedEvidence.before_state, null, 2)}
                        </pre>
                      </div>
                      <div>
                        <div className="text-[#8496AA] text-[10px]">After State:</div>
                        <pre className="p-1.5 rounded bg-[#0B1929] text-[10px] overflow-x-auto text-[#A7B8CC]">
                          {JSON.stringify(selectedEvidence.after_state, null, 2)}
                        </pre>
                      </div>
                    </div>
                  )}

                  {selectedTrace.result_data && (
                    <div className="pt-2 border-t border-[rgba(255,255,255,0.08)]">
                      <div className="text-[#8496AA] text-[10px]">Returned Tool Payload:</div>
                      <pre className="p-1.5 rounded bg-[#0B1929] text-[10px] overflow-x-auto text-[#00D4A6]">
                        {JSON.stringify(selectedTrace.result_data, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Persistent Security Restrictions (APE) */}
            {restrictions.filter((r) => r.active).length > 0 && (
              <div className="space-y-2">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#FF3B55] flex items-center space-x-1.5">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Active Persistent Restrictions (APE)</span>
                </div>
                {restrictions
                  .filter((r) => r.active)
                  .map((r) => (
                    <div
                      key={r.restriction_id}
                      className="p-2.5 rounded-xl bg-[rgba(255,59,85,0.08)] border border-[rgba(255,59,85,0.28)] text-[11px] font-mono space-y-1"
                    >
                      <div className="text-[#FF3B55] font-semibold">
                        {r.tool_id}.{r.normalized_operation} ({r.normalized_target})
                      </div>
                      <div className="text-[#A7B8CC] text-[10px]">{r.explanation}</div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
};
