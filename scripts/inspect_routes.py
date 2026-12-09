import re

with open(r'C:\Users\VIGNESH MADASAMY\Desktop\live-security-guard\backend\app\api\routes.py', 'r', encoding='utf-8') as f:
    text = f.read()

matches = re.findall(r'@router\.(get|post|put|delete)\("([^"]+)"', text)
for m, r in matches:
    print(f'{m.upper():6} {r}')
