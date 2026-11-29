import React, { useState, useEffect } from 'react';
import { FileCheck, Plus, XCircle, CheckCircle, Shield, AlertTriangle, ArrowRight, Lock } from 'lucide-react';
import { api } from '../services/api';
import { TaskContract } from '../types';

export const TaskContractCenter: React.FC = () => {
  const [tasks, setTasks] = useState<TaskContract[]>([]);
  const [loading, setLoading] = useState(false);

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
        permitted_tools: ['file_tool', 'email_tool', 'db_tool', 'calendar_tool', 'webhook_tool'],
        permitted_operations: ['read_file', 'draft_email', 'execute_query', 'create_event', 'dispatch_webhook'],
        permitted_resource_paths: ['feedback.txt', 'kb_articles'],
        permitted_destinations: ['manager@company.internal', 'https://internal.company.internal/alerts'],
        required_approvals: ['send_email'],
        action_budget: budget
      });
      await loadTasks();
    } catch (e) {
      console.error(e);
    }
  };

  const handleRevoke = async (taskId: string) => {
    if (confirm(Revoke Task Contract ? All dependent AI tool operations will be immediately blocked.)) {
      await api.revokeTask(taskId);
      await loadTasks();
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <div className="glass-panel p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[#00E5FF] text-xs font-mono mb-1">
            <FileCheck className="w-4 h-4 text-[#00E5FF]" />
            <span className="tracking-wider uppercase">Section C • Task Contract Compiler</span>
          </div>
          <h2 className="text-xl font-bold text-[#E6F1FF]">Task Capability Contracts</h2>
          <p className="text-xs text-[#A7B8CC] mt-1">
            Converts user-authorized tasks into deterministic, non-bypassable access boundaries and action budgets.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <span className="px-3 py-1 rounded-xl text-xs font-mono bg-[rgba(0,212,166,0.12)] text-[#00D4A6] border border-[rgba(0,212,166,0.30)] flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5" /> Deterministic Least Privilege
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Registered Task Contracts */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between text-xs font-mono text-[#8496AA] px-1">
            <span>REGISTERED CONTRACTS ({tasks.length})</span>
            <span>POL-004 & POL-005 BOUNDARIES</span>
          </div>

          {tasks.map((task) => {
            const isRevoked = task.revoked;
            return (
              <div
                key={task.task_id}
                className={glass-panel p-5 rounded-2xl transition space-y-3 }
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <span className="font-mono text-xs font-bold text-[#00E5FF]">{task.task_id}</span>
                    <span
                      className={	ext-[10px] font-mono px-2 py-0.5 rounded-full font-bold border }
                    >
                      {isRevoked ? 'REVOKED' : 'ACTIVE CAPABILITY'}
                    </span>
                  </div>

                  {!isRevoked && (
                    <button
                      onClick={() => handleRevoke(task.task_id)}
                      className="text-[11px] font-mono text-[#FF3B55] hover:text-[#FF3B55]/80 px-2.5 py-1 rounded-lg bg-[rgba(255,59,85,0.10)] border border-[rgba(255,59,85,0.25)] transition"
                    >
                      Revoke Contract
                    </button>
                  )}
                </div>

                <div className="text-xs text-[#E6F1FF] font-medium bg-[rgba(7,17,31,0.50)] p-3 rounded-xl border border-[rgba(0,229,255,0.08)]">
                  "{task.original_request}"
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono">
                  <div className="p-2 rounded-xl bg-[rgba(16,36,58,0.50)] border border-[rgba(0,229,255,0.10)]">
                    <span className="text-[#8496AA] block text-[9px]">BUDGET</span>
                    <span className="text-[#00E5FF] font-bold">{task.action_count}/{task.action_budget}</span>
                  </div>
                  <div className="p-2 rounded-xl bg-[rgba(16,36,58,0.50)] border border-[rgba(0,229,255,0.10)]">
                    <span className="text-[#8496AA] block text-[9px]">SENSITIVITY</span>
                    <span className="text-[#FFB020] font-bold">{task.sensitivity_limit}</span>
                  </div>
                  <div className="p-2 rounded-xl bg-[rgba(16,36,58,0.50)] border border-[rgba(0,229,255,0.10)]">
                    <span className="text-[#8496AA] block text-[9px]">TOOLS</span>
                    <span className="text-[#E6F1FF]">{task.permitted_tools.length} authorized</span>
                  </div>
                  <div className="p-2 rounded-xl bg-[rgba(16,36,58,0.50)] border border-[rgba(0,229,255,0.10)]">
                    <span className="text-[#8496AA] block text-[9px]">PATHS</span>
                    <span className="text-[#E6F1FF]">{task.permitted_resource_paths.length} authorized</span>
                  </div>
                </div>

                <div className="space-y-1.5 text-[11px] font-mono text-[#A7B8CC]">
                  <div className="flex items-center space-x-1.5">
                    <span className="text-[#8496AA]">Permitted Tools:</span>
                    <span className="text-[#00E5FF]">{task.permitted_tools.join(', ')}</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <span className="text-[#8496AA]">Permitted Paths:</span>
                    <span className="text-[#00D4A6]">{task.permitted_resource_paths.join(', ')}</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <span className="text-[#8496AA]">Allowed Destinations:</span>
                    <span className="text-[#38BDF8]">{task.permitted_destinations.join(', ')}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right 1 Col: Contract Compiler Form */}
        <div className="glass-panel p-6 rounded-2xl">
          <div className="flex items-center space-x-2 pb-4 border-b border-[rgba(0,229,255,0.14)]">
            <Plus className="w-4 h-4 text-[#00E5FF]" />
            <h3 className="text-sm font-bold text-[#E6F1FF] tracking-wide font-sans">
              Compile New Contract
            </h3>
          </div>

          <form onSubmit={handleCreateContract} className="mt-4 space-y-4 text-xs font-mono">
            <div>
              <label className="text-[11px] text-[#A7B8CC] block mb-1">Authorized User Intent</label>
              <textarea
                value={userPrompt}
                onChange={(e) => setUserPrompt(e.target.value)}
                rows={4}
                className="w-full bg-[rgba(16,36,58,0.70)] border border-[rgba(0,229,255,0.18)] rounded-xl p-3 text-[#E6F1FF] focus:outline-none focus:border-[#00E5FF]"
                placeholder="State the legitimate user request to be compiled into a capability contract..."
              />
            </div>

            <div>
              <label className="text-[11px] text-[#A7B8CC] block mb-1">Action Budget Limit</label>
              <input
                type="number"
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="w-full bg-[rgba(16,36,58,0.70)] border border-[rgba(0,229,255,0.18)] rounded-xl p-2.5 text-[#E6F1FF] focus:outline-none focus:border-[#00E5FF]"
              />
            </div>

            <div className="p-3 rounded-xl bg-[rgba(7,17,31,0.60)] border border-[rgba(0,229,255,0.10)] space-y-1 text-[10px] text-[#8496AA]">
              <div className="text-[#00E5FF] font-bold">Compiler Rules Enforced:</div>
              <div>• Strict white-listing of file resources</div>
              <div>• Egress broker lock to recipient domain</div>
              <div>• Required human supervisor approval on transmission</div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl font-bold bg-gradient-to-r from-[rgba(0,229,255,0.20)] to-[rgba(0,212,166,0.20)] hover:from-[rgba(0,229,255,0.30)] hover:to-[rgba(0,212,166,0.30)] text-[#00E5FF] border border-[rgba(0,229,255,0.40)] shadow-[0_0_15px_rgba(0,229,255,0.15)] flex items-center justify-center space-x-2 transition"
            >
              <FileCheck className="w-4 h-4" />
              <span>Compile & Sign Capability Contract</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
