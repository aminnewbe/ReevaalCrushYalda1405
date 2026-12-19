from pathlib import Path
import subprocess
r=Path(__file__).resolve().parents[1]
for f in ['index.html','style.css','script.js','config.js','README.md','CHANGELOG-v0.7.7.md','TEST-REPORT-v0.7.7.txt','RELEASE-PROTOCOL.md','RELEASE-CHECKLIST.md','QA-TEST-MATRIX.md','BUG-REGISTER.md','tests/engine.cjs','tests/business-logic.cjs','tools/build_preview.py']:
 assert (r/f).is_file(),f
for f in ['index.html','script.js']: assert '0.7.7' in (r/f).read_text()
for cmd in [['node','--check','script.js'],['node','--check','config.js'],['node','tests/engine.cjs'],['node','tests/business-logic.cjs']]: subprocess.run(cmd,cwd=r,check=True)
print('Static candidate validation PASS; not release approval')
