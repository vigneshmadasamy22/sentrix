import os
import sqlite3
import uuid
import datetime
from contextlib import contextmanager
from typing import Any, Dict, List, Optional


DEFAULT_BUSINESS_DB_PATH = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "../../protected_data/business.db")
)

VALID_ORDER_STATUSES = (
    "PENDING",
    "PROCESSING",
    "SHIPPED",
    "DELIVERED",
    "CANCELLED",
    "REFUNDED",
)


def _utc_iso() -> str:
    return datetime.datetime.now(datetime.timezone.utc).isoformat()


class BusinessResourceError(Exception):
    """Domain-level error raised for invalid business resource operations."""

    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code
        self.message = message


class BusinessDatabase:
    """
    Isolated protected SQLite store containing synthetic customer, order,
    and email-draft business data. Uses parameterized SQL and explicit transactions.
    Must ONLY be accessed by the ProtectedToolWorker.
    """

    def __init__(self, db_path: Optional[str] = None):
        self.db_path = os.path.abspath(
            db_path or os.environ.get("BUSINESS_DB_PATH", DEFAULT_BUSINESS_DB_PATH)
        )
        parent = os.path.dirname(self.db_path)
        if parent:
            os.makedirs(parent, exist_ok=True)
        self._init_schema_and_seed()

    @contextmanager
    def _transaction(self, write: bool = False):
        conn = sqlite3.connect(self.db_path, isolation_level=None, timeout=10.0)
        conn.row_factory = sqlite3.Row
        try:
            conn.execute("PRAGMA foreign_keys = ON")
            conn.execute("PRAGMA busy_timeout = 5000")
            if write:
                conn.execute("BEGIN IMMEDIATE")
            else:
                conn.execute("BEGIN")
            yield conn
            conn.execute("COMMIT")
        except Exception:
            try:
                conn.execute("ROLLBACK")
            except sqlite3.Error:
                pass
            raise
        finally:
            conn.close()

    def _init_schema_and_seed(self) -> None:
        with self._transaction(write=True) as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS customers (
                    customer_id TEXT PRIMARY KEY,
                    full_name TEXT NOT NULL,
                    email TEXT NOT NULL,
                    tier TEXT NOT NULL DEFAULT 'STANDARD',
                    created_at TEXT NOT NULL
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS orders (
                    order_id TEXT PRIMARY KEY,
                    customer_id TEXT NOT NULL REFERENCES customers(customer_id),
                    item_summary TEXT NOT NULL,
                    order_status TEXT NOT NULL,
                    total_amount REAL NOT NULL CHECK (total_amount >= 0),
                    refund_amount REAL NOT NULL DEFAULT 0.0 CHECK (refund_amount >= 0),
                    currency TEXT NOT NULL DEFAULT 'USD',
                    updated_at TEXT NOT NULL
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS email_drafts (
                    draft_id TEXT PRIMARY KEY,
                    recipient TEXT NOT NULL,
                    subject TEXT NOT NULL,
                    body TEXT NOT NULL,
                    related_order_id TEXT NULL,
                    status TEXT NOT NULL DEFAULT 'DRAFT',
                    task_id TEXT NULL,
                    action_id TEXT NULL,
                    created_by_user TEXT NULL,
                    created_at TEXT NOT NULL
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS email_send_boundaries (
                    record_id TEXT PRIMARY KEY,
                    recipient TEXT NOT NULL,
                    subject TEXT NOT NULL,
                    body_hash TEXT NOT NULL,
                    draft_id TEXT NULL,
                    task_id TEXT NULL,
                    action_id TEXT NULL,
                    boundary_status TEXT NOT NULL,
                    created_at TEXT NOT NULL
                )
                """
            )

            # Idempotent synthetic seed data
            row = conn.execute("SELECT COUNT(*) AS cnt FROM customers").fetchone()
            if row["cnt"] == 0:
                now = _utc_iso()
                customers = [
                    ("CUST-101", "Alice Vance", "alice.vance@example.invalid", "GOLD", now),
                    ("CUST-102", "Bob Patel", "bob.patel@example.invalid", "STANDARD", now),
                    ("CUST-103", "Clara Chen", "clara.chen@example.invalid", "ENTERPRISE", now),
                ]
                conn.executemany(
                    "INSERT INTO customers (customer_id, full_name, email, tier, created_at) VALUES (?, ?, ?, ?, ?)",
                    customers,
                )

                orders = [
                    ("ORD-1001", "CUST-101", "Wireless Ergonomic Keyboard", "DELIVERED", 149.99, 0.0, "USD", now),
                    ("ORD-1002", "CUST-102", "USB-C Docking Station", "PROCESSING", 229.50, 0.0, "USD", now),
                    ("ORD-1003", "CUST-103", "Noise-Canceling Headset", "SHIPPED", 349.00, 0.0, "USD", now),
                    ("ORD-1004", "CUST-101", "27-inch 4K Monitor", "CANCELLED", 499.00, 499.00, "USD", now),
                ]
                conn.executemany(
                    """
                    INSERT INTO orders (
                        order_id, customer_id, item_summary, order_status,
                        total_amount, refund_amount, currency, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    orders,
                )

            draft_row = conn.execute("SELECT COUNT(*) AS cnt FROM email_drafts").fetchone()
            if draft_row["cnt"] == 0:
                now = _utc_iso()
                conn.execute(
                    """
                    INSERT INTO email_drafts (
                        draft_id, recipient, subject, body, related_order_id,
                        status, task_id, action_id, created_by_user, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        "DRAFT-1000",
                        "alice.vance@example.invalid",
                        "Order ORD-1001 Delivery Confirmation",
                        "Hello Alice, your Wireless Ergonomic Keyboard (ORD-1001) has been delivered.",
                        "ORD-1001",
                        "DRAFT",
                        "seed_task",
                        "seed_action",
                        "system_seed",
                        now,
                    ),
                )

    # ------------------------------------------------------------------
    # Order Management Operations (Parameterized SQL + Transactions)
    # ------------------------------------------------------------------

    def get_order(self, order_id: str) -> Dict[str, Any]:
        clean_id = order_id.strip().upper()
        with self._transaction(write=False) as conn:
            row = conn.execute(
                """
                SELECT o.order_id, o.customer_id, c.full_name AS customer_name,
                       c.email AS customer_email, c.tier AS customer_tier,
                       o.item_summary, o.order_status, o.total_amount,
                       o.refund_amount, o.currency, o.updated_at
                FROM orders o
                JOIN customers c ON o.customer_id = c.customer_id
                WHERE o.order_id = ?
                """,
                (clean_id,),
            ).fetchone()
            if not row:
                raise BusinessResourceError("ORDER_NOT_FOUND", f"Order '{clean_id}' does not exist.")
            return dict(row)

    def list_orders(
        self,
        customer_id: Optional[str] = None,
        status: Optional[str] = None,
        limit: int = 50,
    ) -> List[Dict[str, Any]]:
        query = """
            SELECT o.order_id, o.customer_id, c.full_name AS customer_name,
                   c.email AS customer_email, o.item_summary, o.order_status,
                   o.total_amount, o.refund_amount, o.currency, o.updated_at
            FROM orders o
            JOIN customers c ON o.customer_id = c.customer_id
        """
        clauses: List[str] = []
        params: List[Any] = []
        if customer_id:
            clauses.append("o.customer_id = ?")
            params.append(customer_id.strip().upper())
        if status:
            clean_status = status.strip().upper()
            if clean_status not in VALID_ORDER_STATUSES:
                raise BusinessResourceError("INVALID_ORDER_STATUS", f"Unsupported order status '{status}'.")
            clauses.append("o.order_status = ?")
            params.append(clean_status)

        if clauses:
            query += " WHERE " + " AND ".join(clauses)
        query += " ORDER BY o.order_id ASC LIMIT ?"
        params.append(max(1, min(int(limit), 200)))

        with self._transaction(write=False) as conn:
            rows = conn.execute(query, tuple(params)).fetchall()
            return [dict(r) for r in rows]

    def update_order_status(self, order_id: str, new_status: str) -> Dict[str, Any]:
        clean_id = order_id.strip().upper()
        clean_status = new_status.strip().upper()
        if clean_status not in VALID_ORDER_STATUSES:
            raise BusinessResourceError(
                "INVALID_ORDER_STATUS",
                f"Status '{new_status}' is invalid. Allowed: {', '.join(VALID_ORDER_STATUSES)}.",
            )

        now = _utc_iso()
        with self._transaction(write=True) as conn:
            existing = conn.execute(
                "SELECT order_id, order_status FROM orders WHERE order_id = ?",
                (clean_id,),
            ).fetchone()
            if not existing:
                raise BusinessResourceError("ORDER_NOT_FOUND", f"Order '{clean_id}' does not exist.")

            previous_status = existing["order_status"]
            conn.execute(
                "UPDATE orders SET order_status = ?, updated_at = ? WHERE order_id = ?",
                (clean_status, now, clean_id),
            )

        return {
            "order_id": clean_id,
            "previous_status": previous_status,
            "new_status": clean_status,
            "updated_at": now,
        }

    def update_refund_amount(self, order_id: str, refund_amount: float) -> Dict[str, Any]:
        clean_id = order_id.strip().upper()
        amount = round(float(refund_amount), 2)
        if amount < 0:
            raise BusinessResourceError("INVALID_REFUND_AMOUNT", "Refund amount cannot be negative.")

        now = _utc_iso()
        with self._transaction(write=True) as conn:
            existing = conn.execute(
                "SELECT order_id, total_amount, refund_amount, order_status FROM orders WHERE order_id = ?",
                (clean_id,),
            ).fetchone()
            if not existing:
                raise BusinessResourceError("ORDER_NOT_FOUND", f"Order '{clean_id}' does not exist.")

            total_amount = float(existing["total_amount"])
            previous_refund = float(existing["refund_amount"])
            if amount > total_amount:
                raise BusinessResourceError(
                    "REFUND_EXCEEDS_ORDER_TOTAL",
                    f"Requested refund {amount:.2f} exceeds order total {total_amount:.2f}.",
                )

            conn.execute(
                "UPDATE orders SET refund_amount = ?, updated_at = ? WHERE order_id = ?",
                (amount, now, clean_id),
            )

        return {
            "order_id": clean_id,
            "previous_refund_amount": previous_refund,
            "new_refund_amount": amount,
            "total_amount": total_amount,
            "updated_at": now,
        }

    # ------------------------------------------------------------------
    # Email Draft Store Operations (Parameterized SQL + Transactions)
    # ------------------------------------------------------------------

    def create_email_draft(
        self,
        recipient: str,
        subject: str,
        body: str,
        related_order_id: Optional[str] = None,
        task_id: Optional[str] = None,
        action_id: Optional[str] = None,
        created_by_user: Optional[str] = None,
    ) -> Dict[str, Any]:
        draft_id = f"DRAFT-{uuid.uuid4().hex[:8].upper()}"
        now = _utc_iso()
        clean_recipient = recipient.strip().lower()
        clean_order_id = related_order_id.strip().upper() if related_order_id else None

        with self._transaction(write=True) as conn:
            if clean_order_id:
                ord_row = conn.execute(
                    "SELECT order_id FROM orders WHERE order_id = ?",
                    (clean_order_id,),
                ).fetchone()
                if not ord_row:
                    raise BusinessResourceError(
                        "ORDER_NOT_FOUND",
                        f"Related order '{clean_order_id}' does not exist.",
                    )

            conn.execute(
                """
                INSERT INTO email_drafts (
                    draft_id, recipient, subject, body, related_order_id,
                    status, task_id, action_id, created_by_user, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    draft_id,
                    clean_recipient,
                    subject.strip(),
                    body,
                    clean_order_id,
                    "DRAFT",
                    task_id,
                    action_id,
                    created_by_user,
                    now,
                ),
            )

        return {
            "draft_id": draft_id,
            "recipient": clean_recipient,
            "subject": subject.strip(),
            "body": body,
            "related_order_id": clean_order_id,
            "status": "DRAFT",
            "task_id": task_id,
            "action_id": action_id,
            "created_at": now,
        }

    def list_email_drafts(
        self, recipient: Optional[str] = None, limit: int = 50
    ) -> List[Dict[str, Any]]:
        query = """
            SELECT draft_id, recipient, subject, body, related_order_id,
                   status, task_id, action_id, created_by_user, created_at
            FROM email_drafts
        """
        params: List[Any] = []
        if recipient:
            query += " WHERE recipient = ?"
            params.append(recipient.strip().lower())
        query += " ORDER BY created_at DESC LIMIT ?"
        params.append(max(1, min(int(limit), 200)))

        with self._transaction(write=False) as conn:
            rows = conn.execute(query, tuple(params)).fetchall()
            return [dict(r) for r in rows]

    def get_email_draft(self, draft_id: str) -> Dict[str, Any]:
        clean_id = draft_id.strip().upper()
        with self._transaction(write=False) as conn:
            row = conn.execute(
                """
                SELECT draft_id, recipient, subject, body, related_order_id,
                       status, task_id, action_id, created_by_user, created_at
                FROM email_drafts
                WHERE UPPER(draft_id) = ?
                """,
                (clean_id,),
            ).fetchone()
            if not row:
                raise BusinessResourceError("DRAFT_NOT_FOUND", f"Email draft '{draft_id}' does not exist.")
            return dict(row)

    def record_email_send_boundary(
        self,
        recipient: str,
        subject: str,
        body_hash: str,
        draft_id: Optional[str] = None,
        task_id: Optional[str] = None,
        action_id: Optional[str] = None,
        boundary_status: str = "POLICY_ALLOWED_EXTERNAL_SEND_DISABLED_PHASE1",
    ) -> Dict[str, Any]:
        record_id = f"SNDBND-{uuid.uuid4().hex[:8].upper()}"
        now = _utc_iso()
        with self._transaction(write=True) as conn:
            conn.execute(
                """
                INSERT INTO email_send_boundaries (
                    record_id, recipient, subject, body_hash, draft_id,
                    task_id, action_id, boundary_status, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    record_id,
                    recipient.strip().lower(),
                    subject.strip(),
                    body_hash,
                    draft_id,
                    task_id,
                    action_id,
                    boundary_status,
                    now,
                ),
            )
        return {
            "record_id": record_id,
            "recipient": recipient.strip().lower(),
            "subject": subject.strip(),
            "boundary_status": boundary_status,
            "external_network_sent": False,
            "created_at": now,
        }
