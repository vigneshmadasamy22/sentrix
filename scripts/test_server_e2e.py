import os
import sys
import threading
import time
import json
import urllib.request
import uvicorn

# Add backend to path
sys.path.insert(0, r"C:\Users\VIGNESH MADASAMY\Desktop\live-security-guard\backend")
from app.main import app

def run_server():
    uvicorn.run(app, host="127.0.0.1", port=8000, log_level="warning")

t = threading.Thread(target=run_server, daemon=True)
t.start()
time.sleep(2)

def fetch(url, method="GET", data=None):
    req = urllib.request.Request(url, method=method)
    if data is not None:
        req.add_header('Content-Type', 'application/json')
        body = json.dumps(data).encode('utf-8')
    else:
        body = None
    with urllib.request.urlopen(req, data=body) as resp:
        content = resp.read().decode('utf-8')
        return resp.status, content

try:
    # 1. Frontend index.html
    status, text = fetch("http://127.0.0.1:8000/")
    print(f"GET / -> Status: {status}, Length: {len(text)}")
    assert status == 200
    assert "root" in text

    # 2. Health check
    status, text = fetch("http://127.0.0.1:8000/health")
    data = json.loads(text)
    print(f"GET /health -> Status: {status}, Data: {data}")
    assert status == 200

    # 3. Tools API
    status, text = fetch("http://127.0.0.1:8000/api/tools")
    tools = json.loads(text)
    print(f"GET /api/tools -> Status: {status}, Tool Count: {len(tools)}")
    assert len(tools) > 0

    # 4. Simulation Benchmark API
    status, text = fetch("http://127.0.0.1:8000/api/simulator/run", method="POST", data={})
    sim = json.loads(text)
    print(f"POST /api/simulator/run -> Results: {len(sim['results'])}, Prevention: {sim['metrics']['prevention_rate_pct']}%")
    assert sim['metrics']['prevention_rate_pct'] == 100.0

    # 5. Audit Verify API
    status, text = fetch("http://127.0.0.1:8000/api/audit/verify")
    audit = json.loads(text)
    print(f"GET /api/audit/verify -> is_valid: {audit['is_valid']}, Records: {audit['verified_records_count']}")
    assert audit['is_valid'] is True

    print("\n>>> ALL END-TO-END SYSTEM INTEGRATION CHECKS PASSED PERFECTLY! <<<")
except Exception as e:
    import traceback
    traceback.print_exc()
    sys.exit(1)
