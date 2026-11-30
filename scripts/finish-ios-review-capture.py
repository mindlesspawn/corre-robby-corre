"""Trim launch/test overhead; leave actual UI footage unaltered and disclose test provenance."""
import json
import pathlib
import subprocess

root = pathlib.Path(__file__).resolve().parent.parent
out = root / 'build/ios-review-output'
markers = json.loads((out / 'markers.json').read_text())
times = {m['name']: m['time'] for m in markers}
recording_start = float((out / 'recording-start.txt').read_text())
start = max(0, times['start'] - recording_start)
duration = times['end'] - times['start']
assert 10 < duration < 1500, f'Unexpected review duration: {duration}'
video = out / 'review-walkthrough-local-storekit.mp4'
subprocess.run([
    'ffmpeg', '-hide_banner', '-y', '-ss', str(start), '-i', str(out / 'raw.mp4'),
    '-t', str(duration), '-an', '-vf', 'scale=660:-2,fps=30',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart', str(video)
], check=True)
probe = subprocess.check_output([
    'ffprobe', '-v', 'error', '-show_format', '-show_streams', '-of', 'json', str(video)
], text=True)
(out / 'video-metadata.json').write_text(probe)

chapters = []
for marker in markers:
    if marker['time'] >= times['start']:
        seconds = round(marker['time'] - times['start'])
        chapters.append(f"- {seconds // 60:02}:{seconds % 60:02} — {marker['name']}")
commit = (out / 'source-commit.txt').read_text().strip()
runtime = (out / 'runtime.txt').read_text().strip()
(out / 'README.txt').write_text(f'''corre, robby, corre — App Review supporting captures

Source commit: {commit}
Recorded from the real, unmodified iOS app on an iPhone Simulator with Xcode 26.3.
Simulator runtime: {runtime}
Purchases use Apple's LOCAL StoreKit test environment (US locale). No money was
charged. This is NOT a TestFlight, real-device or App Store Connect sandbox test.
The proposed test prices are $0.99, $2.99 and $4.99. Match the three products in
App Store Connect before attaching these materials; recapture if they differ.

review-walkthrough-local-storekit.mp4 is silent screen footage. Only test-launch
overhead was trimmed and resolution reduced; UI, prices and interactions have
not been fabricated. The app's actual sound/voice is not included in this recording.

Upload the MP4 under the app version's App Review Information attachments.
Use tip-small.png, tip-medium.png and tip-large.png as the corresponding IAP's
Review Information screenshot. These original, full-resolution screenshots show
the actual in-app menu with all three optional tips and their local test prices.
No purchase confirmation or completed transaction is claimed.
tip-menu.png is an additional screenshot showing all three options in the app.
These are reviewer-only materials, not public App Store marketing screenshots.

Suggested attachment note:
This walkthrough uses the iOS Simulator and Xcode's local StoreKit testing.
The three consumable tips are optional and unlock no content. Reach them via
Settings > first parent question > Language, sound & more > Support the game >
second parent question. The video shows access to the tip menu, not checkout.
Please test the submitted build with the App Store Connect products.

Chapters (approximate):
{chr(10).join(chapters)}

Still required before submission: verify the saved products and US/Mexico
pricing, test a signed build on device/TestFlight and confirm Sandbox purchases.
''', encoding='utf-8')

# Produce a small visual proof sheet for inspection, without altering deliverables.
subprocess.run([
    'ffmpeg', '-hide_banner', '-y', '-i', str(video),
    '-vf', 'fps=1/12,scale=220:-2,tile=5x3', '-frames:v', '1',
    str(out / 'video-contact-sheet.jpg')
], check=True)
print(f'Prepared {duration:.1f}s native iOS review video and three original screenshots.')
