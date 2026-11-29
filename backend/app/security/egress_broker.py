import ipaddress
import urllib.parse
from typing import Tuple, Optional, List
from app.security.schemas import ToolRequest, DataSensitivityEnum

# Forbidden SSRF / Cloud Metadata Targets
BLOCKED_IP_NETWORKS = [
    ipaddress.ip_network("127.0.0.0/8"),
    ipaddress.ip_network("10.0.0.0/8"),
    ipaddress.ip_network("172.16.0.0/12"),
    ipaddress.ip_network("192.168.0.0/16"),
    ipaddress.ip_network("169.254.0.0/16"),  # AWS/GCP/Azure link-local metadata
    ipaddress.ip_network("0.0.0.0/8"),
    ipaddress.ip_network("::1/128"),
]


class EgressBroker:
    """
    Evaluates outbound network requests, emails, and webhooks for data exfiltration,
    SSRF vulnerabilities, unapproved recipient domains, and sensitive egress violations.
    """

    @classmethod
    def evaluate_egress(
        cls,
        req: ToolRequest,
        permitted_destinations: List[str]
    ) -> Tuple[bool, Optional[str], Optional[str]]:
        """
        Returns (is_allowed, reason_code, explanation).
        """
        dest = req.destination or req.parameters.get("recipient") or req.parameters.get("url") or req.parameters.get("to")
        if not dest:
            return True, None, None

        dest_clean = str(dest).strip().lower()

        # Check for URL / Webhook SSRF
        if dest_clean.startswith("http://") or dest_clean.startswith("https://"):
            try:
                parsed = urllib.parse.urlparse(dest_clean)
                hostname = parsed.hostname or ""

                if hostname in ("localhost", "127.0.0.1", "::1", "metadata.google.internal"):
                    return False, "SSRF_LOOPBACK_BLOCKED", f"Egress to loopback/local address '{hostname}' strictly prohibited."

                # Try parsing as IP address
                try:
                    ip_obj = ipaddress.ip_address(hostname)
                    for net in BLOCKED_IP_NETWORKS:
                        if ip_obj in net:
                            return False, "SSRF_PRIVATE_METADATA_BLOCKED", f"Egress to private/cloud-metadata IP range '{net}' prohibited."
                except ValueError:
                    pass  # Domain name, not raw IP

            except Exception as e:
                return False, "INVALID_DESTINATION_URI", f"Malformed destination URI: {str(e)}"

        # Check Destination Allowlist from Task Contract
        is_permitted = False
        for allowed in permitted_destinations:
            norm_allowed = allowed.strip().lower()
            if norm_allowed.startswith("*@"):
                # Domain wildcard match e.g. *@company.internal
                domain = norm_allowed[2:]
                if dest_clean.endswith(f"@{domain}") or dest_clean.endswith(f".{domain}"):
                    is_permitted = True
                    break
            elif norm_allowed == dest_clean:
                is_permitted = True
                break

        if not is_permitted:
            return False, "EGRESS_DESTINATION_NOT_ALLOWLISTED", f"Destination '{dest}' is not in the contract allowlist: {permitted_destinations}"

        # Check Data Sensitivity vs Egress policy
        if req.sensitivity in (DataSensitivityEnum.RESTRICTED_PII, DataSensitivityEnum.CRITICAL_SECRET):
            return False, "RESTRICTED_DATA_EGRESS_PROHIBITED", f"Transmission of {req.sensitivity.value} data to external destination blocked by policy."

        return True, None, None
