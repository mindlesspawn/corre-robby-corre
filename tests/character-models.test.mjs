import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

for (const name of ['apple', 'dinosaur', 'princess', 'ninja']) test(`the ${name} is a small, self-contained GLB for offline play`, async () => {
  const data = await readFile(new URL(`../public/models/${name}.glb`, import.meta.url));
  assert.equal(data.toString('ascii', 0, 4), 'glTF');
  assert.equal(data.readUInt32LE(4), 2);
  assert.equal(data.readUInt32LE(8), data.length);
  assert(data.length < 1024 * 1024, 'Keep each character below 1 MiB');
  const gltf = JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)));
  for (const resource of [...gltf.buffers, ...gltf.images]) {
    assert(!resource.uri || resource.uri.startsWith('data:'), 'Textures and geometry must be bundled');
  }
  const triangles = gltf.meshes.flatMap(mesh => mesh.primitives)
    .reduce((sum, primitive) => sum + gltf.accessors[primitive.indices].count / 3, 0);
  assert(triangles <= 12000, 'Keep the requested mobile geometry budget');
  if (name === 'apple') {
    assert.equal(gltf.skins?.length ?? 0, 0, 'The limbless fruit uses root bounce and squash');
    return;
  }
  const joints = new Set(gltf.skins.flatMap(skin => skin.joints).map(index => gltf.nodes[index].name));
  for (const name of ['L_Thigh', 'R_Thigh', 'L_Calf', 'R_Calf', 'L_Upperarm', 'R_Upperarm', 'Head']) {
    assert(joints.has(name), `The local running animation needs ${name}`);
  }
});

test('the dinosaur has a dedicated jaw under its head with normalized skin weights', async () => {
  const data = await readFile(new URL('../public/models/dinosaur.glb', import.meta.url));
  const jsonLength = data.readUInt32LE(12);
  const gltf = JSON.parse(data.toString('utf8', 20, 20 + jsonLength));
  const jawNode = gltf.nodes.findIndex(node => node.name === 'Jaw');
  assert(jawNode >= 0);
  assert(gltf.nodes.find(node => node.name === 'Head').children.includes(jawNode));
  assert(gltf.nodes[jawNode].extras.closeAngle >= 0.5);
  const skin = gltf.skins[0];
  const jawJoint = skin.joints.indexOf(jawNode);
  const primitive = gltf.meshes.flatMap(mesh => mesh.primitives).find(p => p.attributes.JOINTS_0 !== undefined);
  const weights = gltf.accessors[primitive.attributes.WEIGHTS_0];
  const joints = gltf.accessors[primitive.attributes.JOINTS_0];
  const start = accessor => 28 + jsonLength + gltf.bufferViews[accessor.bufferView].byteOffset + (accessor.byteOffset ?? 0);
  let jawVertices = 0;
  for (let i = 0; i < weights.count; i++) {
    let total = 0;
    for (let a = 0; a < 4; a++) {
      const weight = data.readFloatLE(start(weights) + (i * 4 + a) * 4);
      const joint = data.readUInt16LE(start(joints) + (i * 4 + a) * 2);
      assert(Number.isFinite(weight) && weight >= 0 && weight <= 1);
      assert(joint < skin.joints.length);
      total += weight;
      if (joint === jawJoint && weight > 0.9) jawVertices++;
    }
    assert(Math.abs(total - 1) < 0.00001);
  }
  assert(jawVertices > 100, 'The jaw, tongue and lower teeth must follow the hinge');
});
