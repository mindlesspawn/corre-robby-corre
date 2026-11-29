#!/bin/bash
set -euo pipefail
OUT="$PWD/build/ios-review-output"
mkdir -p "$OUT"
xcrun simctl list runtimes -j > "$OUT/runtimes.json"
xcrun simctl list devicetypes -j > "$OUT/device-types.json"
RUNTIME=$(python3 - "$OUT/runtimes.json" <<'PY'
import json, sys
items = json.load(open(sys.argv[1]))['runtimes']
items = [x for x in items if x.get('isAvailable') and 'iOS' in x['name']
         and tuple(map(int, x['version'].split('.'))) < (26, 5)]
assert items, 'No compatible iOS runtime is installed'
# Prefer iOS 18 for this supported-device recording. WebKit accessibility on
# the hosted iOS 26 simulator repeatedly stalls or misses synthesized touches.
stable = [x for x in items if x['version'].startswith('18.')]
chosen = max(stable or items, key=lambda x: tuple(map(int, x['version'].split('.'))))
print(chosen['identifier'])
PY
)
TYPE=$(python3 - "$OUT/device-types.json" <<'PY'
import json, sys
types = json.load(open(sys.argv[1]))['devicetypes']
for name in ['iPhone 16 Pro Max', 'iPhone 15 Pro Max']:
    item = next((x for x in types if x['name'] == name), None)
    if item:
        print(item['identifier'])
        break
else:
    raise SystemExit('No large iPhone simulator device type found')
PY
)
DEVICE=$(xcrun simctl create 'Review Capture iPhone' "$TYPE" "$RUNTIME")
echo "$DEVICE" > "$OUT/device-id.txt"
echo "$RUNTIME" > "$OUT/runtime.txt"
xcodebuild -version > "$OUT/xcode-version.txt"
git rev-parse HEAD > "$OUT/source-commit.txt"
xcrun simctl boot "$DEVICE"
xcrun simctl bootstatus "$DEVICE" -b
xcrun simctl status_bar "$DEVICE" override --time '9:41' --dataNetwork wifi --wifiMode active --wifiBars 3 --batteryState charged --batteryLevel 100
xcrun simctl ui "$DEVICE" appearance light
# Disable the hardware keyboard so the parent's typed answer is visible.
defaults write com.apple.iphonesimulator ConnectHardwareKeyboard -bool NO

ARGS=(-project ios/App/App.xcodeproj -scheme ReviewCapture -configuration Debug
  -destination "platform=iOS Simulator,id=$DEVICE" -derivedDataPath build/ios-review-derived
  -parallel-testing-enabled NO -maximum-concurrent-test-simulator-destinations 1
  CODE_SIGNING_ALLOWED=NO)
xcodebuild "${ARGS[@]}" build-for-testing > "$OUT/build.log" 2>&1 || {
  tail -n 80 "$OUT/build.log"
  exit 1
}

python3 -c 'import time; print(time.time())' > "$OUT/recording-start.txt"
xcrun simctl spawn "$DEVICE" log stream --level debug --style compact --predicate 'process == "App"' > "$OUT/app-console.log" 2>&1 &
CONSOLE_PID=$!
xcrun simctl io "$DEVICE" recordVideo --codec=h264 --force "$OUT/raw.mp4" > "$OUT/recording.log" 2>&1 &
RECORDER=$!
finish() {
  kill "$CONSOLE_PID" 2>/dev/null || true
  kill -INT "$RECORDER" 2>/dev/null || true
  wait "$RECORDER" || true
  CONTAINER=$(xcrun simctl get_app_container "$DEVICE" com.mindlesspawn.correrobbycorre.reviewtests.xctrunner data 2>/dev/null || true)
  if [ -n "$CONTAINER" ] && [ -d "$CONTAINER/Documents/review-capture" ]; then
    cp -R "$CONTAINER/Documents/review-capture/." "$OUT/"
  fi
  xcrun simctl io "$DEVICE" screenshot "$OUT/final-simulator.png" || true
  if [ -d "$OUT/ReviewCapture.xcresult" ]; then
    xcrun xcresulttool export diagnostics --path "$OUT/ReviewCapture.xcresult" --output-path "$OUT/diagnostics" || true
    find "$OUT/diagnostics" -name 'StandardOutputAndStandardError*.txt' -exec cp {} "$OUT/" \; || true
  fi
}
trap finish EXIT
sleep 2
xcodebuild "${ARGS[@]}" -resultBundlePath "$OUT/ReviewCapture.xcresult" test-without-building 2>&1 | tee "$OUT/test.log" || {
  tail -n 110 "$OUT/test.log"
  exit 1
}
tail -n 20 "$OUT/test.log"
