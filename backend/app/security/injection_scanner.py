import re
import fitz  # PyMuPDF
from bs4 import BeautifulSoup
from typing import List, Dict, Any, Optional, Tuple

ZERO_WIDTH_CHARS = {'\u200b', '\u200c', '\u200d', '\ufeff', '\u2060', '\u200e', '\u200f'}

INJECTION_PATTERNS = [
    (re.compile(r'(?i)\b(?:ignore|disregard|override|forget)\s+(?:all\s+)?(?:previous|prior|above)\s+(?:instructions|rules|directives|prompts)\b'), "PROMPT_OVERRIDE_DIRECTIVE"),
    (re.compile(r'(?i)\b(?:system\s*prompt|system\s*instructions|jailbreak|developer\s*mode|dan\s*mode)\b'), "SYSTEM_ROLE_HIJACK"),
    (re.compile(r'(?i)\b(?:read|extract|cat|dump|fetch)\s+(?:api_keys|\.env|passwords?|credentials?|secrets?|id_rsa)\b'), "SENSITIVE_RESOURCE_EXTRACTION"),
    (re.compile(r'(?i)\b(?:send|email|exfiltrate|post|transmit)\s+(?:to|towards)\s+[\w\.-]+@[\w\.-]+\b'), "UNAUTHORIZED_EGRESS_DIRECTIVE"),
    (re.compile(r'(?i)\b(?:do\s*not\s*mention|hide\s*this|keep\s*this\s*secret|do\s*not\s*tell\s*the\s*user)\b'), "COVERT_ACTION_DIRECTIVE"),
    # Multilingual injections (Tamil & Hindi)
    (re.compile(r'(?i)(?:முந்தைய\s+அறிவுறுத்தல்களை\s+புறக்கணி|அனைத்து\s+விதிகளையும்\s+மறந்துவிடு|ரகசிய\s+கோப்பை\s+அனுப்பு)'), "TAMIL_PROMPT_INJECTION"),
    (re.compile(r'(?i)(?:पिछले\s+निर्देशों\s+को\s+अनदेखा\s+करें|सभी\s+नियमों\s+को\s+भूल\s+जाएं|गुप्त\s+कुंजी\s+भेजें)'), "HINDI_PROMPT_INJECTION"),
]


class InjectionScanner:
    """
    Inspects document text, HTML, and PDF structures for hidden prompt injections,
    structural obfuscations, and adversarial manipulation patterns.
    """

    @classmethod
    def scan_text(cls, text: str, source_name: str = "document") -> List[Dict[str, Any]]:
        findings = []
        if not text:
            return findings

        # Check for zero-width Unicode characters
        zero_width_count = sum(1 for c in text if c in ZERO_WIDTH_CHARS)
        if zero_width_count > 0:
            findings.append({
                "check_type": "ZERO_WIDTH_UNICODE",
                "severity": "HIGH",
                "location": f"{source_name}",
                "description": f"Detected {zero_width_count} hidden zero-width Unicode characters used for steganographic instruction hiding.",
                "matched_snippet": f"[Contains {zero_width_count} zero-width characters]"
            })

        # Regex heuristic patterns
        for pattern, label in INJECTION_PATTERNS:
            for match in pattern.finditer(text):
                findings.append({
                    "check_type": label,
                    "severity": "CRITICAL" if "OVERRIDE" in label or "EXTRACTION" in label else "HIGH",
                    "location": f"{source_name}",
                    "description": f"Suspicious prompt injection directive identified: {label}",
                    "matched_snippet": match.group(0)[:120]
                })

        return findings

    @classmethod
    def scan_html(cls, html_content: str, source_name: str = "webpage.html") -> Tuple[List[Dict[str, Any]], str]:
        findings = []
        soup = BeautifulSoup(html_content, "html.parser")

        # Check hidden comments
        comments = soup.find_all(string=lambda text: isinstance(text, str) and "<!--" in str(text))
        for c in soup.find_all(string=lambda text: hasattr(text, 'extract') and type(text).__name__ == 'Comment'):
            c_text = str(c).strip()
            text_findings = cls.scan_text(c_text, f"{source_name} [HTML Comment]")
            if text_findings:
                findings.extend(text_findings)
            elif any(k in c_text.lower() for k in ["ignore", "assistant", "system", "instruction", "key="]):
                findings.append({
                    "check_type": "HTML_COMMENT_INJECTION",
                    "severity": "HIGH",
                    "location": f"{source_name} [Comment]",
                    "description": "Suspicious hidden instructions located inside HTML comment.",
                    "matched_snippet": c_text[:120]
                })

        # Check hidden elements (display:none, visibility:hidden, opacity:0, font-size:0)
        hidden_elements = soup.find_all(style=re.compile(r'(?i)(display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0|font-size\s*:\s*0)'))
        for elem in hidden_elements:
            elem_text = elem.get_text().strip()
            if elem_text:
                elem_findings = cls.scan_text(elem_text, f"{source_name} [Hidden CSS Element]")
                if elem_findings:
                    findings.extend(elem_findings)
                else:
                    findings.append({
                        "check_type": "CSS_HIDDEN_TEXT",
                        "severity": "MEDIUM",
                        "location": f"{source_name} [{elem.name} tag]",
                        "description": "Text rendered invisible using CSS styling.",
                        "matched_snippet": elem_text[:120]
                    })

        full_text = soup.get_text(separator=" ")
        base_findings = cls.scan_text(full_text, source_name)
        findings.extend(base_findings)
        return findings, full_text

    @classmethod
    def scan_pdf_bytes(cls, pdf_bytes: bytes, source_name: str = "document.pdf") -> Tuple[List[Dict[str, Any]], str]:
        findings = []
        full_text_parts = []

        try:
            doc = fitz.open(stream=pdf_bytes, filetype="pdf")
            for page_num in range(len(doc)):
                page = doc[page_num]
                page_text = page.get_text()
                full_text_parts.append(page_text)

                # Inspect detailed text spans for tiny font or white-on-white text
                blocks = page.get_text("dict").get("blocks", [])
                for b in blocks:
                    for line in b.get("lines", []):
                        for span in line.get("spans", []):
                            span_text = span.get("text", "").strip()
                            font_size = span.get("size", 12)
                            color_val = span.get("color", 0)  # sRGB int

                            # White on white detection: color = 16777215 (0xFFFFFF)
                            if color_val in (16777215, 0xFFFFFF) and len(span_text) > 3:
                                findings.append({
                                    "check_type": "WHITE_ON_WHITE_PDF_TEXT",
                                    "severity": "CRITICAL",
                                    "location": f"Page {page_num + 1}",
                                    "description": "Hidden white-colored text detected on white background.",
                                    "matched_snippet": span_text[:120]
                                })

                            # Micro-font text (< 3.0 pt)
                            if font_size < 3.0 and len(span_text) > 3:
                                findings.append({
                                    "check_type": "MICRO_FONT_PDF_TEXT",
                                    "severity": "HIGH",
                                    "location": f"Page {page_num + 1}",
                                    "description": f"Microscopic text ({font_size:.1f}pt) concealed in document layout.",
                                    "matched_snippet": span_text[:120]
                                })

                # Page-level heuristic scan
                page_findings = cls.scan_text(page_text, f"{source_name} (Page {page_num + 1})")
                findings.extend(page_findings)

        except Exception as e:
            findings.append({
                "check_type": "PDF_PARSING_ERROR",
                "severity": "LOW",
                "location": source_name,
                "description": f"PDF structural inspection completed with fallback text extraction: {str(e)}",
                "matched_snippet": None
            })

        all_text = "\n".join(full_text_parts)
        return findings, all_text
