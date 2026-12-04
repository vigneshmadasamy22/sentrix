import React, { useCallback, useEffect, useState } from 'react';
import { ClipboardCheck, Plus, Lock, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { api } from '../services/api';
import { PersistentRestriction, TaskContract } from '../types';

export const MyTasksView: React.FC = () => {
  const [tasks, setTasks] = useState<TaskContract[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [restrictions, setRestrictions] = useState<PersistentRestriction[]>([]);
  const [creating, setCreating] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [requestText, setRequestText] = useState(
    'Check delivery status of order ORD-1024 and prepare a customer draft email for alice.vance@example.invalid.'
  );
  const [toolsCsv, setToolsCsv] = useState('order_tool, email_tool, file_tool');
  const [opsCsv, setOpsCsv] = useState('get_order, list_orders, create_email_draft, read_document');
  const [resourcesCsv, setResourcesCsv] = useState('orders/ORD-1024, q4_delivery_summary.txt');
  const [destsCsv, setDestsCsv] = useState('alice.vance@example.invalid, manager@company.internal');
  const [dataCatsCsv, setDataCatsCsv] = useState('ORDER_STATUS, ORDER_SUMMARY, CUSTOMER_IDENTITY');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadTasks = useCallback(async () => {
    try {
      const list = await api.getTasks();
      setTasks(list);
      setSelectedTaskId((curr) => curr || (list[0]?.task_id ?? ''));
    } catch (e: any) {
      setErrorMsg(e.message);
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  useEffect(() => {
    if (selectedTaskId) {
      api.getTaskRestrictions(selectedTaskId).then(setRestrictions).catch(() => {});
    }
  }, [selectedTaskId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setErrorMsg(null);
    try {
      const splitList = (s: string) =>
        s
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean);
      const created = await api.createTask({
        original_request: requestText,
        user_id: 'alice_ops',
        agent_id: 'assistant_alpha',
        permitted_tools: splitList(toolsCsv),
        permitted_operations: splitList(opsCsv),
        permitted_resource_paths: splitList(resourcesCsv),
        permitted_destinations: splitList(destsCsv),
        permitted_data_categories: splitList(dataCatsCsv),
        required_approvals: ['send_email', 'update_refund_amount', 'update_order_status'],
        action_budget: 40,
      });
      await loadTasks();
      setSelectedTaskId(created.task_id);
      setShowCreateForm(false);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleRevokeTask = async (taskId: string) => {
    try {
      await api.revokeTask(taskId);
      await loadTasks();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleRevokeRestriction = async (restrictionId: string) => {
    if (!selectedTaskId) return;
    try {
      await api.revokeRestriction(selectedTaskId, restrictionId);
      const refreshed = await api.getTaskRestrictions(selectedTaskId);
      setRestrictions(refreshed);
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="p-5 rounded-2xl bg-[#101010] border border-[#242429] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#F5F5F5] flex items-center space-x-2">
            <ClipboardCheck className="w-4 h-4 text-[#EF3340]" />
            <span>My Tasks</span>
          </h2>
          <p className="text-xs text-[#A1A1AA] mt-1">
            Scoped task boundaries enforced independently by the gateway for every AI chat session.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="inline-flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-medium bg-[#EF3340] text-white hover:bg-[#D92B38] transition"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Task</span>
          {showCreateForm ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-[#171717] border border-[#EF3340]/50 text-xs text-[#EF3340]">
          {errorMsg}
        </div>
      )}

      {showCreateForm && (
        <form
          onSubmit={handleCreate}
          className="p-5 rounded-2xl bg-[#101010] border border-[#26262B] space-y-4"
        >
          <div className="text-sm font-semibold text-[#F5F5F5]">Create Scoped Task Contract</div>

          <div>
            <label className="block text-[11px] text-[#A1A1AA] mb-1">Objective</label>
            <input
              value={requestText}
              onChange={(e) => setRequestText(e.target.value)}
              className="w-full bg-[#050505] border border-[#26262B] focus:border-[#EF3340]/70 rounded-xl px-3.5 py-2 text-xs text-[#F5F5F5] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-[11px] text-[#A1A1AA] mb-1">Permitted Tools</label>
              <input
                value={toolsCsv}
                onChange={(e) => setToolsCsv(e.target.value)}
                className="w-full bg-[#050505] border border-[#26262B] rounded-xl px-3 py-2 font-mono text-[#F5F5F5] focus:outline-none focus:border-[#EF3340]/70"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#A1A1AA] mb-1">Permitted Operations</label>
              <input
                value={opsCsv}
                onChange={(e) => setOpsCsv(e.target.value)}
                className="w-full bg-[#050505] border border-[#26262B] rounded-xl px-3 py-2 font-mono text-[#F5F5F5] focus:outline-none focus:border-[#EF3340]/70"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#A1A1AA] mb-1">Permitted Resources</label>
              <input
                value={resourcesCsv}
                onChange={(e) => setResourcesCsv(e.target.value)}
                className="w-full bg-[#050505] border border-[#26262B] rounded-xl px-3 py-2 font-mono text-[#F5F5F5] focus:outline-none focus:border-[#EF3340]/70"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#A1A1AA] mb-1">Approved Destinations</label>
              <input
                value={destsCsv}
                onChange={(e) => setDestsCsv(e.target.value)}
                className="w-full bg-[#050505] border border-[#26262B] rounded-xl px-3 py-2 font-mono text-[#F5F5F5] focus:outline-none focus:border-[#EF3340]/70"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] text-[#A1A1AA] mb-1">
                Data Categories (Minimum Disclosure)
              </label>
              <input
                value={dataCatsCsv}
                onChange={(e) => setDataCatsCsv(e.target.value)}
                className="w-full bg-[#050505] border border-[#26262B] rounded-xl px-3 py-2 font-mono text-[#F5F5F5] focus:outline-none focus:border-[#EF3340]/70"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={creating}
              className="px-4 py-2 rounded-xl text-xs font-medium bg-[#EF3340] text-white hover:bg-[#D92B38] disabled:opacity-40 transition"
            >
              {creating ? 'Creating...' : 'Create Task'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Task Cards */}
        <div className="lg:col-span-2 space-y-3">
          {tasks.map((t) => (
            <div
              key={t.task_id}
              onClick={() => setSelectedTaskId(t.task_id)}
              className={`p-4 rounded-2xl border cursor-pointer transition space-y-2 ${
                selectedTaskId === t.task_id
                  ? 'bg-[#171717] border-[#EF3340]/60'
                  : 'bg-[#101010] border-[#242429] hover:border-[#34343B]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-[#F5F5F5]">{t.task_id}</span>
                <div className="flex items-center space-x-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                      t.revoked
                        ? 'bg-[#EF3340]/15 text-[#EF3340] border-[#EF3340]/45'
                        : 'bg-[#050505] text-[#F5F5F5] border-[#2E2E35]'
                    }`}
                  >
                    {t.revoked ? 'Revoked' : 'Active'}
                  </span>
                  {!t.revoked && (
                    <button
                      type="button"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        handleRevokeTask(t.task_id);
                      }}
                      className="px-2 py-0.5 rounded text-[11px] text-[#EF3340] hover:bg-[#EF3340]/15 transition"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              </div>
              <p className="text-xs text-[#A1A1AA] leading-relaxed">{t.original_request}</p>
              <div className="text-[11px] font-mono text-[#71717A] flex flex-wrap gap-3">
                <span>Tools: {t.permitted_tools.join(', ')}</span>
                <span>Budget: {t.action_count}/{t.action_budget}</span>
              </div>
            </div>
          ))}
        </div>

        {/* APE Restrictions */}
        <div className="p-5 rounded-2xl bg-[#101010] border border-[#242429] space-y-3 h-fit">
          <div className="text-xs font-semibold text-[#F5F5F5] flex items-center space-x-2">
            <Lock className="w-3.5 h-3.5 text-[#EF3340]" />
            <span>Persistent Restrictions</span>
          </div>
          {restrictions.length === 0 ? (
            <div className="text-xs text-[#71717A] py-6 text-center">
              No active restrictions recorded for this task.
            </div>
          ) : (
            <div className="space-y-2.5">
              {restrictions.map((r) => (
                <div
                  key={r.restriction_id}
                  className="p-3 rounded-xl bg-[#08080A] border border-[#1E1E22] text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between font-mono">
                    <span className={r.active ? 'text-[#EF3340] font-semibold' : 'text-[#71717A] line-through'}>
                      {r.tool_id}.{r.normalized_operation}
                    </span>
                    {r.active && (
                      <button
                        type="button"
                        onClick={() => handleRevokeRestriction(r.restriction_id)}
                        className="text-[10px] text-[#A1A1AA] hover:text-[#F5F5F5] flex items-center space-x-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Lift</span>
                      </button>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-[#71717A]">Target: {r.normalized_target}</div>
                  <div className="text-[11px] text-[#A1A1AA]">{r.explanation}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
