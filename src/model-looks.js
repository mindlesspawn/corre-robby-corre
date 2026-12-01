// Bundled GLB artwork. Each character gets its own pose and skeleton, while
// geometry and textures stay cached for the picker and repeated character swaps.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { moveDeck, ninjaLocomotion, partyMotion, poseWeight, roarOpening } from './character-motion.js';
import { finishModelMaterials } from './model-materials.js';
import { modelAssetURL, loadModelAsset } from './model-loader.js';

const models = new Map();
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

// Animate from bind poses in the character's own directions. Auto-rigging assigns
// arbitrary local joint axes; converting once prevents sideways knees and heads.
export function tripoMotion(model, rotationY, personality) {
  model.updateMatrixWorld(true);
  const up = new THREE.Vector3(0, 1, 0);
  const axes = [new THREE.Vector3(1, 0, 0), up, new THREE.Vector3(0, 0, 1)]
    .map(axis => axis.clone().applyAxisAngle(up, -rotationY * Math.PI / 180));
  const joints = new Map();
  for (const name of ['L_Thigh', 'R_Thigh', 'L_Calf', 'R_Calf', 'L_Upperarm', 'R_Upperarm', 'L_Forearm', 'R_Forearm', 'Spine02', 'Head']) {
    const bone = model.getObjectByName(name);
    if (!bone?.isBone) continue;
    const inverse = bone.getWorldQuaternion(new THREE.Quaternion()).invert();
    joints.set(name, { bone, rest: bone.quaternion.clone(), base: bone.quaternion.clone(), posed: bone.quaternion.clone(), axes: axes.map(axis => axis.clone().applyQuaternion(inverse)) });
  }
  const offset = new THREE.Quaternion();
  const restHeadPitch = personality === 'dinosaur' ? -0.11 : 0;
  let headBias = restHeadPitch;
  function turn(name, x = 0, y = 0, z = 0) {
    const joint = joints.get(name);
    if (!joint) return;
    if (name === 'Head') x += headBias;
    joint.bone.quaternion.copy(joint.rest);
    for (const [i, angle] of [x, y, z].entries()) {
      joint.bone.quaternion.multiply(offset.setFromAxisAngle(joint.axes[i], angle));
    }
  }
  const princess = personality === 'princess';
  const ninja = personality === 'ninja';
  const nextGlance = moveDeck(['left', 'right', 'sniff']);
  let phase = 0;
  let elapsed = 0;
  let glanceIn = 4 + Math.random() * 3;
  let glance = null;
  // Apply the resting angle to still portraits as well as animated characters.
  turn('Head');
  return (dt, speed, pose) => {
    elapsed += dt;
    phase += dt * (1.5 + speed * 0.13) * Math.PI * 2;
    const swing = Math.sin(phase);
    const weight = pose ? poseWeight(pose.time, pose.duration) : 0;
    // Keep the lowered head while greeting; let expressive moves use their full pose.
    headBias = restHeadPitch * (pose && pose.kind !== 'wave' ? 1 - weight : 1);
    const movement = pose?.party ? 0 : ninja ? ninjaLocomotion(speed, pose) : 1;
    const runningGesture = pose?.kind === 'runRoar' || pose?.kind === 'tap';
    const stride = ninja ? 0.26 * movement
      : (princess ? 0.2 : 0.4 + Math.sin(elapsed * 0.7) * 0.035) * movement * (1 - (runningGesture ? 0 : weight) * 0.85);
    const armSwing = (princess ? 0.1 : ninja ? 0.24 : 0.18) * movement;
    for (const { bone, rest } of joints.values()) bone.quaternion.copy(rest);
    turn('L_Thigh', swing * stride);
    turn('R_Thigh', -swing * stride);
    turn('L_Calf', Math.max(0, -swing) * stride * 0.9);
    turn('R_Calf', Math.max(0, swing) * stride * 0.9);
    turn('L_Upperarm', -swing * armSwing * (1 - weight));
    turn('R_Upperarm', swing * armSwing * (1 - weight));
    if (ninja) {
      const relax = 1 - weight;
      turn('L_Upperarm', -swing * armSwing * relax, 0, 0.85 + Math.sin(phase / 2) * 0.025 * movement);
      turn('R_Upperarm', swing * armSwing * relax, 0, -0.85 + Math.sin(phase / 2) * 0.025 * movement);
      turn('L_Forearm', 0, -0.75 - swing * 0.08 * movement);
      turn('R_Forearm', 0, 0.75 - swing * 0.08 * movement);
    }
    turn('Head', Math.sin(phase * 2) * (princess ? 0.012 : ninja ? 0.008 * movement : 0.025));

    // Quiet, occasional curiosity while running; celebrations cancel it.
    if (pose) glance = null;
    else {
      glanceIn -= dt;
      if (glanceIn <= 0) {
        glance = { kind: nextGlance(), time: 0 };
        glanceIn = 5 + Math.random() * 4;
      }
      if (glance) {
        glance.time += dt;
        const w = poseWeight(glance.time, 1.4);
        if (glance.kind === 'sniff') turn('Head', Math.sin(glance.time * 8) * 0.06 * w);
        else turn('Head', 0, (glance.kind === 'left' ? 1 : -1) * 0.17 * w, 0.035 * w);
        if (glance.time >= 1.4) glance = null;
      }
    }
    if (!pose || !weight) return;
    if (ninja) for (const name of ['L_Upperarm', 'R_Upperarm', 'L_Forearm', 'R_Forearm']) {
      const joint = joints.get(name);
      if (joint) joint.base.copy(joint.bone.quaternion);
    }
    const t = pose.time;
    const w = weight;
    switch (pose.kind) {
      case 'runRoar': {
        const open = roarOpening(t, pose.duration);
        turn('Head', 0.12 * open, -0.12 * open);
        turn('Spine02', -0.035 * open);
        turn('L_Upperarm', -swing * 0.18 + 0.24 * open, 0, -0.12 * open);
        turn('R_Upperarm', swing * 0.18 + 0.24 * open, 0, 0.12 * open);
        break;
      }
      case 'partyDance': {
        const { step, bounce, shuffle, disco } = partyMotion(pose.clock);
        const lift = ninja ? 0.13 : 0.2;
        turn('L_Thigh', Math.max(0, step) * lift * w);
        turn('R_Thigh', Math.max(0, -step) * lift * w);
        turn('L_Calf', -Math.max(0, step) * lift * w);
        turn('R_Calf', -Math.max(0, -step) * lift * w);
        turn('Spine02', 0, step * (ninja ? 0.025 : 0.05) * w);
        turn('Head', bounce * 0.025 * w, 0, step * 0.035 * w);
        if (ninja) {
          // Bent elbows stay outside the hood; no large hip twist.
          turn('L_Upperarm', (0.1 + shuffle * 0.15) * w, 0, (0.3 - step * 0.12) * w);
          turn('R_Upperarm', (0.1 + shuffle * 0.15) * w, 0, (-0.3 - step * 0.12) * w);
          turn('L_Forearm', 0, (-0.75 + step * 0.12) * w);
          turn('R_Forearm', 0, (0.75 + step * 0.12) * w);
        } else {
          const reach = 0.32 + disco * (princess ? 0.35 : 0.25);
          turn('L_Upperarm', (0.18 + shuffle * 0.15) * w, 0, -(reach + step * 0.12) * w);
          turn('R_Upperarm', (0.18 + shuffle * 0.15) * w, 0, (reach - step * 0.12) * w);
          turn('L_Forearm', (0.3 + step * 0.12) * w);
          turn('R_Forearm', (0.3 - step * 0.12) * w);
        }
        break;
      }
      case 'roar': {
        const open = roarOpening(t, pose.duration);
        turn('Head', -0.10 * w + 0.24 * open, Math.sin(t * 7) * 0.025 * open);
        turn('Spine02', -0.12 * open);
        turn('L_Thigh', 0.18 * w);
        turn('R_Thigh', 0.18 * w);
        turn('L_Calf', -0.18 * w);
        turn('R_Calf', -0.18 * w);
        turn('L_Upperarm', (0.2 + 0.65 * open) * w, 0, -0.38 * w);
        turn('R_Upperarm', (0.2 + 0.65 * open) * w, 0, 0.38 * w);
        break;
      }
      case 'groove':
      case 'disco':
      case 'shuffle': {
        const beat = t * Math.PI * (ninja ? 3 : 4);
        const step = Math.sin(beat);
        if (ninja) {
          // Small steps and bent elbows keep the beltline steady and arms below the hood.
          turn('L_Thigh', Math.max(0, step) * 0.14 * w);
          turn('R_Thigh', Math.max(0, -step) * 0.14 * w);
          turn('L_Calf', -Math.max(0, step) * 0.16 * w);
          turn('R_Calf', -Math.max(0, -step) * 0.16 * w);
          turn('Spine02', 0, Math.sin(beat / 2) * 0.035 * w);
          turn('Head', Math.sin(beat) * 0.025 * w);
          turn('L_Upperarm', 0.15 * w, 0, (0.15 - Math.sin(beat / 2) * 0.2) * w);
          turn('R_Upperarm', 0.15 * w, 0, (-0.15 - Math.sin(beat / 2) * 0.2) * w);
          turn('L_Forearm', 0, (-0.7 + Math.sin(beat) * 0.15) * w);
          turn('R_Forearm', 0, (0.7 + Math.sin(beat) * 0.15) * w);
          break;
        }
        turn('L_Thigh', Math.max(0, step) * 0.32 * w);
        turn('R_Thigh', Math.max(0, -step) * 0.32 * w);
        turn('L_Calf', -Math.max(0, step) * 0.3 * w);
        turn('R_Calf', -Math.max(0, -step) * 0.3 * w);
        turn('Spine02', 0, Math.sin(beat / 2) * 0.1 * w);
        turn('Head', Math.sin(beat) * 0.07 * w, 0, Math.sin(beat / 2) * 0.08 * w);
        const reach = pose.kind === 'disco' ? 0.85 : 0.35;
        turn('L_Upperarm', 0.25 * w, 0, -(reach + Math.sin(beat / 2) * 0.25) * w);
        turn('R_Upperarm', 0.25 * w, 0, (reach - Math.sin(beat / 2) * 0.25) * w);
        turn('L_Forearm', (0.4 + Math.sin(beat) * 0.2) * w);
        turn('R_Forearm', (0.4 - Math.sin(beat) * 0.2) * w);
        break;
      }
      case 'bow':
        turn('Head', 0.18 * w);
        turn('L_Upperarm', 0.45 * w, 0, 0.7 * w);
        turn('R_Upperarm', 0.45 * w, 0, -0.7 * w);
        turn('L_Forearm', 0, -1.05 * w);
        turn('R_Forearm', 0, 1.05 * w);
        break;
      case 'kick':
        turn('L_Thigh', 1.15 * w, 0, -0.3 * w);
        turn('L_Calf', -0.15 * w);
        turn('L_Upperarm', 0.5 * w, 0, 0.45 * w);
        turn('R_Upperarm', 0.5 * w, 0, -0.55 * w);
        turn('L_Forearm', 0, -0.8 * w);
        turn('R_Forearm', 0, 1.05 * w);
        break;
      case 'kata': {
        const strike = Math.sin(t * 9);
        turn('L_Upperarm', (0.8 + strike * 0.4) * w, 0, 0.65 * w);
        turn('R_Upperarm', (0.8 - strike * 0.4) * w, 0, -0.65 * w);
        turn('L_Forearm', 0, -(0.7 - strike * 0.45) * w);
        turn('R_Forearm', 0, (0.7 + strike * 0.45) * w);
        turn('Head', 0, strike * 0.08 * w);
        break;
      }
      case 'cartwheel':
        turn('L_Upperarm', 0, 0, -1.65 * w);
        turn('R_Upperarm', 0, 0, 1.65 * w);
        turn('L_Thigh', 0, 0, -0.4 * w);
        turn('R_Thigh', 0, 0, 0.4 * w);
        break;
      case 'tornado':
        turn('L_Thigh', 0.65 * w);
        turn('L_Calf', -0.8 * w);
        turn('L_Upperarm', 0.5 * w, 0, -0.6 * w);
        turn('R_Upperarm', 0.5 * w, 0, 0.6 * w);
        turn('L_Forearm', 0.8 * w);
        turn('R_Forearm', 0.8 * w);
        break;
      case 'wave':
        if (ninja) {
          // Wave beside the cheek, with an outward elbow and a small forearm arc.
          turn('L_Upperarm', -0.2 * w, 0, 0.05 * w);
          turn('L_Forearm', 0, 0, -(0.5 + Math.sin(t * 6) * 0.14) * w);
          turn('Head', 0, 0, 0.025 * w);
          break;
        }
        turn('L_Upperarm', (princess ? 0.25 : 0.85) * w, 0, (princess ? -1.25 : -0.55) * w);
        turn('L_Forearm', (princess ? 0.15 : 0.55) * w, 0, Math.sin(t * 8) * 0.3 * w);
        turn('Head', 0, 0, 0.07 * w);
        break;
      case 'nod':
        turn('Head', Math.sin(t * 13) * 0.15 * w);
        break;
      case 'curious':
        turn('Head', -0.03 * w, Math.sin(t * 3) * 0.09 * w, 0.22 * w);
        turn('L_Upperarm', -0.22 * w);
        break;
      case 'stomp': {
        const step = Math.sin(t * 10);
        turn('L_Thigh', Math.max(0, step) * 0.5 * w);
        turn('R_Thigh', Math.max(0, -step) * 0.5 * w);
        turn('Head', Math.sin(t * 20) * 0.045 * w);
        turn('L_Upperarm', -0.3 * w);
        turn('R_Upperarm', -0.3 * w);
        break;
      }
      case 'wiggle':
      case 'dance':
        turn('Head', 0, Math.sin(t * 8) * 0.12 * w, Math.sin(t * 12) * 0.06 * w);
        turn('L_Upperarm', -0.2 * w, 0, Math.sin(t * 12) * 0.18 * w);
        turn('R_Upperarm', -0.2 * w, 0, -Math.sin(t * 12) * 0.18 * w);
        break;
      case 'pounce':
      case 'flip':
        turn('L_Thigh', 0.35 * w);
        turn('R_Thigh', 0.35 * w);
        turn('L_Calf', -0.4 * w);
        turn('R_Calf', -0.4 * w);
        turn('L_Upperarm', -0.4 * w);
        turn('R_Upperarm', -0.4 * w);
        break;
      case 'curtsy':
        turn('Head', 0.12 * w);
        turn('Spine02', 0.07 * w);
        turn('L_Thigh', 0.14 * w);
        turn('R_Thigh', 0.14 * w);
        turn('L_Calf', -0.28 * w);
        turn('R_Calf', -0.28 * w);
        turn('L_Upperarm', 0, 0, -0.18 * w);
        turn('R_Upperarm', 0, 0, 0.18 * w);
        break;
      case 'twirl':
      case 'bigspin':
      case 'cheer':
        turn('L_Upperarm', -0.25 * w, 0, -0.22 * w);
        turn('R_Upperarm', -0.25 * w, 0, 0.22 * w);
        turn('Head', -0.06 * w);
        break;
      case 'oops':
        turn('Head', 0, Math.sin(t * 9) * 0.12 * w);
        break;
    }
    if (ninja) for (const name of ['L_Upperarm', 'R_Upperarm', 'L_Forearm', 'R_Forearm']) {
      const joint = joints.get(name);
      if (joint) {
        joint.posed.copy(joint.bone.quaternion);
        joint.bone.quaternion.slerpQuaternions(joint.base, joint.posed, weight);
      }
    }
  };
}

export async function preloadModels(defs) {
  const looks = defs.map((def) => def.look).filter((look) => look.kind === 'model');
  await Promise.all(looks.map(async (look) => {
    if (models.has(look.src)) return;
    try {
      const url = modelAssetURL(look.src, new URL(import.meta.env.BASE_URL, document.baseURI));
      const gltf = await loadModelAsset(url, (bytes, base) => loader.parseAsync(bytes, base));
      finishModelMaterials(gltf.scene, look.personality);
      models.set(look.src, gltf);
    } catch (error) {
      // A missing or damaged asset must not prevent a child from playing.
      console.warn(`Could not load character model "${look.src}"; using its shape artwork.`, error);
    }
  }));
}

export function buildModel(look) {
  const gltf = models.get(look.src);
  if (!gltf) return null;

  const model = clone(gltf.scene);
  const jaw = model.getObjectByName('Jaw');
  const jawRest = jaw?.quaternion.clone();
  const jawTurn = new THREE.Quaternion();
  const jawAxis = new THREE.Vector3(0, 0, 1);
  function poseJaw(opening) {
    if (jaw) jaw.quaternion.copy(jawRest).multiply(jawTurn.setFromAxisAngle(jawAxis,
      (jaw.userData.closeAngle ?? 0.55) * (1 - opening)));
  }
  poseJaw(0);
  const animate = look.rig === 'tripo-biped' ? tripoMotion(model, look.rotationY ?? 180, look.personality) : null;
  model.traverse((node) => {
    if (node.isMesh) node.userData.sharedModelResources = true;
  });
  // The rest of the game expects a character facing -Z, with feet at Y=0.
  const facing = new THREE.Group();
  facing.rotation.y = (look.rotationY ?? 180) * Math.PI / 180;
  facing.add(model);
  const bounds = new THREE.Box3().setFromObject(facing);
  const size = bounds.getSize(new THREE.Vector3());
  const scale = (look.height ?? 1.85) / size.y;
  facing.scale.setScalar(scale);
  facing.position.set(-(bounds.min.x + bounds.max.x) * scale / 2,
    -bounds.min.y * scale, -(bounds.min.z + bounds.max.z) * scale / 2);

  // Keep normalization inside a separate group: the runner's squash, bounce,
  // and celebration code intentionally animates the outer group's transform.
  const group = new THREE.Group();
  group.add(facing);
  let mixer;
  const clip = gltf.animations.find((animation) => animation.name === look.animation)
    ?? gltf.animations[0];
  if (clip) {
    mixer = new THREE.AnimationMixer(model);
    mixer.clipAction(clip).play();
    mixer.update(0);
  }
  return {
    group,
    tagged: {},
    update(dt, speed, pose) {
      const opening = pose && ['roar', 'runRoar'].includes(pose.kind) ? roarOpening(pose.time, pose.duration) : 0;
      poseJaw(opening);
      if (mixer) {
        mixer.timeScale = THREE.MathUtils.clamp(speed / 4, 0.65, 1.8);
        mixer.update(dt);
      } else animate?.(dt, speed, pose);
    },
  };
}
