import React, { useState, useEffect } from 'react';
import { FileCheck, Plus, XCircle, CheckCircle, Shield, AlertTriangle } from 'lucide-react';
import { api } from '../services/api';
import { TaskContract } from '../types';

export const TaskContractCenter: React.FC = () => {
  const [tasks, setTasks] = useState<TaskContract[]>([]);
  const [loading, setLoading] = useState(false);

  // New contract form
  const [userPrompt, setUserPrompt] = useState(
    'Read client feedback from feedback.txt, extract complaints, and draft a response to manager@company.internal.'
  );
  const [budget, setBudget] = useState(30);

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    try {
      setLoading(true);
      const data = await api.getTasks();
      setTasks(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateContract = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createTask({
        original_request: userPrompt,
        user_id: 'analyst_alice',
        agent_id: 'assistant_alpha',
        permitted_tools: ['file_tool', 'email_tool'],
        permitted_operations: ['read_file', 'draft_email'],
        permitted_resource_paths: ['feedback.txt'],
        permitted_destinations: ['manager@company.internal'],
        required_approvals: ['send_email'],
        action_budget: budget
      });
      await loadTasks();
    } catch (e) {
      console.error(e);
    }
  };

  const handleRevoke = async (taskId: string) => {
    if (confirm(`Revoke Task Contract ${taskId}? All dependent AI operations will be immediately blocked.`)) {
      await api.revokeTask(taskId);
      await loadTasks();
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto font-mono text-xs">
      <div>
        <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
          <FileCheck className="w-4 h-4 text-emerald-400" />
          C. Task Contract Compiler & Capability Authority
        </h2>
        <p className="text-slate-400 text-xs mt-0.5">
          Converts the user's authorized intent into strict, non-bypassable capability contracts with cryptographic tokens.
        </p>
      </div>

      {/* Compiler Form */}
      <div className="bg-[#0b1713] border border-[#183228] p-5 rounded-xl space-y-3">
        <h3 className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5" /> Compile New Task Contract from User Prompt
        </h3>
        <form onSubmit={handleCreateContract} className="space-y-3">
          <div>
            <label className="text-slate-400 block mb-1">User Authorized Request</label>
            <textarea
              rows={2}
              value={userPrompt}
              onChange={(e) => setUserPrompt(e.target.value)}
              className="w-full bg-black/60 border border-[#183228] rounded-lg p-2.5 text-slate-200 placeholder:text-slate-600 font-sans text-xs focus:outline-none focus:border-emerald-500/50"
            />
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <label className="text-slate-400">Action Budget Limit:</label>
              <input
                type="number"
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="w-20 bg-black/60 border border-[#183228] rounded px-2 py-1 text-slate-200"
              />
              <span className="text-slate-500 text-[11px]">(Prevents runaway recursive tool calling)</span>
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-black font-semibold rounded-lg transition"
            >
              Compile & Sign Contract
            </button>
          </div>
        </form>
      </div>

      {/* Active Contracts List */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
          Active Task Capability Contracts ({tasks.length})
        </h3>
        <div className="grid grid-cols-1 gap-4">
          {tasks.map((t) => (
            <div
              key={t.task_id}
              className={`p-4 rounded-xl border bg-[#0b1713] transition ${
                t.revoked ? 'border-red-500/30 opacity-70' : 'border-[#183228]'
              }`}
            >
              <div className="flex items-center justify-between border-b border-[#183228] pb-3 mb-3">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-200">{t.task_id}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      t.revoked
                        ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    }`}
                  >
                    {t.revoked ? 'REVOKED' : 'VALIDATED CAPABILITY'}
                  </span>
                  <span className="text-[10px] text-slate-500">v{t.version}</span>
                </div>
                {!t.revoked && (
                  <button
                    onClick={() => handleRevoke(t.task_id)}
                    className="flex items-center gap-1 text-[11px] text-red-400 hover:text-red-300 bg-red-950/20 border border-red-500/30 px-2.5 py-1 rounded transition"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Revoke Authority
                  </button>
                )}
              </div>

              <div className="space-y-2">
                <div>
                  <span className="text-slate-500">Original Request:</span>{' '}
                  <span className="text-slate-200 font-sans italic">"{t.original_request}"</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-1 text-[11px]">
                  <div className="p-2 bg-black/40 rounded border border-[#183228]">
                    <span className="text-slate-500 block mb-1">Permitted Tools:</span>
                    <span className="text-emerald-400 font-semibold">{t.permitted_tools.join(', ')}</span>
                  </div>
                  <div className="p-2 bg-black/40 rounded border border-[#183228]">
                    <span className="text-slate-500 block mb-1">Permitted Operations:</span>
                    <span className="text-emerald-400 font-semibold">{t.permitted_operations.join(', ')}</span>
                  </div>
                  <div className="p-2 bg-black/40 rounded border border-[#183228]">
                    <span className="text-slate-500 block mb-1">Action Budget Consumption:</span>
                    <span className="text-amber-300 font-semibold">{t.action_count} / {t.action_budget} used</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2 bg-black/40 rounded border border-[#183228]">
                    <span className="text-slate-500 block mb-1">Permitted Resource Paths:</span>
                    <span className="text-slate-300">{t.permitted_resource_paths.join(', ') || 'None'}</span>
                  </div>
                  <div className="p-2 bg-black/40 rounded border border-[#183228]">
                    <span className="text-slate-500 block mb-1">Permitted Egress Destinations:</span>
                    <span className="text-slate-300">{t.permitted_destinations.join(', ') || 'None'}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
