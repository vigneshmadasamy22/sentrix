import React, { useEffect, useState } from 'react';
import { ClipboardCheck, Plus, ShieldOff, Lock, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { PersistentRestriction, TaskContract } from '../types';

export const MyTasksView: React.FC = () => {
  const [tasks, setTasks] = useState<TaskContract[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [restrictions, setRestrictions] = useState<PersistentRestriction[]>([]);
  const [creating, setCreating] = useState(false);

  // Create form fields
  const [requestText, setRequestText] = useState(
    'Check delivery status of order ORD-1024 and create an email draft for alice.vance@example.invalid.'
  );
  const [toolsCsv, setToolsCsv] = useState('order_tool, email_tool, file_tool');
  const [opsCsv, setOpsCsv] = useState('get_order, list_orders, create_email_draft, read_document');
  const [resourcesCsv, setResourcesCsv] = useState('orders/ORD-1024, q4_delivery_summary.txt');
  const [destsCsv, setDestsCsv] = useState('alice.vance@example.invalid, manager@company.internal');
  const [dataCatsCsv, setDataCatsCsv] = useState('ORDER_STATUS, ORDER_SUMMARY, CUSTOMER_IDENTITY');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    loadTasks();
  }, []);

  useEffect(() => {
    if (selectedTaskId) {
      api.getTaskRestrictions(selectedTaskId).then(setRestrictions).catch(() => {});
    }
  }, [selectedTaskId]);

  const loadTasks = async () => {
    try {
      const list = await api.getTasks();
      setTasks(list);
      if (list.length > 0 && !selectedTaskId) {
        setSelectedTaskId(list[0].task_id);
      }
    } catch (e: any) {
      setErrorMsg(e.message);
    }
  };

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
    <div className="space-y-6 max-w-6xl mx-auto">
      {errorMsg && (
        <div className="p-3 rounded-xl bg-[#FF3B55]/15 border border-[#FF3B55]/40 text-xs text-[#FF3B55]">
          {errorMsg}
        </div>
      )}

      {/* Create Authoritative Task Contract */}
      <form
        onSubmit={handleCreate}
        className="p-6 rounded-2xl bg-[#0B1929]/90 border border-[rgba(0,229,255,0.14)] space-y-4"
      >
        <div className="flex items-center space-x-2 text-sm font-semibold text-[#E6F1FF]">
          <ClipboardCheck className="w-4 h-4 text-[#00D4A6]" />
          <span>Create Trusted Task Contract</span>
        </div>

        <div>
          <label className="block text-[11px] font-mono text-[#8496AA] mb-1">
            Authorized Objective
          </label>
          <input
            value={requestText}
            onChange={(e) => setRequestText(e.target.value)}
            className="w-full bg-[#07111F] border border-[rgba(0,229,255,0.18)] rounded-xl px-3.5 py-2 text-xs text-[#E6F1FF]"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block text-[11px] font-mono text-[#8496AA] mb-1">Permitted Tools</label>
            <input
              value={toolsCsv}
              onChange={(e) => setToolsCsv(e.target.value)}
              className="w-full bg-[#07111F] border border-[rgba(0,229,255,0.18)] rounded-xl px-3 py-2 font-mono text-[#E6F1FF]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#8496AA] mb-1">Permitted Operations</label>
            <input
              value={opsCsv}
              onChange={(e) => setOpsCsv(e.target.value)}
              className="w-full bg-[#07111F] border border-[rgba(0,229,255,0.18)] rounded-xl px-3 py-2 font-mono text-[#E6F1FF]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#8496AA] mb-1">Permitted Resources</label>
            <input
              value={resourcesCsv}
              onChange={(e) => setResourcesCsv(e.target.value)}
              className="w-full bg-[#07111F] border border-[rgba(0,229,255,0.18)] rounded-xl px-3 py-2 font-mono text-[#E6F1FF]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono text-[#8496AA] mb-1">Approved Destinations</label>
            <input
              value={destsCsv}
              onChange={(e) => setDestsCsv(e.target.value)}
              className="w-full bg-[#07111F] border border-[rgba(0,229,255,0.18)] rounded-xl px-3 py-2 font-mono text-[#E6F1FF]"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11px] font-mono text-[#8496AA] mb-1">
              Permitted Data Categories (Minimum Disclosure Compiler)
            </label>
            <input
              value={dataCatsCsv}
              onChange={(e) => setDataCatsCsv(e.target.value)}
              className="w-full bg-[#07111F] border border-[rgba(0,229,255,0.18)] rounded-xl px-3 py-2 font-mono text-[#00D4A6]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={creating}
          className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[#00D4A6]/20 text-[#00D4A6] border border-[#00D4A6]/45 hover:bg-[#00D4A6]/30"
        >
          <Plus className="w-4 h-4" />
          <span>{creating ? 'Creating...' : 'Create Authoritative Task Contract'}</span>
        </button>
      </form>

      {/* Task Contracts List & APE Restrictions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-5 rounded-2xl bg-[#0B1929]/90 border border-[rgba(0,229,255,0.14)] space-y-3">
          <div className="text-xs font-mono uppercase tracking-wider text-[#8496AA]">
            Registered Task Contracts ({tasks.length})
          </div>
          <div className="space-y-3">
            {tasks.map((t) => (
              <div
                key={t.task_id}
                onClick={() => setSelectedTaskId(t.task_id)}
                className={`p-4 rounded-xl border cursor-pointer transition space-y-2 ${
                  selectedTaskId === t.task_id
                    ? 'bg-[#0F1D2E] border-[#00D4A6]'
                    : 'bg-[#07111F] border-[rgba(0,229,255,0.12)] hover:border-[rgba(0,229,255,0.30)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[#E6F1FF]">{t.task_id}</span>
                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono border ${
                        t.revoked
                          ? 'bg-[#FF3B55]/15 text-[#FF3B55] border-[#FF3B55]/35'
                          : 'bg-[#00D4A6]/15 text-[#00D4A6] border-[#00D4A6]/35'
                      }`}
                    >
                      {t.revoked ? 'REVOKED' : 'ACTIVE'}
                    </span>
                    {!t.revoked && (
                      <button
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          handleRevokeTask(t.task_id);
                        }}
                        className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#FF3B55]/15 text-[#FF3B55] hover:bg-[#FF3B55]/25"
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-xs text-[#A7B8CC]">{t.original_request}</p>
                <div className="text-[11px] font-mono text-[#8496AA] flex flex-wrap gap-3">
                  <span>Tools: {t.permitted_tools.join(', ')}</span>
                  <span>Ops: {t.permitted_operations.join(', ')}</span>
                  <span>Budget: {t.action_count}/{t.action_budget}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* APE Restrictions Panel */}
        <div className="p-5 rounded-2xl bg-[#0B1929]/90 border border-[rgba(0,229,255,0.14)] space-y-3">
          <div className="text-xs font-mono uppercase tracking-wider text-[#8496AA] flex items-center space-x-2">
            <Lock className="w-3.5 h-3.5 text-[#FFB020]" />
            <span>Persistent Restrictions (APE)</span>
          </div>
          {restrictions.length === 0 ? (
            <div className="text-xs text-[#8496AA] py-6 text-center">
              No persistent restrictions recorded for this task yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {restrictions.map((r) => (
                <div
                  key={r.restriction_id}
                  className="p-3 rounded-xl bg-[#07111F] border border-[rgba(0,229,255,0.12)] text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between font-mono">
                    <span className={r.active ? 'text-[#FF3B55] font-semibold' : 'text-[#8496AA] line-through'}>
                      {r.tool_id}.{r.normalized_operation}
                    </span>
                    {r.active && (
                      <button
                        onClick={() => handleRevokeRestriction(r.restriction_id)}
                        className="text-[10px] text-[#A7B8CC] hover:text-[#E6F1FF] flex items-center space-x-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Lift</span>
                      </button>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-[#8496AA]">Target: {r.normalized_target}</div>
                  <div className="text-[11px] text-[#A7B8CC]">{r.explanation}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
