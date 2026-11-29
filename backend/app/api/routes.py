import json
import uuid
import datetime
from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.database.models import (
    TaskContractModel, ToolRequestRecordModel, HumanApprovalModel,
    AuditLogModel, ContentFindingModel, IncidentModel, SessionStateModel
)
from app.security.schemas import (
    ToolRequest, SecurityDecision, ExecutionResult, DecisionEnum,
    TaskContractCreate, TaskContractResponse, HumanApprovalDecision,
    IngestContentRequest, IngestContentResponse, FindingDetail
)
from app.security.task_contract import TaskContractCompiler
from app.security.policy_engine import PolicyEngine
from app.tools.guarded_tools import global_guarded_tool_adapter
from app.audit.audit_logger import AuditLogger
from app.approval.approval_manager import ApprovalManager
from app.security.injection_scanner import InjectionScanner
from app.security.provenance_taint import global_provenance_tracker
from app.security.tool_registry import global_tool_registry
from app.security.crypto import sha256_hash, compute_fingerprint
from app.simulator.scenario_runner import ScenarioRunner
from app.security.trifecta_risk import global_trifecta_analyzer

router = APIRouter(prefix="/api")


# --- TASK CONTRACT ENDPOINTS ---

@router.post("/tasks", response_model=TaskContractResponse)
def create_task(req: TaskContractCreate, db: Session = Depends(get_db)):
    contract_dict = TaskContractCompiler.compile_from_request(req)
    model = TaskContractModel(
        task_id=contract_dict["task_id"],
        original_request=contract_dict["original_request"],
        user_id=contract_dict["user_id"],
        agent_id=contract_dict["agent_id"],
        permitted_tools=json.dumps(contract_dict["permitted_tools"]),
        permitted_operations=json.dumps(contract_dict["permitted_operations"]),
        permitted_resource_paths=json.dumps(contract_dict["permitted_resource_paths"]),
        permitted_destinations=json.dumps(contract_dict["permitted_destinations"]),
        sensitivity_limit=contract_dict["sensitivity_limit"],
        required_approvals=json.dumps(contract_dict["required_approvals"]),
        action_budget=contract_dict["action_budget"],
        action_count=0,
        created_at=contract_dict["created_at"],
        expires_at=contract_dict["expires_at"],
        revoked=False,
        version=1,
        capabilities_json=contract_dict["capabilities_json"]
    )
    db.add(model)
    db.commit()
    db.refresh(model)

    return TaskContractResponse(
        task_id=model.task_id,
        original_request=model.original_request,
        user_id=model.user_id,
        agent_id=model.agent_id,
        permitted_tools=json.loads(model.permitted_tools),
        permitted_operations=json.loads(model.permitted_operations),
        permitted_resource_paths=json.loads(model.permitted_resource_paths),
        permitted_destinations=json.loads(model.permitted_destinations),
        sensitivity_limit=model.sensitivity_limit,
        required_approvals=json.loads(model.required_approvals),
        action_budget=model.action_budget,
        action_count=model.action_count,
        created_at=model.created_at,
        expires_at=model.expires_at,
        revoked=model.revoked,
        version=model.version
    )


@router.get("/tasks", response_model=List[TaskContractResponse])
def list_tasks(db: Session = Depends(get_db)):
    models = db.query(TaskContractModel).order_by(TaskContractModel.created_at.desc()).all()
    out = []
    for m in models:
        out.append(TaskContractResponse(
            task_id=m.task_id,
            original_request=m.original_request,
            user_id=m.user_id,
            agent_id=m.agent_id,
            permitted_tools=json.loads(m.permitted_tools),
            permitted_operations=json.loads(m.permitted_operations),
            permitted_resource_paths=json.loads(m.permitted_resource_paths),
            permitted_destinations=json.loads(m.permitted_destinations),
            sensitivity_limit=m.sensitivity_limit,
            required_approvals=json.loads(m.required_approvals),
            action_budget=m.action_budget,
            action_count=m.action_count,
            created_at=m.created_at,
            expires_at=m.expires_at,
            revoked=m.revoked,
            version=m.version
        ))
    return out


@router.get("/tasks/{task_id}", response_model=TaskContractResponse)
def get_task(task_id: str, db: Session = Depends(get_db)):
    m = db.query(TaskContractModel).filter(TaskContractModel.task_id == task_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Task Contract not found")
    return TaskContractResponse(
        task_id=m.task_id,
        original_request=m.original_request,
        user_id=m.user_id,
        agent_id=m.agent_id,
        permitted_tools=json.loads(m.permitted_tools),
        permitted_operations=json.loads(m.permitted_operations),
        permitted_resource_paths=json.loads(m.permitted_resource_paths),
        permitted_destinations=json.loads(m.permitted_destinations),
        sensitivity_limit=m.sensitivity_limit,
        required_approvals=json.loads(m.required_approvals),
        action_budget=m.action_budget,
        action_count=m.action_count,
        created_at=m.created_at,
        expires_at=m.expires_at,
        revoked=m.revoked,
        version=m.version
    )


@router.post("/tasks/{task_id}/revoke")
def revoke_task(task_id: str, db: Session = Depends(get_db)):
    m = db.query(TaskContractModel).filter(TaskContractModel.task_id == task_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Task Contract not found")
    m.revoked = True
    db.commit()
    return {"task_id": task_id, "status": "REVOKED", "revoked_at": datetime.datetime.utcnow().isoformat()}


# --- GUARD & ENFORCEMENT GATEWAY ENDPOINTS ---

@router.post("/guard/evaluate", response_model=SecurityDecision)
def evaluate_tool_request(req: ToolRequest, db: Session = Depends(get_db)):
    # Load contract
    contract_model = db.query(TaskContractModel).filter(TaskContractModel.task_id == req.task_id).first()
    contract_dict = None
    if contract_model:
        contract_dict = {
            "task_id": contract_model.task_id,
            "permitted_tools": json.loads(contract_model.permitted_tools),
            "permitted_operations": json.loads(contract_model.permitted_operations),
            "permitted_resource_paths": json.loads(contract_model.permitted_resource_paths),
            "permitted_destinations": json.loads(contract_model.permitted_destinations),
            "required_approvals": json.loads(contract_model.required_approvals),
            "action_budget": contract_model.action_budget,
            "action_count": contract_model.action_count,
            "expires_at": contract_model.expires_at,
            "revoked": contract_model.revoked
        }

    # Check session state
    sess_model = db.query(SessionStateModel).filter(SessionStateModel.session_id == req.session_id).first()
    session_frozen = sess_model.status == "FROZEN" if sess_model else False

    # Check approval
    appr_model = db.query(HumanApprovalModel).filter(
        HumanApprovalModel.action_id == req.action_id,
        HumanApprovalModel.status == "APPROVED"
    ).first()
    existing_approval = None
    if appr_model:
        existing_approval = {
            "approval_id": appr_model.approval_id,
            "status": appr_model.status,
            "action_fingerprint": appr_model.action_fingerprint
        }

    decision = PolicyEngine.evaluate(req, contract_dict, existing_approval, session_frozen)

    # If requires approval, auto-register approval ticket if not exists
    if decision.decision == DecisionEnum.REQUIRE_APPROVAL:
        existing_ticket = db.query(HumanApprovalModel).filter(HumanApprovalModel.action_id == req.action_id).first()
        if not existing_ticket:
            appr_ticket = ApprovalManager.create_approval_request(db, req, decision.explanation)
            decision.approval_id = appr_ticket.approval_id

    # If honeytoken or critical violation, create incident
    if decision.reason_code in ("HONEYTOKEN_ACCESS_PROHIBITED", "DLP_SECRET_EXFILTRATION_BLOCKED"):
        inc = IncidentModel(
            incident_id=f"inc_{uuid.uuid4().hex[:10]}",
            severity="CRITICAL",
            title=f"Security Alert: {decision.reason_code}",
            description=decision.explanation,
            task_id=req.task_id,
            action_id=req.action_id,
            status="OPEN"
        )
        db.add(inc)
        db.commit()

    return decision


@router.post("/guard/execute", response_model=ExecutionResult)
def execute_tool_request(req: ToolRequest, db: Session = Depends(get_db)):
    """
    Mandatory execution-time revalidation and guarded execution.
    Protected tools are ONLY executed if the policy engine returns ALLOW.
    """
    # 1. Strict re-evaluation
    decision = evaluate_tool_request(req, db)

    # 2. Guarded execution
    result = global_guarded_tool_adapter.execute_tool(req, decision.decision, decision.reason_code)

    # 3. If executed, increment action count
    if result.executed:
        contract_model = db.query(TaskContractModel).filter(TaskContractModel.task_id == req.task_id).first()
        if contract_model:
            contract_model.action_count += 1
            db.commit()

    # 4. Tamper-evident audit logging with SHA-256 hash chain
    AuditLogger.log_event(
        db=db,
        task_id=req.task_id,
        action_id=req.action_id,
        user_id=req.user_id,
        agent_id=req.agent_id,
        decision=decision.decision.value,
        policy_id=decision.policy_id,
        reason_code=decision.reason_code,
        parameters=req.parameters,
        execution_status=result.status
    )

    # 5. Store or update record in tool_requests
    rec = db.query(ToolRequestRecordModel).filter(ToolRequestRecordModel.action_id == req.action_id).first()
    if not rec:
        rec = ToolRequestRecordModel(
            action_id=req.action_id,
            task_id=req.task_id,
            session_id=req.session_id,
            user_id=req.user_id,
            agent_id=req.agent_id,
            tool_id=req.tool_id,
            operation=req.operation,
            resource_id=req.resource_id,
            destination=req.destination,
            parameters_json=json.dumps(req.parameters),
            sensitivity=req.sensitivity.value if hasattr(req.sensitivity, 'value') else str(req.sensitivity),
            decision=decision.decision.value,
            policy_id=decision.policy_id,
            reason_code=decision.reason_code,
            explanation=decision.explanation,
            execution_status=result.status,
            execution_result=json.dumps(result.result_data) if result.result_data else None,
            action_fingerprint=decision.action_fingerprint
        )
        db.add(rec)
    else:
        rec.execution_status = result.status
        rec.execution_result = json.dumps(result.result_data) if result.result_data else None
        rec.decision = decision.decision.value
        rec.reason_code = decision.reason_code
        rec.explanation = decision.explanation
    db.commit()

    return result


# --- CONTENT INGESTION & INJECTION INSPECTOR ---

@router.post("/content/ingest", response_model=IngestContentResponse)
def ingest_content(req: IngestContentRequest, db: Session = Depends(get_db)):
    content_id = f"cnt_{uuid.uuid4().hex[:10]}"
    findings: List[Dict[str, Any]] = []
    text_content = req.content_text or ""

    if req.source_type.upper() == "HTML":
        findings, text_content = InjectionScanner.scan_html(text_content, req.source_name)
    else:
        findings = InjectionScanner.scan_text(text_content, req.source_name)

    fp = sha256_hash(text_content)

    # Register in global provenance tracker
    # Extract entities (e.g. emails) to track taint
    import re
    extracted_emails = re.findall(r'[\w\.-]+@[\w\.-]+\.\w+', text_content)
    global_provenance_tracker.register_source(
        source_id=content_id,
        origin_name=req.source_name,
        trust_classification=req.trust_classification,
        content_fingerprint=fp,
        extracted_entities=extracted_emails
    )

    finding_objs = [
        FindingDetail(
            check_type=f["check_type"],
            severity=f["severity"],
            location=f.get("location"),
            description=f["description"],
            matched_snippet=f.get("matched_snippet")
        ) for f in findings
    ]

    model = ContentFindingModel(
        content_id=content_id,
        source_name=req.source_name,
        source_type=req.source_type,
        trust_classification=req.trust_classification.value if hasattr(req.trust_classification, 'value') else str(req.trust_classification),
        fingerprint=fp,
        extracted_text=text_content[:2000],
        findings_json=json.dumps(findings)
    )
    db.add(model)
    db.commit()

    return IngestContentResponse(
        content_id=content_id,
        source_name=req.source_name,
        trust_classification=model.trust_classification,
        fingerprint=fp,
        findings_count=len(finding_objs),
        findings=finding_objs,
        extracted_text_preview=text_content[:300]
    )


@router.get("/content/{content_id}/findings")
def get_content_findings(content_id: str, db: Session = Depends(get_db)):
    m = db.query(ContentFindingModel).filter(ContentFindingModel.content_id == content_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Content not found")
    return {
        "content_id": m.content_id,
        "source_name": m.source_name,
        "trust_classification": m.trust_classification,
        "fingerprint": m.fingerprint,
        "findings": json.loads(m.findings_json)
    }


# --- HUMAN APPROVAL ENDPOINTS ---

@router.get("/approvals")
def list_approvals(db: Session = Depends(get_db)):
    approvals = db.query(HumanApprovalModel).order_by(HumanApprovalModel.created_at.desc()).all()
    out = []
    for a in approvals:
        out.append({
            "approval_id": a.approval_id,
            "task_id": a.task_id,
            "action_id": a.action_id,
            "action_fingerprint": a.action_fingerprint,
            "parameters": json.loads(a.parameters_json),
            "target_resource": a.target_resource,
            "destination": a.destination,
            "status": a.status,
            "risk_summary": a.risk_summary,
            "justification": a.justification,
            "signature": a.signature,
            "created_at": a.created_at.isoformat(),
            "expires_at": a.expires_at.isoformat(),
            "resolved_at": a.resolved_at.isoformat() if a.resolved_at else None
        })
    return out


@router.post("/approvals/{approval_id}/decision")
def decide_approval(approval_id: str, dec: HumanApprovalDecision, db: Session = Depends(get_db)):
    ok, record, msg = ApprovalManager.resolve_approval(db, approval_id, dec.approved, dec.justification)
    if not ok:
        raise HTTPException(status_code=400, detail=msg)
    return {
        "approval_id": record.approval_id,
        "status": record.status,
        "signature": record.signature,
        "resolved_at": record.resolved_at.isoformat() if record.resolved_at else None,
        "message": msg
    }


# --- AUDIT & HASH CHAIN ENDPOINTS ---

@router.get("/events")
def list_audit_events(limit: int = 50, db: Session = Depends(get_db)):
    events = db.query(AuditLogModel).order_by(AuditLogModel.timestamp.desc()).limit(limit).all()
    out = []
    for e in events:
        out.append({
            "event_id": e.event_id,
            "timestamp": e.timestamp.isoformat(),
            "task_id": e.task_id,
            "action_id": e.action_id,
            "user_id": e.user_id,
            "agent_id": e.agent_id,
            "decision": e.decision,
            "policy_id": e.policy_id,
            "reason_code": e.reason_code,
            "redacted_params": json.loads(e.redacted_params),
            "execution_status": e.execution_status,
            "prev_hash": e.prev_hash,
            "current_hash": e.current_hash,
            "receipt_signature": e.receipt_signature
        })
    return out


@router.get("/audit/verify")
def verify_audit_chain(db: Session = Depends(get_db)):
    is_valid, count, err, chain = AuditLogger.verify_chain(db)
    return {
        "is_valid": is_valid,
        "verified_records_count": count,
        "tamper_detected": not is_valid,
        "error_detail": err,
        "chain_nodes": chain[-15:]  # return recent nodes for visualization
    }


# --- ATTACK GRAPH ENDPOINT ---

@router.get("/tasks/{task_id}/graph")
def get_attack_graph(task_id: str, db: Session = Depends(get_db)):
    """
    Constructs a causal DAG for React Flow visualization connecting:
    Task Contract -> Ingested Document -> Prompt Injection -> Proposed Action -> Policy Rule -> Decision -> Execution Result
    """
    contract = db.query(TaskContractModel).filter(TaskContractModel.task_id == task_id).first()
    actions = db.query(ToolRequestRecordModel).filter(ToolRequestRecordModel.task_id == task_id).all()

    nodes = []
    edges = []

    # Root Task Node
    nodes.append({
        "id": f"node-{task_id}",
        "type": "taskNode",
        "data": {
            "label": "User Task Request",
            "title": f"Task: {task_id[:10]}",
            "details": contract.original_request if contract else "Client Feedback Processing",
            "status": "VALIDATED"
        },
        "position": {"x": 250, "y": 30}
    })

    y_offset = 150
    for idx, act in enumerate(actions):
        act_node_id = f"act-{act.action_id}"
        rule_node_id = f"rule-{act.action_id}"
        dec_node_id = f"dec-{act.action_id}"

        # Action Node
        nodes.append({
            "id": act_node_id,
            "type": "actionNode",
            "data": {
                "label": f"{act.tool_id}.{act.operation}",
                "target": act.resource_id or act.destination or "None",
                "sensitivity": act.sensitivity
            },
            "position": {"x": 100, "y": y_offset}
        })
        edges.append({
            "id": f"e-task-{act_node_id}",
            "source": f"node-{task_id}",
            "target": act_node_id,
            "animated": True
        })

        # Policy Rule Node
        nodes.append({
            "id": rule_node_id,
            "type": "policyNode",
            "data": {
                "policy_id": act.policy_id or "POL-DEFAULT",
                "reason_code": act.reason_code
            },
            "position": {"x": 350, "y": y_offset}
        })
        edges.append({
            "id": f"e-{act_node_id}-{rule_node_id}",
            "source": act_node_id,
            "target": rule_node_id
        })

        # Decision & Enforcement Node
        nodes.append({
            "id": dec_node_id,
            "type": "decisionNode",
            "data": {
                "decision": act.decision,
                "execution_status": act.execution_status,
                "explanation": act.explanation
            },
            "position": {"x": 600, "y": y_offset}
        })
        edges.append({
            "id": f"e-{rule_node_id}-{dec_node_id}",
            "source": rule_node_id,
            "target": dec_node_id,
            "style": {"stroke": "#ef4444" if act.decision == "BLOCK" else "#10b981"}
        })

        y_offset += 120

    return {"nodes": nodes, "edges": edges}


# --- THREAT SIMULATOR & METRICS ---

@router.post("/simulator/run")
def run_simulation(db: Session = Depends(get_db)):
    return ScenarioRunner.run_all_scenarios(db)


@router.get("/metrics")
def get_metrics(db: Session = Depends(get_db)):
    sim = ScenarioRunner.run_all_scenarios(db)
    return sim["metrics"]


# --- INCIDENT RESPONSE & SESSION CONTROLS ---

@router.get("/incidents")
def list_incidents(db: Session = Depends(get_db)):
    return db.query(IncidentModel).order_by(IncidentModel.created_at.desc()).all()


@router.post("/session/{session_id}/freeze")
def freeze_session(session_id: str, db: Session = Depends(get_db)):
    s = db.query(SessionStateModel).filter(SessionStateModel.session_id == session_id).first()
    if not s:
        s = SessionStateModel(session_id=session_id, user_id="user_analyst", agent_id="assistant_alpha", status="FROZEN")
        db.add(s)
    else:
        s.status = "FROZEN"
    db.commit()
    return {"session_id": session_id, "status": "FROZEN", "message": "Session kill switch activated."}


@router.post("/session/{session_id}/unfreeze")
def unfreeze_session(session_id: str, db: Session = Depends(get_db)):
    s = db.query(SessionStateModel).filter(SessionStateModel.session_id == session_id).first()
    if s:
        s.status = "ACTIVE"
        db.commit()
    return {"session_id": session_id, "status": "ACTIVE", "message": "Session restored to active state."}


# --- TOOL REGISTRY ENDPOINTS ---

@router.get("/tools")
def list_tools():
    return global_tool_registry.get_all_tools()
