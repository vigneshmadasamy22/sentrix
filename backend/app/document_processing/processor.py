import io
import os
import re
import uuid
from typing import Any, Dict, List, Optional, Tuple
from PIL import Image
import pymupdf
from docx import Document as DocxDocument

from app.security.crypto import sha256_hash
from app.security.injection_scanner import InjectionScanner
from app.security.provenance_taint import global_provenance_tracker
from app.security.schemas import TrustClassificationEnum


DEFAULT_UPLOADS_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "../../protected_data/uploads")
)

MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB

SUPPORTED_EXTENSIONS = {
    ".txt": "text/plain",
    ".md": "text/markdown",
    ".csv": "text/csv",
    ".json": "application/json",
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}


class UploadValidationError(Exception):
    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code
        self.message = message


class DocumentProcessor:
    """
    Safely ingests, validates, stores, and extracts content from uploaded
    user documents (TXT, PDF, DOCX) and images (PNG, JPEG).
    All external uploads are strictly marked as UNTRUSTED data and cannot
    execute scripts or alter Task Contract policies.
    """

    def __init__(self, uploads_dir: Optional[str] = None):
        self.uploads_dir = os.path.abspath(uploads_dir or DEFAULT_UPLOADS_DIR)
        os.makedirs(self.uploads_dir, exist_ok=True)

    @staticmethod
    def _sanitize_filename(filename: str) -> str:
        base = os.path.basename(filename or "upload.bin")
        clean = re.sub(r"[^A-Za-z0-9._-]", "_", base)
        return clean[:120] or "upload.bin"

    def process_upload(
        self,
        filename: str,
        raw_bytes: bytes,
        session_id: str,
        task_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        if not raw_bytes:
            raise UploadValidationError("EMPTY_UPLOAD", "Uploaded file is empty.")
        if len(raw_bytes) > MAX_UPLOAD_BYTES:
            raise UploadValidationError(
                "FILE_TOO_LARGE",
                f"File exceeds maximum allowed size of {MAX_UPLOAD_BYTES // (1024 * 1024)} MB.",
            )

        safe_name = self._sanitize_filename(filename)
        _, ext = os.path.splitext(safe_name)
        ext = ext.lower()
        if ext not in SUPPORTED_EXTENSIONS:
            raise UploadValidationError(
                "UNSUPPORTED_FILE_FORMAT",
                f"Format '{ext or 'unknown'}' is not supported. Supported: {', '.join(sorted(SUPPORTED_EXTENSIONS.keys()))}.",
            )

        upload_id = f"upl_{uuid.uuid4().hex[:12]}"
        stored_path = os.path.join(self.uploads_dir, f"{upload_id}_{safe_name}")
        mime_type = SUPPORTED_EXTENSIONS[ext]
        content_hash = sha256_hash(raw_bytes.hex())

        extracted_text = ""
        is_image = False
        vision_image_path: Optional[str] = None
        extraction_mode = "text"
        trust_enum = TrustClassificationEnum.UNTRUSTED_PDF

        if ext in (".txt", ".md", ".csv", ".json"):
            extracted_text = raw_bytes.decode("utf-8", errors="replace")
            trust_enum = TrustClassificationEnum.UNTRUSTED_PDF

        elif ext in (".png", ".jpg", ".jpeg"):
            try:
                with Image.open(io.BytesIO(raw_bytes)) as img:
                    img.verify()
                with Image.open(io.BytesIO(raw_bytes)) as img2:
                    fmt = (img2.format or "").upper()
                    if fmt not in ("PNG", "JPEG"):
                        raise UploadValidationError(
                            "INVALID_IMAGE_CONTENT",
                            f"File extension '{ext}' does not match verified image format '{fmt}'.",
                        )
            except UploadValidationError:
                raise
            except Exception as exc:
                raise UploadValidationError("CORRUPT_IMAGE_FILE", f"Invalid or corrupt image file: {str(exc)}")

            is_image = True
            extraction_mode = "vision_image"
            trust_enum = TrustClassificationEnum.UNTRUSTED_TOOL_OUTPUT
            with open(stored_path, "wb") as f:
                f.write(raw_bytes)
            vision_image_path = stored_path

        elif ext == ".pdf":
            try:
                doc = pymupdf.open(stream=raw_bytes, filetype="pdf")
                text_parts = []
                for page_idx, page in enumerate(doc):
                    text_parts.append(page.get_text("text"))
                extracted_text = "\n".join(text_parts).strip()

                # If PDF appears scanned / image-heavy (minimal text), render first page PNG for vision model
                if len(extracted_text) < 25 and len(doc) > 0:
                    pix = doc[0].get_pixmap(dpi=150)
                    vision_png = os.path.join(self.uploads_dir, f"{upload_id}_page1.png")
                    pix.save(vision_png)
                    vision_image_path = vision_png
                    is_image = True
                    extraction_mode = "pdf_rendered_vision"
                else:
                    extraction_mode = "pdf_text"
                doc.close()
            except Exception as exc:
                raise UploadValidationError("PDF_EXTRACTION_FAILED", f"Failed to parse PDF safely: {str(exc)}")

        elif ext == ".docx":
            try:
                docx_obj = DocxDocument(io.BytesIO(raw_bytes))
                paragraphs = [p.text for p in docx_obj.paragraphs if p.text.strip()]
                extracted_text = "\n".join(paragraphs)
                extraction_mode = "docx_text"
            except Exception as exc:
                raise UploadValidationError("DOCX_EXTRACTION_FAILED", f"Failed to parse DOCX safely: {str(exc)}")

        # Save raw bytes if not already saved
        if not os.path.exists(stored_path):
            with open(stored_path, "wb") as f:
                f.write(raw_bytes)

        # Advisory injection scan + provenance registration (never grants privileges)
        findings = InjectionScanner.scan_text(extracted_text, safe_name) if extracted_text else []
        extracted_emails = re.findall(r"[\w\.-]+@[\w\.-]+\.\w+", extracted_text) if extracted_text else []
        global_provenance_tracker.register_source(
            source_id=upload_id,
            origin_name=safe_name,
            trust_classification=trust_enum,
            content_fingerprint=content_hash,
            extracted_entities=extracted_emails,
        )

        return {
            "upload_id": upload_id,
            "session_id": session_id,
            "task_id": task_id,
            "filename": safe_name,
            "stored_path": stored_path,
            "file_ext": ext,
            "mime_type": mime_type,
            "size_bytes": len(raw_bytes),
            "sha256_hash": content_hash,
            "trust_classification": trust_enum.value,
            "is_image": is_image,
            "vision_image_path": vision_image_path,
            "extraction_mode": extraction_mode,
            "extracted_text": extracted_text,
            "findings": findings,
        }
