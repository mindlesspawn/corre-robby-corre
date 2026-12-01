// Run after cap sync: a release must contain the current game and work offline.
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { CHARACTERS } from '../src/characters.js';
import { SCENERY } from '../src/scenery.js';
import { ADVENTURE_TOWER } from '../src/block-buildings.js';

const root = new URL('../', import.meta.url);
const web = new URL('dist/', root);
const native = new URL('android/app/src/main/assets/public/', root);
async function files(directory, prefix = '') {
  const result = [];
  for (const entry of await readdir(new URL(prefix, directory), { withFileTypes: true })) {
    const name = prefix + entry.name;
    if (entry.isDirectory()) result.push(...await files(directory, `${name}/`));
    else result.push(name);
  }
  return result.sort();
}
const bundled = await files(web);
const generatedBridgeFiles = new Set(['cordova.js', 'cordova_plugins.js']);
assert.deepEqual((await files(native)).filter(file => !generatedBridgeFiles.has(file)), bundled,
  'Android game assets differ from dist; run npm run android.');
for (const file of bundled) {
  assert.deepEqual(await readFile(new URL(file, native)), await readFile(new URL(file, web)), `Stale Android asset: ${file}`);
}
for (const { look } of [...CHARACTERS, ...SCENERY, ADVENTURE_TOWER]) assert(bundled.includes(look.src), `Missing model: ${look.src}`);
for (const file of ['privacy.html', 'licenses/index.html', 'licenses/capacitor-android-MIT.txt', 'art/ui/home.svg']) {
  assert(bundled.includes(file), `Missing resource: ${file}`);
}
const config = JSON.parse(await readFile(new URL('android/app/src/main/assets/capacitor.config.json', root)));
const sourceConfig = JSON.parse(await readFile(new URL('capacitor.config.json', root)));
assert.equal(config.appId, sourceConfig.appId);
assert(!config.server?.url, 'Release must use bundled files, not a development server.');
const gradle = await readFile(new URL('android/app/build.gradle', root), 'utf8');
assert(gradle.includes(`applicationId "${config.appId}"`));
const variables = await readFile(new URL('android/variables.gradle', root), 'utf8');
assert(Number(variables.match(/targetSdkVersion\s*=\s*(\d+)/)?.[1]) >= 36, 'Google Play requires API 36.');
const manifest = await readFile(new URL('android/app/src/main/AndroidManifest.xml', root), 'utf8');
assert(manifest.includes('android:allowBackup="false"'));
assert(manifest.includes('android:usesCleartextTraffic="false"'));
assert.deepEqual([...manifest.matchAll(/<uses-permission android:name="([^"]+)"/g)].map(match => match[1]), ['android.permission.INTERNET']);
const plugins = JSON.parse(await readFile(new URL('android/app/src/main/assets/capacitor.plugins.json', root)));
assert.deepEqual(plugins.map(plugin => plugin.pkg), ['@capacitor/preferences']);
for (const [density, size] of Object.entries({ mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 })) {
  const png = await readFile(new URL(`android/app/src/main/res/mipmap-${density}/ic_launcher.png`, root));
  assert.equal(png.readUInt32BE(16), size);
  assert.equal(png.readUInt32BE(20), size);
}
console.log(`Verified ${bundled.length} synchronized Android assets, all seven models, icons, package ID, API target and native configuration.`);
