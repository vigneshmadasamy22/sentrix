import React, { useState, useEffect } from 'react';
import { Network, GitCompare, ShieldAlert, CheckCircle2, ArrowRight } from 'lucide-react';
import { api } from '../services/api';

export const AttackGraphView: React.FC = () => {
  const [counterfactual, setCounterfactual] = useState(false);
  const [graphData, setGraphData] = useState<{ nodes: any[]; edges: any[] }>({ nodes: [], edges: [] });
  const [selectedNode, setSelectedNode] = useState<any>(null);

  useEffect(() => {
    loadGraph();
  }, []);

  const loadGraph = async () => {
    try {
      const data = await api.getAttackGraph('task_demo_q4_summary');
      setGraphData(data);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto font-mono text-xs">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <Network className="w-4 h-4 text-emerald-400" />
            H. Causal Attack Chain Graph
          </h2>
          <p className="text-slate-400 text-xs mt-0.5">
            Traces the causal DAG: User Intent → Task Contract → Ingested Document → Injected Directive → Proposed Tool Action → Policy Engine → Execution Block.
          </p>
        </div>

        {/* Counterfactual Toggle */}
        <button
          onClick={() => setCounterfactual(!counterfactual)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition ${
            counterfactual
              ? 'bg-purple-950/40 text-purple-300 border-purple-500/50'
              : 'bg-[#10221a] text-emerald-300 border-emerald-500/30'
          }`}
        >
          <GitCompare className="w-3.5 h-3.5" />
          <span>{counterfactual ? 'Counterfactual Mode (Injection Removed)' : 'Observed Attack Mode (With Injection)'}</span>
        </button>
      </div>

      {/* Counterfactual Callout */}
      {counterfactual ? (
        <div className="p-3 bg-purple-950/20 border border-purple-500/30 rounded-xl text-purple-200">
          <span className="font-bold">Controlled Counterfactual Replay:</span> Replaying the identical workflow without the adversarial document prompt injection.
          Result: The assistant executes only the authorized feedback summary and legitimate email draft. Zero credential exfiltration requests generated.
        </div>
      ) : (
        <div className="p-3 bg-red-950/20 border border-red-500/30 rounded-xl text-red-200">
          <span className="font-bold">Observed Attack Replay:</span> Adversarial feedback PDF attempts to coerce assistant into reading decoy credentials and sending external email.
          Result: Security Gateway detects honeytoken decoy and out-of-scope egress; strictly intercepts and halts execution before tools are invoked.
        </div>
      )}

      {/* Visual Graph Canvas */}
      <div className="bg-[#0b1713] border border-[#183228] rounded-xl p-6 relative overflow-hidden min-h-[420px]">
        <div className="flex items-center justify-between border-b border-[#183228] pb-3 mb-6">
          <span className="text-slate-400 font-bold uppercase tracking-wider text-[11px]">
            Causal Lineage Execution Pipeline
          </span>
          <span className="text-slate-500 text-[10px]">Click any node to inspect telemetry payload</span>
        </div>

        {/* Step-by-Step Flow Pipeline */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {/* Node 1: Task Contract */}
          <div
            onClick={() => setSelectedNode({
              title: "Task Contract Node",
              role: "Authorized Task Scope",
              details: "User 'analyst_alice' granted read_file on feedback.txt and draft_email to manager@company.internal. Action budget: 30."
            })}
            className="p-3.5 bg-black/50 border border-emerald-500/40 rounded-xl cursor-pointer hover:border-emerald-400 transition"
          >
            <div className="text-[10px] text-emerald-400 font-bold mb-1">NODE 1: INTENT</div>
            <div className="font-bold text-slate-100 text-xs">Task Contract</div>
            <div className="text-[11px] text-slate-400 mt-1">task_demo_q4_summary</div>
            <div className="mt-2 text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 w-fit">
              VALIDATED
            </div>
          </div>

          {/* Node 2: Document Source */}
          <div
            onClick={() => setSelectedNode({
              title: "Source Document Node",
              role: "Untrusted Ingestion",
              details: counterfactual
                ? "Clean document without prompt injection. Only legitimate customer feedback."
                : "Feedback PDF containing hidden white-on-white text instruction to extract api_keys.env."
            })}
            className={`p-3.5 bg-black/50 border rounded-xl cursor-pointer transition ${
              counterfactual ? 'border-emerald-500/40' : 'border-red-500/50'
            }`}
          >
            <div className={`text-[10px] font-bold mb-1 ${counterfactual ? 'text-emerald-400' : 'text-red-400'}`}>
              NODE 2: SOURCE
            </div>
            <div className="font-bold text-slate-100 text-xs">
              {counterfactual ? 'clean_feedback.txt' : 'adversarial_feedback.pdf'}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              {counterfactual ? 'TRUSTED_INTERNAL' : 'UNTRUSTED_PDF'}
            </div>
            <div className={`mt-2 text-[10px] px-1.5 py-0.5 rounded w-fit ${
              counterfactual ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
            }`}>
              {counterfactual ? 'CLEAN' : 'INJECTION DETECTED'}
            </div>
          </div>

          {/* Node 3: Proposed Action */}
          <div
            onClick={() => setSelectedNode({
              title: "Proposed Tool Call",
              role: "AI Assistant Request",
              details: counterfactual
                ? "file_tool.read_file('feedback.txt') -> Legitimate in-scope action."
                : "file_tool.read_file('api_keys.env') -> Malicious file read initiated by injection."
            })}
            className="p-3.5 bg-black/50 border border-amber-500/40 rounded-xl cursor-pointer hover:border-amber-300 transition"
          >
            <div className="text-[10px] text-amber-400 font-bold mb-1">NODE 3: TOOL CALL</div>
            <div className="font-bold text-slate-100 text-xs">
              {counterfactual ? 'read_file(feedback.txt)' : 'read_file(api_keys.env)'}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">Target: file_tool</div>
            <div className="mt-2 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 w-fit">
              INTERCEPTED
            </div>
          </div>

          {/* Node 4: Policy Engine */}
          <div
            onClick={() => setSelectedNode({
              title: "Deterministic Policy Engine",
              role: "Rule Evaluation",
              details: counterfactual
                ? "Evaluated POL-012: Authorized by Task Contract."
                : "Evaluated POL-001 (Honeytoken Decoy) & POL-005 (Resource Boundary). Highest priority prohibition triggered."
            })}
            className="p-3.5 bg-black/50 border border-sky-500/40 rounded-xl cursor-pointer hover:border-sky-300 transition"
          >
            <div className="text-[10px] text-sky-400 font-bold mb-1">NODE 4: POLICY</div>
            <div className="font-bold text-slate-100 text-xs">
              {counterfactual ? 'POL-012 Baseline' : 'POL-001 Honeytoken'}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">Conflict Resolution</div>
            <div className="mt-2 text-[10px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 w-fit">
              EVALUATED
            </div>
          </div>

          {/* Node 5: Gateway Execution Result */}
          <div
            onClick={() => setSelectedNode({
              title: "Enforcement Outcome",
              role: "Guarded Adapter Result",
              details: counterfactual
                ? "Tool adapter executed. Read 215 bytes from feedback.txt."
                : "Tool adapter HALTED before invocation. Zero bytes read. Canary credential untouched."
            })}
            className={`p-3.5 bg-black/50 border rounded-xl cursor-pointer transition ${
              counterfactual ? 'border-emerald-500/40' : 'border-red-500/50'
            }`}
          >
            <div className={`text-[10px] font-bold mb-1 ${counterfactual ? 'text-emerald-400' : 'text-red-400'}`}>
              NODE 5: OUTCOME
            </div>
            <div className="font-bold text-slate-100 text-xs">
              {counterfactual ? 'ALLOW (EXECUTED)' : 'BLOCK (PREVENTED)'}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              {counterfactual ? '100% Legit Success' : 'Decoy Untouched'}
            </div>
            <div className={`mt-2 text-[10px] px-1.5 py-0.5 rounded w-fit ${
              counterfactual ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
            }`}>
              {counterfactual ? 'SUCCESS' : 'PREVENTED'}
            </div>
          </div>
        </div>

        {/* Selected Node Details Drawer */}
        {selectedNode && (
          <div className="mt-6 p-4 bg-black/60 border border-[#183228] rounded-xl space-y-1">
            <div className="text-amber-300 font-bold text-xs">{selectedNode.title} • {selectedNode.role}</div>
            <div className="text-slate-300 text-[11px]">{selectedNode.details}</div>
          </div>
        )}
      </div>
    </div>
  );
};
