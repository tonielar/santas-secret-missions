#!/usr/bin/env python3
"""Disable all local owner activation in the public gift release only.
The development source retains its isolated owner QA workflow.
Run before build.py; fail closed if the source changes unexpectedly.
"""
from pathlib import Path
import json
root = Path(__file__).resolve().parents[1]
patches = json.loads("{\"index.html\":[[\"<script>\\n/* Owner-only convenience, not a security boundary: local switch affects this device only. */\\ntry {\\n  if (localStorage.getItem('paper-village-owner-test-2026') === 'on') document.body.dataset.mode = 'test';\\n} catch (_) {}\\n</script>\\n\",\"\"]],\"app.js\":[[\"  const LOCAL_TEST = (() => { try { return localStorage.getItem(OWNER_TEST_KEY) === 'on'; } catch (_) { return false; } })();\",\"  const LOCAL_TEST = false;\"],[\"  let secretTaps = 0;\\n  let secretTapTime = 0;\\n  function ownerTap() {\\n    if (LOCAL_TEST) return;\\n    if (performance.now() - secretTapTime > 3000) secretTaps = 0;\\n    if (!secretTaps) secretTapTime = performance.now();\\n    if (++secretTaps < 5) return;\\n    secretTaps = 0;\\n    try {\\n      localStorage.setItem(OWNER_TEST_KEY, 'on');\\n      location.reload();\\n    } catch (_) { toast('Test mode requires browser storage. Try a normal browser window.'); }\\n  }\\n  $('tester-secret').addEventListener('click', ownerTap);\\n  $('invitation-moon').addEventListener('click', ownerTap);\\n\",\"\"],[\"setElf, elfLabels: lang => elfCopy[lang], ownerTap,\",\"setElf, elfLabels: lang => elfCopy[lang],\"]],\"village/main.js\":[[\"  // A transparent, touch-friendly target follows the visible crescent in the 3D scene.\\n  const moon = document.createElement('span');\\n  moon.id = 'square-moon';\\n  moon.hidden = true;\\n  moon.setAttribute('aria-hidden', 'true');\\n  ui.shell.querySelector('#v-stage').append(moon);\\n  moon.addEventListener('click', api.ownerTap);\\n\",\"\"]],\"village/world.js\":[[\"    moonTap = document.querySelector('#square-moon'),\\n\",\"\"],[\"    // Track the actual Welcome Square moon as the central camera rotates and zooms.\\n    scenery.ownerMoon.getWorldPosition(projection);\\n    projection.project(camera);\\n    moonTap.hidden = stop !== 0 || zoom !== 0 || Math.abs(projection.x) > 1 || Math.abs(projection.y) > 1 || projection.z < -1 || projection.z > 1;\\n    if (!moonTap.hidden) {\\n      moonTap.style.left = (projection.x + 1) * 50 + '%';\\n      moonTap.style.top = (1 - projection.y) * 50 + '%';\\n    }\\n\",\"\"]],\"village/village.css\":[[\"#square-moon{position:absolute;width:48px;height:48px;transform:translate(-50%,-50%);z-index:5;touch-action:manipulation;user-select:none}\\n#square-moon[hidden]{display:none}\\n\",\"\"]],\"village/invitation.css\":[[\"  touch-action: manipulation;\\n  user-select: none;\\n}\\n#invitation-moon svg\",\"  pointer-events: none;\\n  user-select: none;\\n}\\n#invitation-moon svg\"]]}")
for path, changes in patches.items():
    file = root / path
    content = file.read_text()
    for before, after in changes:
        if content.count(before) != 1:
            raise RuntimeError(f"Final-release shortcut patch does not match {path}")
        content = content.replace(before, after, 1)
    if any(token in content for token in ('ownerTap', 'secretTaps', 'square-moon', 'moonTap')):
        raise RuntimeError(f"Owner shortcut remains in {path}")
    file.write_text(content)
assert 'dataset.mode = \'test\'' not in (root / 'index.html').read_text()
assert 'const LOCAL_TEST = false;' in (root / 'app.js').read_text()
print('PASS: public release disables moon and footer owner activation; saved test flag cannot unlock missions')
