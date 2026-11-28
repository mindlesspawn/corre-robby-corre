// Catch stale or missing bundled artwork before the project reaches Xcode.
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { CHARACTERS } from '../src/characters.js';
import { SCENERY } from '../src/scenery.js';

const root = new URL('../', import.meta.url);
const web = new URL('dist/', root);
const native = new URL('ios/App/App/public/', root);

async function files(directory, prefix = '') {
  const result = [];
  for (const entry of await readdir(new URL(prefix, directory), { withFileTypes: true })) {
    const name = prefix + entry.name;
    if (entry.isDirectory()) result.push(...await files(directory, `${name}/`));
    else result.push(name);
  }
  return result;
}

const bundled = await files(web);
for (const file of bundled) {
  assert.deepEqual(await readFile(new URL(file, native)), await readFile(new URL(file, web)),
    `Stale iOS resource: ${file}. Run npm run ios again.`);
}
for (const { look } of [...CHARACTERS, ...SCENERY]) {
  assert(bundled.includes(look.src), `Missing bundled model: ${look.src}`);
}
for (const file of ['art/ui/home.svg', 'privacy.html', 'licenses/index.html', 'licenses/fredoka-OFL.txt']) {
  assert(bundled.includes(file), `Missing bundled resource: ${file}`);
}
const config = JSON.parse(await readFile(new URL('capacitor.config.json', root)));
const nativeConfig = JSON.parse(await readFile(new URL('ios/App/App/capacitor.config.json', root)));
assert.equal(nativeConfig.appId, config.appId);
assert(!nativeConfig.server?.url, 'The iOS app must launch bundled files, not a development server.');
const project = await readFile(new URL('ios/App/App.xcodeproj/project.pbxproj', root), 'utf8');
assert(project.includes(`PRODUCT_BUNDLE_IDENTIFIER = ${config.appId};`));
assert(project.includes('PrivacyInfo.xcprivacy in Resources'));
console.log(`Verified ${bundled.length} synchronized iOS assets, all seven models, and native bundle settings.`);
