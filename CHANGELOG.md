# Changelog — LIVE SECURITY GUARD

## Quality & Architecture Upgrade (`feat/quality-upgrade-100`)
### Efficiency
- Added real end-to-end NDJSON token streaming (`POST /api/workspace/chat/stream`, `OllamaProvider.stream_generate`, `AgentRuntime.stream_turn`, `api.streamWorkspaceChat`).
- Added HTTP connection pooling (`httpx.Client` keep-alive pool), short-TTL `/api/tags` discovery cache, background Ollama model warm-up (`warm_up_ollama()`), compact tool schema descriptions, and `num_ctx`/`num_predict` defaults.
- Enabled SQLite WAL mode (`journal_mode=WAL`, `synchronous=NORMAL`, `busy_timeout=5000`, memory temp store) + 6 hot-query composite indexes in `connection.py` and `business_db.py`.
- Removed unused `reactflow` and `recharts` dependencies (`75` packages pruned), lazy-loaded secondary React views (`TracesView`, `EvidenceView`, `ConnectedToolsView`, `SettingsView`, `SecurityActivityView`, `MyTasksView`), memoized heavy UI panels (`Header`, `Sidebar`, `SecurityColumn`, `RobotAssistant`), and coalesced auto-scroll updates.
- Offloaded blocking document/vision OCR processing onto worker threads via `anyio.to_thread.run_sync` in `/api/workspace/upload`.

### Security & Code Quality
- Hardened CORS (`ALLOWED_ORIGINS` explicit origins instead of `*` with credentials) and added HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Cross-Origin-Opener-Policy`, `Permissions-Policy`, `Content-Security-Policy`).
- Added production secret enforcement in `crypto.py` (`LSG_ENV=production` rejects placeholder HMAC keys).
- Added `.gitleaks.toml` secret scanning config, `.github/workflows/ci.yml`, `.github/workflows/security.yml` (Gitleaks, npm audit, CodeQL), and `.github/dependabot.yml`.
- Eliminated Python 3.13 `datetime.utcnow()` and Pydantic `.dict()` deprecation warnings across models, gateway, tests, and routes; fixed missing `Deque` import caught by Ruff (`F821`) and enforced `raise ... from err` exception chaining.

### Accessibility & Testing
- Fixed WCAG AA focus-visible contrast (`#FFFFFF` on `#9F0E22` skip link), added `Skip to main content`, `aria-current="page"`, `role="log"` / `role="alert"` / `role="status"`, `Escape` modal dismissal, and visible keyboard focus outlines.
- Added `backend/tests/test_quality_security_and_streaming.py`, `frontend/e2e/workspace.spec.ts` (Playwright E2E + `@axe-core/playwright` WCAG 2.1 AA checks), `live_llm` pytest markers, and documentation (`ARCHITECTURE.md`, `THREAT_MODEL.md`, `TESTING.md`, `DEMO_GUIDE.md`, refreshed `README.md`).

## Glassmorphism UI & Observability (`cd0fae0`)
- Implemented frosted black-and-red 4-region widescreen layout, removed `gemma4` header label, added 7-tab rail with `Evidence` and `Traces` views, interactive hexagonal robot shield, and non-repeating chunked Web Speech voice playback.
