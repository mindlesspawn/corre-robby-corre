// Turns a character's "look" (from src/characters.js) into something the game can show,
// and makes it move, react, do tricks, and change expression.

import * as THREE from 'three';
import { buildModel } from './model-looks.js';
import { MOVE_SECONDS, moveDeck, ninjaLocomotion, partyMotion, poseWeight, roarOpening, tapTurn } from './character-motion.js';

const DEG = Math.PI / 180;
const X_AXIS = new THREE.Vector3(1, 0, 0);
const Z_AXIS = new THREE.Vector3(0, 0, 1);

// The tricks a character does when it has none of its own listed.
const DEFAULT_TRICKS = ['flip', 'bigspin', 'dance'];

function makeGeometry(part) {
  const [a = 1, b = a, c = a] = part.size ?? [];
  const around = part.smooth ? 28 : 14;
  switch (part.shape) {
    case 'ball':
      return new THREE.SphereGeometry(a / 2, around, Math.round(around * 0.7));
    case 'cylinder':
      return new THREE.CylinderGeometry(a / 2, a / 2, b, 16);
    case 'cone':
      return new THREE.ConeGeometry(a / 2, b, 16);
    case 'arc':
      // Half a ring, open side down. Turn it 180 degrees for a smile.
      return new THREE.TorusGeometry(a / 2, b / 2, 8, 20, Math.PI);
    default:
      return new THREE.BoxGeometry(a, b, c);
  }
}

function makeMaterial(part) {
  const options = { color: part.color ?? '#cccccc', flatShading: !part.smooth };
  return part.shiny
    ? new THREE.MeshPhongMaterial({ ...options, shininess: 90, specular: 0x555555 })
    : new THREE.MeshLambertMaterial(options);
}

// kind: 'shapes'
function buildShapes(parts = []) {
  const group = new THREE.Group();
  const tagged = {};
  const moods = [];
  for (const part of parts) {
    const mesh = new THREE.Mesh(makeGeometry(part), makeMaterial(part));
    const [x, y, z] = part.at ?? [0, 0, 0];
    if (part.scale) mesh.scale.set(...part.scale);
    if (part.turn) mesh.rotation.set(part.turn[0] * DEG, part.turn[1] * DEG, part.turn[2] * DEG);
    if (part.mood) moods.push({ mesh, moods: [].concat(part.mood) });

    if (part.tag) {
      // Parts with the same tag move together around one pivot point.
      let pivot = tagged[part.tag];
      if (!pivot) {
        pivot = new THREE.Group();
        const [px, py, pz] = part.pivot ?? part.at ?? [0, 0, 0];
        pivot.position.set(px, py, pz);
        group.add(pivot);
        tagged[part.tag] = pivot;
      }
      mesh.position.set(x - pivot.position.x, y - pivot.position.y, z - pivot.position.z);
      pivot.add(mesh);
    } else {
      mesh.position.set(x, y, z);
      group.add(mesh);
    }
  }
  return { group, tagged, moods };
}

// The one place that knows how to build each kind of look.
// Shape artwork and bundled model artwork share the same character behavior.
export function buildLook(look) {
  switch (look?.kind) {
    case 'model':
      return buildModel(look) ?? buildLook(look.fallback);
    case 'shapes':
      return buildShapes(look.parts);
    default:
      throw new Error(`Unknown look kind "${look?.kind}". Add it to buildLook() in src/looks.js.`);
  }
}

export function disposeObject(object) {
  object.traverse((child) => {
    child.skeleton?.dispose();
    if (child.isInstancedMesh) child.dispose(); // release per-instance GPU buffers for courtyard tiles/hints
    // The model cache owns these resources; another character instance or
    // renderer may still be using them after this instance leaves the scene.
    if (child.userData.sharedModelResources) return;
    child.geometry?.dispose();
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    materials.forEach((material) => {
      material?.map?.dispose();
      material?.dispose();
    });
  });
}

const smooth = (p) => p * p * (3 - 2 * p);

// Builds a character ready to place in the scene.
//   root     put this in the scene and move it around
//   front    how far it sticks out toward the doors
//   update   call every frame to animate it
//   react    'cheer' (jump and spin), 'oops' (dizzy wobble), 'party' (keeps celebrating),
//            'trick' (the character's next special trick), or a trick by name:
//            'flip' (backflip), 'bigspin' (high jump, two spins), 'dance' (side-to-side wiggle)
//   calm     back to normal
export function buildCharacter(def) {
  const ninja = def.id === 'ninja';
  const root = new THREE.Group();
  const reaction = new THREE.Group(); // jumps, spins and wobbles
  const flipper = new THREE.Group(); // turns head over heels around the character's middle
  const unflip = new THREE.Group();
  const lean = new THREE.Group(); // tilts into a lane change
  root.add(reaction);
  reaction.add(flipper);
  flipper.add(unflip);
  unflip.add(lean);

  const { group: body, tagged, moods = [], update: updateModel } = buildLook(def.look);
  if (def.facesCamera) body.rotation.y = Math.PI;

  const size = new THREE.Box3().setFromObject(body);
  const front = Math.max(0.3, -size.min.z);
  const radius = Math.max(0.2, (size.max.x - size.min.x) / 2);
  const middle = Math.max(0.3, size.max.y / 2);
  flipper.position.y = middle;
  unflip.position.y = -middle;
  // A backflip goes head-first away from the way the character is looking.
  const backward = def.facesCamera ? -1 : 1;

  let spin = null;
  if (def.move === 'roll') {
    spin = new THREE.Group();
    spin.position.y = radius;
    body.position.y = -radius;
    spin.add(body);
    unflip.add(spin);
  } else {
    lean.add(body);
  }

  // Expressions: a part with mood 'oops' only shows while the character is in that mood.
  function setMood(name) {
    const known = moods.some((entry) => entry.moods.includes(name));
    const show = known ? name : 'calm';
    for (const entry of moods) entry.mesh.visible = entry.moods.includes(show);
  }
  setMood('calm');

  const tricks = def.tricks?.length ? def.tricks : DEFAULT_TRICKS;
  const drawTrick = def.variedMoves ? moveDeck(tricks) : null;
  const drawCheer = def.cheers?.length ? moveDeck(def.cheers) : null;
  const drawMistake = def.mistakes?.length ? moveDeck(def.mistakes) : null;
  let nextTrick = 0;
  let phase = 0;
  let acting = null; // { kind, time }
  let pose = null;
  let blinkIn = 1.5 + Math.random() * 2;
  let blinkFor = 0;

  function stand() {
    reaction.scale.set(1, 1, 1);
    reaction.position.set(0, 0, 0);
    reaction.rotation.set(0, 0, 0);
    flipper.rotation.set(0, 0, 0);
  }

  function calm() {
    acting = null;
    pose = null;
    stand();
    setMood('calm');
  }

  function playReaction(dt) {
    stand();
    if (!acting) return;
    acting.time += dt;
    const party = acting.kind === 'party' || acting.kind === 'victory';
    const greeting = acting.kind === 'greet';
    if (party && !def.party) {
      const p = (acting.time % 0.8) / 0.8;
      reaction.position.y = Math.sin(Math.PI * p);
      if (Math.floor(acting.time / 0.8) % 2) flipper.rotation.x = backward * p * Math.PI * 2;
      else reaction.rotation.y = p * Math.PI * 2;
      return;
    }
    let kind = greeting ? 'wave' : acting.kind;
    let s = acting.time;
    if (party) {
      const intro = acting.kind === 'victory' ? ({ apple: 'bigspin', princess: 'twirl', ninja: 'tornado', dino: 'roar' }[def.id] ?? def.partyIntro) : def.partyIntro;
      const introDuration = intro === 'roar' ? 3 : intro ? MOVE_SECONDS[intro] + 0.2 : 0;
      if (s < introDuration) kind = intro;
      else { kind = 'partyDance'; s -= introDuration; }
    }
    const duration = greeting || kind === 'partyDance' ? Infinity : MOVE_SECONDS[kind] ?? 1.2;
    pose = { kind, time: s, duration, party, clock: acting.time };
    const weight = poseWeight(s, duration);

    switch (kind) {
      case 'tap': {
        const bop = Math.sin(Math.min(1, s / duration) * Math.PI);
        reaction.rotation.y = tapTurn(s, duration);
        reaction.position.y = bop * 0.035;
        reaction.rotation.z = Math.sin(s * 5) * 0.025 * bop;
        break;
      }
      case 'runRoar': {
        const open = roarOpening(s, duration);
        // A three-quarter view makes the opening jaw readable while the feet
        // keep their ordinary running stride.
        reaction.rotation.y = -0.38 * open;
        reaction.rotation.x = backward * 0.025 * open;
        break;
      }
      case 'cheer': {
        const p = Math.min(1, s / 0.6);
        reaction.position.y = Math.sin(Math.PI * p) * 0.9;
        reaction.rotation.y = smooth(p) * Math.PI * 2;
        break;
      }
      case 'flip': {
        const p = Math.min(1, s / 0.8);
        reaction.position.y = Math.sin(Math.PI * p) * 1.5;
        flipper.rotation.x = backward * smooth(p) * Math.PI * 2;
        break;
      }
      case 'bigspin': {
        const p = Math.min(1, s / 0.85);
        reaction.position.y = Math.sin(Math.PI * p) * 1.3;
        reaction.rotation.y = smooth(p) * Math.PI * 4;
        break;
      }
      case 'dance': {
        const fade = (1 - Math.min(1, s / 1.2) * 0.4) * weight;
        reaction.rotation.z = Math.sin(s * 14) * 0.32 * fade;
        reaction.position.y = Math.abs(Math.sin(s * 14)) * 0.28 * weight;
        break;
      }
      case 'oops': {
        const p = Math.min(1, s / 0.9);
        reaction.rotation.z = Math.sin(s * 22) * 0.3 * (1 - p);
        break;
      }
      case 'wave':
        reaction.rotation.z = Math.sin(s * 6) * (ninja ? 0.012 : 0.035) * weight;
        break;
      case 'nod':
        reaction.position.y = Math.abs(Math.sin(s * 9)) * 0.1 * weight;
        break;
      case 'curious':
        reaction.rotation.z = Math.sin(s * 3) * 0.07 * weight;
        break;
      case 'stomp':
        reaction.position.y = Math.abs(Math.sin(s * 10)) * 0.15 * weight;
        reaction.rotation.z = Math.sin(s * 10) * 0.09 * weight;
        break;
      case 'wiggle':
        reaction.rotation.y = Math.sin(s * 12) * 0.28 * weight;
        reaction.rotation.z = Math.sin(s * 6) * 0.1 * weight;
        break;
      case 'pounce': {
        const air = Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (s - 0.2) / 0.7))));
        reaction.position.y = air * 0.95;
        reaction.rotation.x = backward * Math.sin(s * 5) * 0.12 * weight;
        break;
      }
      case 'twirl': {
        const p = Math.min(1, s / 1.0);
        reaction.rotation.y = smooth(p) * Math.PI * 2;
        reaction.position.y = Math.sin(Math.PI * p) * 0.2;
        break;
      }
      case 'curtsy':
        reaction.rotation.x = backward * 0.12 * weight;
        break;
      case 'cartwheel': {
        const p = Math.min(1, s / 1.05);
        reaction.position.y = Math.sin(Math.PI * p) * 0.85;
        flipper.rotation.z = smooth(p) * Math.PI * 2;
        break;
      }
      case 'tornado': {
        const p = Math.min(1, s / 1.1);
        reaction.position.y = Math.sin(Math.PI * p) * 1.35;
        reaction.rotation.y = smooth(p) * Math.PI * 6;
        break;
      }
      case 'kick':
        reaction.rotation.z = -0.14 * weight;
        break;
      case 'bow':
        reaction.rotation.x = backward * 0.22 * weight;
        break;
      case 'roar': {
        const open = roarOpening(s, duration);
        reaction.rotation.x = backward * (0.04 * weight + 0.02 * open);
        reaction.position.y = -0.09 * weight + 0.17 * open;
        reaction.rotation.y = Math.sin(s * 3) * 0.045 * open;
        break;
      }
      case 'kata':
        reaction.rotation.y = Math.sin(s * (ninja ? 6 : 8)) * (ninja ? 0.06 : 0.18) * weight;
        break;
      case 'partyDance': {
        const { step, bounce, shuffle } = partyMotion(acting.time);
        reaction.position.x = step * (ninja ? 0.055 : 0.1) * weight;
        reaction.position.y = bounce * (ninja ? 0.035 : 0.075) * weight;
        reaction.rotation.z = step * (ninja ? 0.025 : 0.055) * weight;
        reaction.rotation.y = step * (0.025 + shuffle * (ninja ? 0.025 : 0.06)) * weight;
        break;
      }
      case 'groove':
      case 'disco':
      case 'shuffle': {
        const beat = s * Math.PI * (ninja ? 3 : 4);
        reaction.position.x = Math.sin(beat / 2) * (ninja ? 0.07 : 0.17) * weight;
        reaction.position.y = Math.abs(Math.sin(beat)) * (ninja ? 0.06 : 0.17) * weight;
        reaction.rotation.z = Math.sin(beat / 2) * (ninja ? 0.04 : 0.12) * weight;
        reaction.rotation.y = (kind === 'shuffle' ? Math.sin(beat) * (ninja ? 0.07 : 0.3)
          : Math.sin(beat / 2) * (ninja ? 0.035 : 0.1)) * weight;
        break;
      }
      default:
        calm();
    }
    if (!party && !greeting && s >= duration) calm();
  }

  return {
    def,
    root,
    front,
    calm,
    get reacting() { return acting !== null; },

    react(kind) {
      let chosen = kind;
      if (kind === 'trick') {
        chosen = drawTrick ? drawTrick() : tricks[nextTrick % tricks.length];
        nextTrick += 1;
      }
      if (kind === 'cheer' && drawCheer) chosen = drawCheer();
      if (kind === 'oops' && drawMistake) chosen = drawMistake();
      acting = { kind: chosen, time: 0 };
      setMood(kind === 'oops' ? 'oops' : 'yay');
      return chosen;
    },

    // speed: how fast the belt moves. sideways: -1..1, how hard it is changing lanes.
    // dx: how far it moved sideways this frame.
    update(dt, speed, sideways, dx) {
      const stepsPerSecond = 1.5 + speed * 0.13;
      phase += dt * stepsPerSecond * Math.PI * 2;
      playReaction(dt);
      updateModel?.(dt, speed, pose);
      // The reaction owns the dance. Don't add a second, unrelated jogging or
      // apple-bounce cycle underneath it.
      if (pose?.party) {
        body.position.y = 0;
        body.scale.set(1, 1, 1);
        lean.rotation.z = 0;
        return;
      }

      if (tagged.eyes) {
        blinkIn -= dt;
        if (blinkIn <= 0) {
          blinkFor = 0.13;
          blinkIn = 2.2 + Math.random() * 2.5;
        }
        blinkFor -= dt;
        tagged.eyes.scale.y = blinkFor > 0 ? 0.12 : 1;
      }

      if (def.move === 'roll') {
        spin.rotateOnWorldAxis(X_AXIS, (-speed * dt) / radius);
        spin.rotateOnWorldAxis(Z_AXIS, -dx / radius);
        return;
      }

      lean.rotation.z = -sideways * 0.3;

      if (def.move === 'bounce') {
        // Stays upright and bounces along, squashing a little when it lands.
        const air = Math.abs(Math.sin(phase / 2));
        const squash = 1 - air;
        body.position.y = air * 0.26;
        body.scale.set(1 + squash * 0.07, 0.93 + air * 0.1, 1 + squash * 0.07);
        lean.rotation.z += Math.sin(phase / 2) * 0.07;
        if (tagged.leaf) tagged.leaf.rotation.z = Math.sin(phase) * 0.18;
        if (tagged.tail) tagged.tail.rotation.y = Math.sin(phase / 2) * 0.35;
        if (tagged.armL) tagged.armL.rotation.z = -0.25 - air * 0.5;
        if (tagged.armR) tagged.armR.rotation.z = 0.25 + air * 0.5;
        return;
      }

      if (def.move === 'hop') {
        const air = Math.abs(Math.sin(phase / 2));
        body.position.y = air * 0.42;
        body.scale.y = 0.92 + air * 0.12;
        if (tagged.tail) tagged.tail.rotation.x = -air * 0.5;
        if (tagged.ears) tagged.ears.rotation.x = -air * 0.22;
        return;
      }

      // 'run'
      const swing = Math.sin(phase);
      body.position.y = Math.abs(swing) * (ninja ? 0.025 * ninjaLocomotion(speed, pose) : 0.08);
      if (tagged.legL) tagged.legL.rotation.x = swing * 0.9;
      if (tagged.legR) tagged.legR.rotation.x = -swing * 0.9;
      if (tagged.armL) tagged.armL.rotation.x = -swing * 0.6;
      if (tagged.armR) tagged.armR.rotation.x = swing * 0.6;
      if (tagged.tail) tagged.tail.rotation.y = Math.sin(phase / 2) * 0.3;
    },
  };
}

// Takes a small snapshot of each character for the picker on the start screen.
// Returns { characterId: imageUrl }. If snapshots cannot be made, returns {}.
// Cuts a snapshot down to the character and scales it to fill the picture, so every
// character looks the same size in its tile. Without this a long tail or a pair of swords
// pushes the camera back and makes that character look small.
function fillFrame(source, pixels) {
  const size = source.width;
  const scratch = document.createElement('canvas');
  scratch.width = size;
  scratch.height = size;
  const g = scratch.getContext('2d', { willReadFrequently: true });
  g.drawImage(source, 0, 0);
  const { data } = g.getImageData(0, 0, size, size);

  let [left, right, top, bottom] = [size, -1, size, -1];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (data[(y * size + x) * 4 + 3] <= 16) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  if (right < left) return source.toDataURL('image/png'); // nothing was drawn

  const [wide, tall] = [right - left + 1, bottom - top + 1];
  const fit = (pixels * 0.86) / Math.max(wide, tall); // a little air around it
  const out = document.createElement('canvas');
  out.width = pixels;
  out.height = pixels;
  out
    .getContext('2d')
    .drawImage(scratch, left, top, wide, tall, (pixels - wide * fit) / 2, (pixels - tall * fit) / 2, wide * fit, tall * fit);
  return out.toDataURL('image/png');
}

export function renderThumbnails(defs, pixels = 220) {
  const shots = {};
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  } catch {
    return shots;
  }
  renderer.setSize(pixels * 2, pixels * 2, false);
  renderer.setClearColor(0x000000, 0);

  for (const def of defs) {
    try {
      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.4));
      const sun = new THREE.DirectionalLight(0xffffff, 1.5);
      sun.position.set(3, 6, 5);
      scene.add(sun);

      const character = buildCharacter(def);
      // Turned to show its face. A character that already faces the camera only needs a little turn.
      character.root.rotation.y = def.facesCamera ? -0.3 : Math.PI * 0.8;
      scene.add(character.root);

      const box = new THREE.Box3().setFromObject(character.root);
      const centre = box.getCenter(new THREE.Vector3());
      const extent = box.getSize(new THREE.Vector3());
      const reach = Math.max(extent.x, extent.y, extent.z) * 0.62;

      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
      camera.position.set(centre.x, centre.y + reach * 0.4, centre.z + reach / Math.tan(15 * DEG));
      camera.lookAt(centre);

      renderer.render(scene, camera);
      shots[def.id] = fillFrame(renderer.domElement, pixels);
      disposeObject(character.root);
    } catch (error) {
      console.warn(`Could not draw a snapshot of "${def.id}"`, error);
    }
  }

  renderer.dispose();
  renderer.forceContextLoss();
  return shots;
}
