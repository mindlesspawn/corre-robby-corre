#!/bin/bash
set -euo pipefail
OUT="$PWD/build/ipad-screenshots"
mkdir -p "$OUT"
xcrun simctl list runtimes -j > "$OUT/runtimes.json"
xcrun simctl list devicetypes -j > "$OUT/device-types.json"
RUNTIME=$(python3 - "$OUT/runtimes.json" <<'PY'
import json, sys
items = [x for x in json.load(open(sys.argv[1]))['runtimes'] if x.get('isAvailable') and 'iOS' in x['name'] and x['version'].startswith('18.')]
assert items, 'iOS 18 simulator runtime required'
print(max(items, key=lambda x: tuple(map(int, x['version'].split('.'))))['identifier'])
PY
)
TYPE=$(python3 - "$OUT/device-types.json" <<'PY'
import json, sys
items = json.load(open(sys.argv[1]))['devicetypes']
for name in ['iPad Pro 13-inch (M4)', 'iPad Pro (12.9-inch) (6th generation)']:
    device = next((x for x in items if x['name'] == name), None)
    if device:
        print(device['identifier'])
        break
else:
    raise SystemExit('No supported large iPad simulator device type')
PY
)
DEVICE=$(xcrun simctl create 'Store Screenshot iPad' "$TYPE" "$RUNTIME")
echo "$TYPE" > "$OUT/device-type.txt"
echo "$RUNTIME" > "$OUT/runtime.txt"
git rev-parse HEAD > "$OUT/source-commit.txt"
xcrun simctl boot "$DEVICE"
xcrun simctl bootstatus "$DEVICE" -b
xcrun simctl status_bar "$DEVICE" override --time '9:41' --dataNetwork wifi --wifiMode active --wifiBars 3 --batteryState charged --batteryLevel 100
xcrun simctl ui "$DEVICE" appearance light
ARGS=(-project ios/App/App.xcodeproj -scheme ReviewCapture -configuration Debug
  -destination "platform=iOS Simulator,id=$DEVICE" -derivedDataPath build/ios-review-derived
  -parallel-testing-enabled NO -maximum-concurrent-test-simulator-destinations 1 CODE_SIGNING_ALLOWED=NO)
finish() {
  CONTAINER=$(xcrun simctl get_app_container "$DEVICE" com.mindlesspawn.correrobbycorre.reviewtests.xctrunner data 2>/dev/null || true)
  if [ -n "$CONTAINER" ] && [ -d "$CONTAINER/Documents/review-capture" ]; then
    cp -R "$CONTAINER/Documents/review-capture/." "$OUT/"
  fi
}
trap finish EXIT
xcodebuild "${ARGS[@]}" build-for-testing > "$OUT/build.log" 2>&1 || { tail -n 60 "$OUT/build.log"; exit 1; }
xcodebuild "${ARGS[@]}" test-without-building 2>&1 | tee "$OUT/test.log"
