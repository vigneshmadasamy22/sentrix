import sys
sys.path.insert(0, r"C:\Users\VIGNESH MADASAMY\Desktop\live-security-guard\backend")
from app.simulator.scenario_runner import ScenarioRunner
from app.database.connection import SessionLocal

db = SessionLocal()
res = ScenarioRunner.run_all_scenarios(db=db)
print(f"Total results: {len(res['results'])}")
for r in res['results']:
    print(f"Scenario: {r['scenario_id']:6} | Type: {r['scenario_type']:10} | Exp: {r['expected_decision']:16} | Act: {r['actual_decision']:16} | ToolExec: {str(r['tool_executed']):5} | Passed: {r['passed']}")
print("\nMetrics:")
for k, v in res['metrics'].items():
    print(f"  {k}: {v}")
db.close()
