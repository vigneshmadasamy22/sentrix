import {
  TaskContract, ToolRequestRecord, HumanApproval, AuditEvent,
  IngestResponse, SimulationResult, SimulationMetrics, RegisteredTool, Incident
} from '../types';

const BASE_URL = '/api';

export const api = {
  // Task Contracts
  async getTasks(): Promise<TaskContract[]> {
    const res = await fetch(`${BASE_URL}/tasks`);
    return res.json();
  },

  async createTask(data: any): Promise<TaskContract> {
    const res = await fetch(`${BASE_URL}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async revokeTask(taskId: string): Promise<any> {
    const res = await fetch(`${BASE_URL}/tasks/${taskId}/revoke`, { method: 'POST' });
    return res.json();
  },

  // Guard Actions
  async executeAction(req: any): Promise<any> {
    const res = await fetch(`${BASE_URL}/guard/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req)
    });
    return res.json();
  },

  async evaluateAction(req: any): Promise<any> {
    const res = await fetch(`${BASE_URL}/guard/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req)
    });
    return res.json();
  },

  // Approvals
  async getApprovals(): Promise<HumanApproval[]> {
    const res = await fetch(`${BASE_URL}/approvals`);
    return res.json();
  },

  async decideApproval(approvalId: string, approved: boolean, justification?: string): Promise<any> {
    const res = await fetch(`${BASE_URL}/approvals/${approvalId}/decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approval_id: approvalId, approved, justification })
    });
    return res.json();
  },

  // Audit
  async getAuditEvents(): Promise<AuditEvent[]> {
    const res = await fetch(`${BASE_URL}/events?limit=50`);
    return res.json();
  },

  async verifyAuditChain(): Promise<{ is_valid: boolean; verified_records_count: number; tamper_detected: boolean; error_detail?: string; chain_nodes: any[] }> {
    const res = await fetch(`${BASE_URL}/audit/verify`);
    return res.json();
  },

  // Content Ingest
  async ingestContent(sourceName: string, sourceType: string, text: string, trust: string): Promise<IngestResponse> {
    const res = await fetch(`${BASE_URL}/content/ingest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source_name: sourceName,
        source_type: sourceType,
        content_text: text,
        trust_classification: trust
      })
    });
    return res.json();
  },

  // Simulation & Metrics
  async runSimulator(): Promise<{ results: SimulationResult[]; metrics: SimulationMetrics; timestamp: string }> {
    const res = await fetch(`${BASE_URL}/simulator/run`, { method: 'POST' });
    return res.json();
  },

  async getMetrics(): Promise<SimulationMetrics> {
    const res = await fetch(`${BASE_URL}/metrics`);
    return res.json();
  },

  // Attack Graph
  async getAttackGraph(taskId: string): Promise<{ nodes: any[]; edges: any[] }> {
    const res = await fetch(`${BASE_URL}/tasks/${taskId}/graph`);
    return res.json();
  },

  // Tools & Incidents
  async getTools(): Promise<RegisteredTool[]> {
    const res = await fetch(`${BASE_URL}/tools`);
    return res.json();
  },

  async quarantineTool(toolId: string, reason: string): Promise<any> {
    const res = await fetch(`${BASE_URL}/tools/${toolId}/quarantine`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason })
    });
    return res.json();
  },

  async releaseTool(toolId: string): Promise<any> {
    const res = await fetch(`${BASE_URL}/tools/${toolId}/release`, { method: 'POST' });
    return res.json();
  },

  async getIncidents(): Promise<Incident[]> {
    const res = await fetch(`${BASE_URL}/incidents`);
    return res.json();
  },

  // Session kill-switch
  async freezeSession(sessionId: string): Promise<any> {
    const res = await fetch(`${BASE_URL}/session/${sessionId}/freeze`, { method: 'POST' });
    return res.json();
  },

  async unfreezeSession(sessionId: string): Promise<any> {
    const res = await fetch(`${BASE_URL}/session/${sessionId}/unfreeze`, { method: 'POST' });
    return res.json();
  }
};
