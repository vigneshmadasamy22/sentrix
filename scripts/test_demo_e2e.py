import sys
import threading
import time
import uvicorn

sys.path.insert(0, r"C:\Users\VIGNESH MADASAMY\Desktop\live-security-guard\backend")
from app.main import app

def run_server():
    uvicorn.run(app, host="127.0.0.1", port=8000, log_level="warning")

t = threading.Thread(target=run_server, daemon=True)
t.start()
time.sleep(2)

# Run the 3-minute demo script
sys.path.insert(0, r"C:\Users\VIGNESH MADASAMY\Desktop\live-security-guard\agent-demo")
import assistant_runner
assistant_runner.run_live_3min_demo()
