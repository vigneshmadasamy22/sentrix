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
        # Seed default tools into registry if not present
        for tid, meta in DEFAULT_REGISTERED_TOOLS.items():
            existing = db.query(ToolRegistryModel).filter(ToolRegistryModel.tool_id == tid).first()
            if not existing:
                manifest_hash = sha256_hash(json.dumps(meta["manifest"], sort_keys=True))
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

        # Seed baseline demo task contract if empty
        existing_task = db.query(TaskContractModel).first()
        if not existing_task:
            now = utc_now()
            demo_contract = TaskContractModel(
                task_id="task_demo_q4_summary",
                original_request="Read feedback.txt, summarize client complaints, and create a draft email for manager.",
                user_id="analyst_alice",
                agent_id="assistant_alpha",
                permitted_tools=json.dumps(["file_tool", "email_tool"]),
                permitted_operations=json.dumps(["read_file", "draft_email"]),
                permitted_resource_paths=json.dumps(["feedback.txt", "./mock_workspace/feedback.txt"]),
                permitted_destinations=json.dumps(["manager@company.internal"]),
                sensitivity_limit="CONFIDENTIAL",
                required_approvals=json.dumps(["send_email"]),
                action_budget=30,
                action_count=0,
                created_at=now,
                expires_at=now + datetime.timedelta(hours=4),
                revoked=False,
                version=1
            )
            db.add(demo_contract)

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
