// Convert real iPhone captures to Apple's upload sizes; preserve the full UI.
// Usage: FFMPEG=/path/to/ffmpeg node scripts/export-store-screenshot-sizes.mjs
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const source = 'store/app-preview/screenshots';
const targets = [
  { folder: 'screenshots-iphone-6.5', width: 1242, height: 2688 },
  { folder: 'screenshots-iphone-medium', width: 1179, height: 2556 },
];
for (const target of targets) {
  const output = path.join('store/app-preview', target.folder);
  fs.mkdirSync(output, { recursive: true });
  for (const name of fs.readdirSync(source).filter(name => name.endsWith('.png'))) {
    const file = path.join(output, name);
    // Tiny side padding accommodates the different aspect ratio without stretching
    // or cropping controls. No generated content, layout changes or device mockup.
    execFileSync(process.env.FFMPEG || 'ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y',
      '-i', path.join(source, name), '-vf',
      `scale=${target.width}:${target.height}:force_original_aspect_ratio=decrease:flags=lanczos,` +
      `pad=${target.width}:${target.height}:(ow-iw)/2:(oh-ih)/2:color=0xbbe6f0,format=rgb24`,
      '-frames:v', '1', '-update', '1', '-map_metadata', '-1', file]);
    const png = fs.readFileSync(file);
    assert.equal(png.readUInt32BE(16), target.width);
    assert.equal(png.readUInt32BE(20), target.height);
    assert.equal(png[24], 8, 'PNG must be 8-bit');
    assert.equal(png[25], 2, 'PNG must be RGB without an alpha channel');
    console.log(`${file}: ${target.width} × ${target.height}, RGB, no alpha`);
  }
}
