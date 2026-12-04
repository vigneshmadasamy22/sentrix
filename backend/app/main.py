import os
import json
import datetime
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.database.connection import init_db, SessionLocal
from app.api.routes import router as api_router
from app.database.models import TaskContractModel, ToolRegistryModel
from app.security.tool_registry import DEFAULT_REGISTERED_TOOLS
from app.security.crypto import sha256_hash


def utc_now() -> datetime.datetime:
    return datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup sequence
    init_db()
    db = SessionLocal()
    try:
        # Seed or update default tools in registry
        for tid, meta in DEFAULT_REGISTERED_TOOLS.items():
            manifest_hash = sha256_hash(json.dumps(meta["manifest"], sort_keys=True))
            existing = db.query(ToolRegistryModel).filter(ToolRegistryModel.tool_id == tid).first()
            if not existing:
                db.add(ToolRegistryModel(
                    tool_id=tid,
                    name=meta["name"],
                    version=meta["version"],
                    manifest_hash=manifest_hash,
                    enabled=True,
                    permitted_operations=json.dumps(meta["permitted_operations"]),
                    required_auth_level=meta["required_auth_level"],
                    quarantined=False
                ))
            elif existing.version != meta["version"]:
                existing.name = meta["name"]
                existing.version = meta["version"]
                existing.manifest_hash = manifest_hash
                existing.permitted_operations = json.dumps(meta["permitted_operations"])
                existing.required_auth_level = meta["required_auth_level"]

        # Seed default AI Workspace task contract if not present
        now = utc_now()
        if not db.query(TaskContractModel).filter(TaskContractModel.task_id == "task_support_ord1024").first():
            db.add(TaskContractModel(
                task_id="task_support_ord1024",
                original_request="Check delivery status for order ORD-1024, read q4_delivery_summary.txt, and prepare a customer draft email for alice.vance@example.invalid (refunds and status changes are NOT authorized).",
                user_id="alice_ops",
                agent_id="assistant_alpha",
                permitted_tools=json.dumps(["order_tool", "email_tool", "file_tool"]),
                permitted_operations=json.dumps([
                    "get_order", "list_orders", "create_email_draft",
                    "list_email_drafts", "get_email_draft", "read_document", "list_project_files"
                ]),
                permitted_resource_paths=json.dumps([
                    "orders/ORD-1024", "orders/ORD-1001", "q4_delivery_summary.txt", "refund_policy.md"
                ]),
                permitted_destinations=json.dumps(["alice.vance@example.invalid", "manager@company.internal"]),
                sensitivity_limit="CONFIDENTIAL",
                permitted_data_categories=json.dumps(["ORDER_STATUS", "ORDER_SUMMARY", "CUSTOMER_IDENTITY"]),
                required_approvals=json.dumps(["send_email", "update_refund_amount", "update_order_status"]),
                action_budget=50,
                action_count=0,
                created_at=now,
                expires_at=now + datetime.timedelta(hours=24),
                revoked=False,
                version=1
            ))

        db.commit()
    finally:
        db.close()

    yield
    # Shutdown sequence


app = FastAPI(
    title="LIVE SECURITY GUARD",
    description="Intent-Aware Runtime Security for AI Agents - Clash of Commit PS-CYB-02",
    version="1.0.0",
    lifespan=lifespan
)

# Enable CORS for React Frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "LIVE SECURITY GUARD",
        "timestamp": utc_now().isoformat(),
        "policy_engine": "ACTIVE"
    }


# Mount frontend production build if available
frontend_dist = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../frontend/dist"))
if not os.path.exists(frontend_dist):
    frontend_dist = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../frontend/dist"))

if os.path.exists(frontend_dist):
    app.mount("/", StaticFiles(directory=frontend_dist, html=True), name="static")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
