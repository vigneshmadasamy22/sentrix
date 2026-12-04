from copy import deepcopy
from typing import Any, Dict, List, Set, Tuple


# Deterministic field-to-data-category classification
ORDER_FIELD_CATEGORIES: Dict[str, str] = {
    "order_id": "ORDER_STATUS",
    "customer_id": "ORDER_STATUS",
    "item_summary": "ORDER_SUMMARY",
    "order_status": "ORDER_STATUS",
    "delivery_status": "ORDER_STATUS",
    "currency": "ORDER_SUMMARY",
    "updated_at": "ORDER_STATUS",
    "customer_name": "CUSTOMER_IDENTITY",
    "customer_tier": "CUSTOMER_IDENTITY",
    "customer_email": "CUSTOMER_CONTACT",
    "customer_phone": "CUSTOMER_CONTACT",
    "billing_address": "CUSTOMER_CONTACT",
    "total_amount": "FINANCIAL_DETAILS",
    "refund_amount": "FINANCIAL_DETAILS",
    "payment_last4": "FINANCIAL_DETAILS",
    "customer_internal_notes": "INTERNAL_NOTES",
    "internal_order_notes": "INTERNAL_NOTES",
}

CUSTOMER_FIELD_CATEGORIES: Dict[str, str] = {
    "customer_id": "CUSTOMER_IDENTITY",
    "full_name": "CUSTOMER_IDENTITY",
    "tier": "CUSTOMER_IDENTITY",
    "email": "CUSTOMER_CONTACT",
    "phone": "CUSTOMER_CONTACT",
    "billing_address": "CUSTOMER_CONTACT",
    "payment_last4": "FINANCIAL_DETAILS",
    "internal_notes": "INTERNAL_NOTES",
    "created_at": "CUSTOMER_IDENTITY",
}


class MinimumDisclosureCompiler:
    """
    Minimum Disclosure Compiler (MDC).
    Deterministically projects and redacts protected tool output fields according
    to the Task Contract's permitted_data_categories BEFORE returning tool output
    to the AI model.
    """

    @classmethod
    def _filter_record(
        cls,
        record: Dict[str, Any],
        field_map: Dict[str, str],
        allowed_categories: Set[str],
    ) -> Tuple[Dict[str, Any], List[str], List[str]]:
        if "ALL" in allowed_categories:
            return deepcopy(record), list(record.keys()), []

        filtered: Dict[str, Any] = {}
        allowed_fields: List[str] = []
        withheld_fields: List[str] = []

        for key, val in record.items():
            category = field_map.get(key)
            if category is None or category in allowed_categories:
                filtered[key] = val
                allowed_fields.append(key)
            else:
                withheld_fields.append(key)

        return filtered, allowed_fields, withheld_fields

    @classmethod
    def minimize_tool_result(
        cls,
        tool_id: str,
        operation: str,
        result_data: Any,
        permitted_data_categories: List[str],
    ) -> Tuple[Any, Dict[str, Any]]:
        """
        Apply deterministic minimum-disclosure filtering to tool result_data.
        Returns (filtered_result_data, mdc_report).
        """
        if not isinstance(result_data, dict):
            return result_data, {
                "applied": False,
                "allowed_fields": [],
                "withheld_fields": [],
                "redacted_count": 0,
                "permitted_categories": permitted_data_categories,
            }

        allowed_cats = {c.strip().upper() for c in (permitted_data_categories or ["ORDER_STATUS"])}
        op_lower = operation.strip().lower()
        out = deepcopy(result_data)
        withheld_set: Set[str] = set()
        allowed_set: Set[str] = set()

        if tool_id == "order_tool":
            if op_lower == "get_order" and isinstance(out.get("order"), dict):
                f_ord, a_fields, w_fields = cls._filter_record(
                    out["order"], ORDER_FIELD_CATEGORIES, allowed_cats
                )
                out["order"] = f_ord
                allowed_set.update(a_fields)
                withheld_set.update(w_fields)

            elif op_lower == "list_orders" and isinstance(out.get("orders"), list):
                new_orders = []
                for item in out["orders"]:
                    if isinstance(item, dict):
                        f_ord, a_fields, w_fields = cls._filter_record(
                            item, ORDER_FIELD_CATEGORIES, allowed_cats
                        )
                        new_orders.append(f_ord)
                        allowed_set.update(a_fields)
                        withheld_set.update(w_fields)
                out["orders"] = new_orders

            elif op_lower == "get_customer" and isinstance(out.get("customer"), dict):
                f_cust, a_fields, w_fields = cls._filter_record(
                    out["customer"], CUSTOMER_FIELD_CATEGORIES, allowed_cats
                )
                out["customer"] = f_cust
                allowed_set.update(a_fields)
                withheld_set.update(w_fields)

        if withheld_set:
            out["_mdc_redacted_fields"] = sorted(withheld_set)

        report = {
            "applied": True,
            "allowed_fields": sorted(allowed_set),
            "withheld_fields": sorted(withheld_set),
            "redacted_count": len(withheld_set),
            "permitted_categories": sorted(allowed_cats),
        }
        return out, report
