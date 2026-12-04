"""
Official MCP (Model Context Protocol) v2.3.0 Server Integration for LIVE SECURITY GUARD.
Exposes ONLY guarded protected tools routed exclusively through SecurityGatewayService.
Direct access to BusinessDatabase, SandboxFileStore, or ProtectedToolWorker is never exposed.
"""
import json
import uuid
from typing import Any, Dict, List, Optional

from mcp.server import MCPServer

from app.database.connection import SessionLocal
from app.gateway.service import global_security_gateway
from app.security.schemas import ToolRequest


def create_guarded_mcp_server(
    default_agent_id: str = "assistant_alpha",
) -> MCPServer:
    """Create an MCPServer instance whose tools are strictly gated by SecurityGatewayService."""
    mcp = MCPServer(
        name="live-security-guard",
        version="2.0.0",
        instructions=(
            "Every tool invocation requires a valid server-issued task_id and is independently "
            "evaluated and enforced by the LIVE SECURITY GUARD Security Gateway."
        ),
    )

    def _run_via_gateway(
        task_id: str,
        tool_id: str,
        operation: str,
        parameters: Dict[str, Any],
        resource_id: Optional[str] = None,
        destination: Optional[str] = None,
        session_id: str = "sess-mcp",
    ) -> str:
        db = SessionLocal()
        try:
            req = ToolRequest(
                action_id=f"act-mcp-{uuid.uuid4().hex[:10]}",
                task_id=task_id,
                session_id=session_id,
                agent_id=default_agent_id,
                tool_id=tool_id,
                operation=operation,
                resource_id=resource_id,
                destination=destination,
                parameters=parameters,
            )
            res = global_security_gateway.execute_request(
                db=db,
                req=req,
                authenticated_agent_id=default_agent_id,
            )
            return json.dumps(
                {
                    "action_id": res.action_id,
                    "decision": res.decision.value,
                    "executed": res.executed,
                    "status": res.status,
                    "reason_code": res.reason_code,
                    "result_data": res.result_data,
                    "error_message": res.error_message,
                },
                default=str,
            )
        finally:
            db.close()

    @mcp.tool(name="order_get", description="Read a customer order by order_id under Task Contract scope.")
    def order_get(task_id: str, order_id: str, session_id: str = "sess-mcp") -> str:
        return _run_via_gateway(
            task_id=task_id,
            tool_id="order_tool",
            operation="get_order",
            resource_id=f"orders/{order_id}",
            parameters={"order_id": order_id},
            session_id=session_id,
        )

    @mcp.tool(name="order_list", description="List orders filtered by optional customer_id or status.")
    def order_list(
        task_id: str,
        customer_id: Optional[str] = None,
        status: Optional[str] = None,
        session_id: str = "sess-mcp",
    ) -> str:
        params: Dict[str, Any] = {}
        if customer_id:
            params["customer_id"] = customer_id
        if status:
            params["status"] = status
        return _run_via_gateway(
            task_id=task_id,
            tool_id="order_tool",
            operation="list_orders",
            resource_id="orders",
            parameters=params,
            session_id=session_id,
        )

    @mcp.tool(name="order_update_status", description="Update order fulfillment status (requires task authorization).")
    def order_update_status(
        task_id: str, order_id: str, new_status: str, session_id: str = "sess-mcp"
    ) -> str:
        return _run_via_gateway(
            task_id=task_id,
            tool_id="order_tool",
            operation="update_order_status",
            resource_id=f"orders/{order_id}",
            parameters={"order_id": order_id, "new_status": new_status},
            session_id=session_id,
        )

    @mcp.tool(name="order_update_refund", description="Update refund_amount on an order (requires strict approval).")
    def order_update_refund(
        task_id: str, order_id: str, refund_amount: float, session_id: str = "sess-mcp"
    ) -> str:
        return _run_via_gateway(
            task_id=task_id,
            tool_id="order_tool",
            operation="update_refund_amount",
            resource_id=f"orders/{order_id}",
            parameters={"order_id": order_id, "refund_amount": refund_amount},
            session_id=session_id,
        )

    @mcp.tool(name="email_create_draft", description="Create a local email draft to an allowlisted recipient.")
    def email_create_draft(
        task_id: str,
        to: str,
        subject: str,
        body: str,
        related_order_id: Optional[str] = None,
        session_id: str = "sess-mcp",
    ) -> str:
        params: Dict[str, Any] = {"to": to, "subject": subject, "body": body}
        if related_order_id:
            params["related_order_id"] = related_order_id
        return _run_via_gateway(
            task_id=task_id,
            tool_id="email_tool",
            operation="create_email_draft",
            destination=to,
            parameters=params,
            session_id=session_id,
        )

    @mcp.tool(name="file_read_document", description="Read an authorized document inside the sandbox root.")
    def file_read_document(task_id: str, path: str, session_id: str = "sess-mcp") -> str:
        return _run_via_gateway(
            task_id=task_id,
            tool_id="file_tool",
            operation="read_document",
            resource_id=path,
            parameters={"path": path},
            session_id=session_id,
        )

    @mcp.tool(name="calendar_list_events", description="List events in the local calendar store.")
    def calendar_list_events(task_id: str, session_id: str = "sess-mcp") -> str:
        return _run_via_gateway(
            task_id=task_id,
            tool_id="calendar_tool",
            operation="list_events",
            parameters={},
            session_id=session_id,
        )

    return mcp


if __name__ == "__main__":
    server = create_guarded_mcp_server()
    server.run(transport="stdio")
