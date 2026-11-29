import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { ConvexHull } from 'three/addons/math/ConvexHull.js';
import { tripoMotion } from '../src/model-looks.js';
import { CHARACTERS } from '../src/characters.js';
import { buildCharacter, disposeObject } from '../src/looks.js';

async function ninjaRig() {
  const data = await readFile(new URL('../public/models/ninja.glb', import.meta.url));
  const length = data.readUInt32LE(12);
  const gltf = JSON.parse(data.toString('utf8', 20, 20 + length));
  // Keep the shipped geometry, joint weights and bind poses; images need no GPU here.
  gltf.images = []; gltf.textures = []; gltf.materials = [];
  for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) delete primitive.material;
  const json = Buffer.from(JSON.stringify(gltf));
  assert(json.length <= length);
  data.fill(0x20, 20, 20 + length); json.copy(data, 20);
  const model = (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.length), '')).scene;
  return { model, animate: tripoMotion(model, 90, 'ninja') };
}

test('the actual ninja rig plants its legs when idle or waving and keeps a smaller running stride', async () => {
  const { model, animate } = await ninjaRig();
  const names = ['Hip', 'Pelvis', 'L_Thigh', 'R_Thigh', 'L_Calf', 'R_Calf'];
  const rest = names.map(name => [model.getObjectByName(name), model.getObjectByName(name).quaternion.clone()]);
  for (const speed of [0, 4]) for (let frame = 1; frame <= 180; frame++) {
    animate(1 / 60, speed, speed ? { kind: 'wave', time: 1 + frame / 60, duration: Infinity } : null);
    for (const [bone, bind] of rest) assert(bone.quaternion.toArray().every((value, i) => Math.abs(value - bind.toArray()[i]) < 1e-12), bone.name);
  }
  let stride = 0;
  for (let frame = 0; frame < 120; frame++) {
    animate(1 / 60, 4, null);
    stride = Math.max(stride, rest[2][0].quaternion.clone().normalize().angleTo(rest[2][1].clone().normalize()));
  }
  assert(stride > 0.2 && stride < 0.27, 'Running remains animated without excessive thigh movement');
});

test('waving and dancing arms stay outside the hood throughout entry, loops and exit', async () => {
  const { model, animate } = await ninjaRig();
  let mesh; model.traverse(node => { if (node.isSkinnedMesh) mesh = node; });
  const indices = mesh.geometry.attributes.skinIndex, weights = mesh.geometry.attributes.skinWeight;
  const descendsFrom = (bone, name) => {
    for (let node = bone; node; node = node.parent) if (node.name === name) return true;
    return false;
  };
  const head = [], arm = [];
  for (let i = 0; i < indices.count; i++) {
    let headWeight = 0, armWeight = 0;
    for (let j = 0; j < 4; j++) {
      const bone = mesh.skeleton.bones[indices.getComponent(i, j)], weight = weights.getComponent(i, j);
      if (descendsFrom(bone, 'Head')) headWeight += weight;
      if (descendsFrom(bone, 'L_Upperarm') || descendsFrom(bone, 'R_Upperarm')) armWeight += weight;
    }
    if (headWeight > 0.65) head.push(i);
    if (armWeight > 0.65) arm.push(i);
  }
  assert(head.length > 3000 && arm.length > 350);
  const point = new THREE.Vector3();
  for (const [kind, duration, frames] of [['wave', 1.25, 75], ['wave', Infinity, 360], ['partyDance', Infinity, 600]]) for (let frame = 1; frame <= frames; frame++) {
    animate(1 / 60, 0, { kind, time: frame / 60, duration, clock: frame / 60, party: kind === 'partyDance' });
    if (frame % 3 !== 0) continue;
    model.updateMatrixWorld(true); mesh.skeleton.update();
    const hull = new ConvexHull().setFromPoints(head.map(i => mesh.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(mesh.matrixWorld)));
    for (const i of arm) {
      mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld);
      assert(!hull.containsPoint(point), `Arm vertex ${i} enters the hood at ${frame / 60}s`);
    }
  }
});

test('ninja greetings have no jogging bounce and dance sway stays controlled', () => {
  const character = buildCharacter(CHARACTERS.find(def => def.id === 'ninja'));
  const reaction = character.root.children[0];
  const body = reaction.children[0].children[0].children[0].children[0];
  character.react('greet');
  for (let frame = 0; frame < 240; frame++) {
    character.update(1 / 60, 0, 0, 0);
    assert.equal(body.position.y, 0);
    assert(Math.abs(reaction.rotation.z) <= 0.01201);
  }
  for (const move of ['groove', 'shuffle', 'disco']) {
    character.react(move);
    for (let frame = 0; frame < 90; frame++) {
      character.update(1 / 60, 0, 0, 0);
      assert(Math.abs(reaction.rotation.y) <= 0.07001);
      assert(Math.abs(reaction.rotation.z) <= 0.04001);
      assert(reaction.position.y <= 0.06001);
    }
  }
  disposeObject(character.root);
});
