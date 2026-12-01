// The 3D world and the rules of a run: treadmill, runner, doors, right and wrong.
// It knows nothing about menus, saving, or speech. It reports what happens through "events".

import * as THREE from 'three';
import { COLORS, CONFIG, DOOR_COLORS, THEME, roundRules, playModeOrDefault } from './config.js';
import { buildCharacter, disposeObject } from './looks.js';
import { CHARACTERS } from './characters.js';
import { buildScenery, createPathTexture, PATH_REPEAT, sceneFor, updateScenery } from './scenery.js';
import { MOVE_SECONDS } from './character-motion.js';
import { drawFace, faceSpot } from './faces.js';
import { ITEMS, LEVELS, SHAPES, THINGS, makeQuestion, shuffle } from './questions.js';
import { emojiImage } from './emoji.js';
import { objectLayout } from './quantity-layout.js';
import { learningQuestion, learnFromAnswer, restoreLearning } from './learning.js';
import { celebrationStage, PARTY_SPOTS as DANCE_SPOTS, partyJump, partyHeight, partyScale, partyFraming } from './celebration.js';
import { PartyBubbles, PARTY_POP_END } from './party-rewards.js';

const LANE_X = [-CONFIG.laneWidth, 0, CONFIG.laneWidth];
const BELT_HALF = CONFIG.laneWidth * 1.5;

const FRONT_Z = 0; // where the runner normally is
const BACK_Z = 2.9; // where a wrong door bumps it to
const EDGE_Z = 5.4; // back end of the treadmill (nearest the camera)
const FAR_Z = -100; // far end, hidden in the haze
const FLOOR_Y = -1;

const CAMERA_HEIGHT_ANGLE = (24 * Math.PI) / 180; // how steeply the camera looks down on the runner
const RUNNER_SCREEN_SPOT = 0.84; // how far down the screen the bumped-back runner sits (0 top, 1 bottom)

const IDLE_SPEED = 4;
const LOCK_TIME = 0.16; // the lane choice is fixed this many seconds before the doors arrive
const CHOICE_Z = -CONFIG.choiceDistance;
const DOOR_OPEN_TIME = 0.13;
const DOOR_HEIGHT = 2.8;
const SIGN_HEIGHT = 2.25;
const SIGN_TOP_Y = DOOR_HEIGHT + 0.3 + SIGN_HEIGHT + 0.05; // the very top of a door's sign
const SPARKS_PER_POP = 14;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// Where the dots go on a door's sign: like the faces of a dice up to six, then two rows
// of five.
function dotLayout(count, w, h) {
  const n = clamp(Math.round(count), 1, 10);
  if (n <= 6) {
    const r = Math.min(w, h) * 0.13;
    const [left, mid, right] = [w * 0.24, w * 0.5, w * 0.76];
    const [top, centre, bottom] = [h * 0.24, h * 0.5, h * 0.76];
    const faces = {
      1: [[mid, centre]],
      2: [[left, top], [right, bottom]],
      3: [[left, top], [mid, centre], [right, bottom]],
      4: [[left, top], [right, top], [left, bottom], [right, bottom]],
      5: [[left, top], [right, top], [mid, centre], [left, bottom], [right, bottom]],
      6: [[left, top], [mid, top], [right, top], [left, bottom], [mid, bottom], [right, bottom]],
    };
    return faces[n].map(([x, y]) => [x, y, r]);
  }
  const r = w * 0.075;
  return Array.from({ length: n }, (_, i) => [w * (0.14 + (i % 5) * 0.18), h * (i < 5 ? 0.32 : 0.68), r]);
}
const lambert = (color) => new THREE.MeshLambertMaterial({ color });

export class Game {
  constructor(canvas, events = {}) {
    this.canvas = canvas;
    this.events = events;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(THEME.sky);
    this.scene.fog = new THREE.Fog(THEME.sky, 60, 116);

    this.camera = new THREE.PerspectiveCamera(46, 1, 1, 260);
    this.cameraHome = new THREE.Vector3();
    this.raycaster = new THREE.Raycaster();

    this.mode = 'idle'; // idle | tutorial | running | finishing | over | paused
    this.speed = IDLE_SPEED;
    this.character = null;
    this.gameId = CONFIG.game;
    this.age = CONFIG.age;
    this.level = 0;
    this.reached = 0;
    this.shake = 0;
    this.topClear = 0.28;
    this.pace = CONFIG.paces[CONFIG.pace];

    this.buildWorld();
    this.buildRow();
    this.buildSparks();
    this.resetRun();
    this.resize();

    this.last = performance.now();
    this.frame = this.frame.bind(this);
    requestAnimationFrame(this.frame);
  }

  // --- Building the world ---------------------------------------------------

  buildWorld() {
    const scene = this.scene;
    scene.add(new THREE.HemisphereLight(0xffffff, 0x9bbf8a, 1.3));
    const sun = new THREE.DirectionalLight(0xffffff, 1.5);
    sun.position.set(5, 12, 8);
    scene.add(sun);

    const length = EDGE_Z - FAR_Z;
    const midZ = (EDGE_Z + FAR_Z) / 2;
    const fullWidth = BELT_HALF * 2 + 1.2;

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), lambert(THEME.floor));
    this.worldMaterials = { floor: floor.material, rails: [] };
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, FLOOR_Y, -120);
    scene.add(floor);

    const body = new THREE.Mesh(new THREE.BoxGeometry(fullWidth, 1, length), lambert(THEME.treadmillBody));
    this.worldMaterials.body = body.material;
    body.position.set(0, -0.52, midZ);
    scene.add(body);

    const belt = new THREE.Mesh(new THREE.PlaneGeometry(BELT_HALF * 2, length), lambert(THEME.belt));
    this.worldMaterials.path = belt.material;
    belt.rotation.x = -Math.PI / 2;
    belt.position.set(0, 0, midZ);
    scene.add(belt);

    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, length), lambert(THEME.rail));
      rail.position.set(side * (BELT_HALF + 0.3), -0.01, midZ);
      this.worldMaterials.rails.push(rail.material);
      scene.add(rail);
    }

    this.pathOffset = 0;

    this.setScene(CONFIG.game, 0);

    // Soft round shadow under the runner.
    this.shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.62, 20),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false }),
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.06;
    scene.add(this.shadow);
  }

  setScene(game, level) {
    const theme = sceneFor(game, level, this.character?.def.id);
    // A castle can keep its setting while changing between neutral and yellow paving.
    if (theme === this.sceneAppearance) return;
    this.sceneAppearance = theme;
    this.sceneTheme = theme.id;
    if (this.scenery) {
      this.scene.remove(this.scenery);
      disposeObject(this.scenery);
    }
    this.scenery = buildScenery(theme);
    this.scene.add(this.scenery);
    this.scene.background.set(theme.sky);
    this.scene.fog.color.set(theme.sky);
    const mats = this.worldMaterials;
    mats.floor.color.set(theme.floor);
    // Release the old theme's texture when moving to another setting.
    mats.path.map?.dispose();
    const texture = createPathTexture(theme, THEME.laneLine);
    texture.repeat.set(1, (EDGE_Z - FAR_Z) / PATH_REPEAT);
    texture.offset.y = this.pathOffset / PATH_REPEAT;
    texture.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    mats.path.map = texture;
    mats.path.color.set('#ffffff');
    mats.path.needsUpdate = true;
    mats.body.color.set(theme.edge);
    mats.rails.forEach(material => material.color.set(theme.edge));
  }

  // One row of three doors, reused for every question.
  buildRow() {
    const group = new THREE.Group();
    group.visible = false;
    this.scene.add(group);

    const width = CONFIG.laneWidth - 0.1;
    const post = 0.16;
    const panelWidth = width - post * 2;
    const signWidth = CONFIG.laneWidth - 0.08;
    const signHeight = SIGN_HEIGHT;
    const signY = DOOR_HEIGHT + 0.3 + signHeight / 2;
    const anisotropy = this.renderer.capabilities.getMaxAnisotropy();

    this.doors = LANE_X.map((x) => {
      const door = new THREE.Group();
      door.position.x = x;
      group.add(door);

      const frameMaterial = lambert('#ffffff');
      const panelMaterial = lambert('#ffffff');
      const knobMaterial = lambert('#ffffff');

      for (const side of [-1, 1]) {
        const upright = new THREE.Mesh(new THREE.BoxGeometry(post, DOOR_HEIGHT, 0.3), frameMaterial);
        upright.position.set(side * (width / 2 - post / 2), DOOR_HEIGHT / 2, 0);
        door.add(upright);
      }
      const top = new THREE.Mesh(new THREE.BoxGeometry(width, 0.3, 0.3), frameMaterial);
      top.position.set(0, DOOR_HEIGHT + 0.15, 0);
      door.add(top);

      // The panel hangs from a hinge on its left edge and swings away from the runner.
      const hinge = new THREE.Group();
      hinge.position.set(-panelWidth / 2, 0, 0);
      door.add(hinge);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(panelWidth, DOOR_HEIGHT, 0.1), panelMaterial);
      panel.position.set(panelWidth / 2, DOOR_HEIGHT / 2, 0);
      hinge.add(panel);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), knobMaterial);
      knob.position.set(panelWidth - 0.24, DOOR_HEIGHT * 0.45, 0.1);
      hinge.add(knob);

      // The sign on top, showing this door's answer. The game writes the number itself.
      // Games without written answers (colors) hide the sign.
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 600; // matches the taller card without stretching the answer artwork
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = anisotropy;
      const signMaterial = new THREE.MeshBasicMaterial({ map: texture });
      const signGroup = new THREE.Group();
      signGroup.position.set(0, signY, 0);
      door.add(signGroup);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(signWidth, signHeight), signMaterial);
      sign.position.z = 0.16;
      signGroup.add(sign);
      const signBack = new THREE.Mesh(new THREE.BoxGeometry(signWidth + 0.06, signHeight + 0.06, 0.12), frameMaterial);
      signBack.position.z = 0.09;
      signGroup.add(signBack);

      return {
        group: door,
        hinge,
        signGroup,
        canvas,
        texture,
        frameMaterial,
        panelMaterial,
        tapMeshes: [panel, ...door.children.filter(child => child.isMesh)],
        signTarget: signBack,
        materials: [frameMaterial, panelMaterial, knobMaterial, signMaterial],
        opening: false,
        open: 0,
        pulse: 0,
      };
    });

    this.row = { group, state: 'none', z: 0, age: 0, fade: 1, locked: false, correct: false, chosen: 1, question: null };
  }

  // Writes a door's answer on its sign: a number, or that many dots.
  drawSign(door, value, mood = 'signPlain') {
    if (!door.signGroup.visible) return;
    const turn = (door.signTurn = (door.signTurn ?? 0) + 1); // tells a late picture its sign has moved on
    const { canvas } = door;
    const g = canvas.getContext('2d');
    const { back, text: ink } = THEME[mood];
    const w = canvas.width;
    const h = canvas.height;

    g.clearRect(0, 0, w, h);
    g.fillStyle = back;
    g.fillRect(0, 0, w, h);

    if (this.row.question?.doors === 'objects') {
      // Keep the fruit readable even during feedback; the frame carries the result color.
      g.fillStyle = '#fffdf5'; g.fillRect(0, 0, w, h);
      g.strokeStyle = mood === 'signRight' ? '#25753b' : mood === 'signWrong' ? '#b15b23' : '#26355f';
      g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16);
      const { doorItem, doorLayout } = this.row.question;
      const emoji = ITEMS[doorItem];
      const picture = emojiImage(emoji, () => {
        if (door.signTurn === turn) this.drawSign(door, value, mood);
      });
      const size = w * 0.28; // Larger pictures, identical across choices so size cannot give the answer away.
      g.save(); g.shadowColor = 'rgba(25, 36, 62, .65)'; g.shadowBlur = 3; g.shadowOffsetY = 2;
      for (const [x, y] of objectLayout(value, doorLayout)) {
        if (picture?.img) g.drawImage(picture.img, x * w - size / 2, y * h - size / 2, size, size);
        else if (picture?.failed) {
          g.font = `${Math.round(size)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
          g.fillStyle = ink;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(emoji, x * w, y * h);
        }
      }
      g.restore();
      door.texture.needsUpdate = true;
      return;
    }

    if (this.row.question?.doors === 'dots') {
      g.fillStyle = ink;
      g.fillStyle = ink;
      for (const [x, y, r] of dotLayout(value, w, h)) {
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      }
      door.texture.needsUpdate = true;
      return;
    }

    // A little picture of a thing (the princess, animal and fruit games). The pictures
    // come with the game (see emoji.js) and main.js fetches them when the game opens.
    if (this.row.question?.doors === 'things') {
      const emoji = THINGS[value] ?? '';
      // Should a picture still be on its way, the sign is drawn again when it arrives.
      const picture = emojiImage(emoji, () => {
        if (door.signTurn === turn) this.drawSign(door, value, mood);
      });
      if (picture?.img) {
        const size = h * 0.7;
        g.drawImage(picture.img, (w - size) / 2, (h - size) / 2, size, size);
      } else if (picture?.failed) {
        // Only when the picture cannot be loaded: the device's own emoji.
        g.font = `${Math.round(h * 0.62)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
        g.fillStyle = ink;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(emoji, w / 2, h * 0.54);
      }
      door.texture.needsUpdate = true;
      return;
    }

    // A shape, drawn in one color so only the shape tells the doors apart.
    if (this.row.question?.doors === 'shapes') {
      // Some levels draw a shape smaller, tilted, or in other proportions (see questions.js).
      const form = this.row.question.forms?.[value];
      const scale = ((h * 0.82) / 100) * (form?.size ?? 1);
      g.save();
      g.translate(w / 2, h / 2);
      g.rotate(((form?.turn ?? 0) * Math.PI) / 180);
      g.scale(scale, scale);
      g.translate(-50, -50);
      g.fillStyle = ink;
      const outline = form?.path ?? SHAPES[value] ?? '';
      g.fill(new Path2D(outline));
      g.restore();
      // The shape's face stays the right way up however the shape is turned.
      const spot = faceSpot(outline);
      const turn = ((form?.turn ?? 0) * Math.PI) / 180;
      const [dx, dy] = [spot.x - 50, spot.y - 50];
      drawFace(
        g,
        w / 2 + scale * (dx * Math.cos(turn) - dy * Math.sin(turn)),
        h / 2 + scale * (dx * Math.sin(turn) + dy * Math.cos(turn)),
        spot.r * scale * 0.8,
        back,
        ink,
      );
      door.texture.needsUpdate = true;
      return;
    }

    const text = String(value);
    const paired = this.row.question?.doors === 'both'; // a number with its dots underneath
    let size = paired ? 230 : 300;
    const font = (px) => `700 ${px}px "Fredoka Variable", "Arial Rounded MT Bold", "Helvetica Neue", Arial, sans-serif`;
    g.font = font(size);
    while (size > 80 && g.measureText(text).width > w - 56) {
      size -= 12;
      g.font = font(size);
    }
    g.fillStyle = ink;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, (paired ? h * 0.4 : h / 2) + size * 0.05);
    if (paired) {
      const count = clamp(Math.round(value), 1, 10);
      const radius = Math.min(28, (w * 0.8) / (count * 2.6));
      const step = radius * 2.6;
      for (let i = 0; i < count; i++) {
        g.beginPath();
        g.arc(w / 2 + (i - (count - 1) / 2) * step, h * 0.85, radius, 0, Math.PI * 2);
        g.fill();
      }
    }
    door.texture.needsUpdate = true;
  }

  setRowFade(amount) {
    this.row.fade = amount;
    for (const door of this.doors) {
      for (const material of door.materials) {
        material.transparent = amount < 1;
        material.opacity = amount;
      }
    }
  }

  // Confetti: little cubes that pop out on a right answer and at the end of a run.
  buildSparks() {
    const geometry = new THREE.BoxGeometry(0.2, 0.2, 0.2);
    this.sparks = [];
    this.nextSpark = 0;
    for (let i = 0; i < SPARKS_PER_POP * 4; i++) {
      const color = THEME.confetti[i % THEME.confetti.length];
      const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color }));
      mesh.visible = false;
      this.scene.add(mesh);
      this.sparks.push({ mesh, velocity: new THREE.Vector3(), turn: new THREE.Vector3(), life: 0 });
    }
  }

  popSparks(x, y, z, power = 1) {
    for (let i = 0; i < SPARKS_PER_POP; i++) {
      const spark = this.sparks[this.nextSpark];
      this.nextSpark = (this.nextSpark + 1) % this.sparks.length;
      spark.mesh.position.set(x, y, z);
      spark.velocity.set((Math.random() - 0.5) * 7 * power, (3 + Math.random() * 5) * power, (Math.random() - 0.5) * 4);
      spark.turn.set(Math.random() * 10, Math.random() * 10, Math.random() * 10);
      spark.life = 0.9;
      spark.mesh.visible = true;
    }
  }

  // --- Characters -----------------------------------------------------------

  setCharacter(def) {
    if (this.character?.def === def) return;
    if (this.character) {
      this.scene.remove(this.character.root);
      disposeObject(this.character.root);
    }
    this.character = buildCharacter(def);
    this.scene.add(this.character.root);
    if (def.greeting) this.character.react(def.greeting);
  }

  // --- Starting, stopping, pausing --------------------------------------------

  resetRun() {
    this.inputVersion = (this.inputVersion ?? 0) + 1;
    this.clearDance();
    this.score = 0;
    this.doorsDone = 0;
    this.mistakes = 0;
    this.results = [];
    this.speedSteps = 0;
    this.runSpeedCredit = 0;
    this.pushedBack = false;
    this.endless = false;
    this.lane = 1;
    this.runnerX = 0;
    this.runnerZ = FRONT_Z;
    this.lastText = '';
    this.gapTimer = 0;
    this.finishTimer = 0;
    this.characterTapCooldown = 0;
    this.runningRoarIn = 5.5;
    this.confettiTimer = 0;
    this.inputLocked = false;
    this.shake = 0;
    this.row.state = 'none';
    this.row.committed = false;
    this.row.replayHold = false;
    this.row.replaySpeed = null;
    this.waitForFeedback = true;
    this.tutorialStep = null;
    this.row.group.visible = false;
    this.character?.calm();
  }

  clearDance() {
    if (this.shadow) this.shadow.visible = true;
    for (const dancer of this.dancers ?? []) {
      if (dancer === this.character) continue;
      this.scene.remove(dancer.root);
      disposeObject(dancer.root);
    }
    this.dancers = [];
    if (this.danceStage) {
      this.scene.remove(this.danceStage);
      disposeObject(this.danceStage);
      this.danceStage = null;
    }
    if (this.character) {
      this.character.root.scale.setScalar(1);
      this.character.root.rotation.y = 0;
    }
    this.partyJumpTime = 1;
    this.partyFinale = false;
    this.partyFrame = null;
    this.partyBubbles = null;
    if (this.cameraRunFov) this.camera.fov = this.cameraRunFov;
    this.camera.clearViewOffset();
    if (this.cameraRunRotation) this.camera.quaternion.copy(this.cameraRunRotation);
  }

  startDance() {
    this.clearDance();
    this.partyBubbles = new PartyBubbles();
    this.lane = 1;
    this.inputLocked = true;
    this.row.group.visible = false;
    this.shadow.visible = false;
    this.danceStage = celebrationStage();
    this.scene.add(this.danceStage);
    const guests = CHARACTERS.filter(def => def !== this.character.def);
    // Keep the opening roar visible in the front row beside the chosen runner.
    const dinosaurIndex = guests.findIndex(def => def.id === 'dino');
    if (dinosaurIndex > 0) guests.unshift(...guests.splice(dinosaurIndex, 1));
    this.dancers = [this.character, ...guests.map(def => {
      const dancer = buildCharacter(def);
      this.scene.add(dancer.root);
      return dancer;
    })];
    this.dancers.forEach((dancer, i) => {
      dancer.root.scale.setScalar(partyScale(i));
      dancer.react(i === 0 ? 'victory' : 'party');
    });
  }

  celebrateTap() {
    if (this.mode !== 'finishing' || this.endless || this.finishTimer < 2.8 || this.partyJumpTime < 0.95) return false;
    this.partyJumpTime = 0;
    this.popSparks(-2.4, 1.2, 0, 1.5);
    this.popSparks(2.4, 1.2, 0, 1.5);
    this.events.onPartyJump?.();
    return true;
  }

  finishParty() {
    if (this.endless) return false;
    return this.endRun();
  }

  popPartyBubble(id, party = this.partyBubbles) {
    if (this.mode !== 'finishing' || this.endless || !party || party !== this.partyBubbles) return false;
    const slot = party.pop(id, this.finishTimer);
    if (slot < 0) return false;
    this.popSparks((slot % 3 - 1) * 1.7, 1.5, 0.8, 0.65);
    if (this.partyJumpTime >= 0.95) this.partyJumpTime = 0;
    this.events.onPartyPop?.({ slot });
    return true;
  }

  finishContinuousRun() {
    const running = this.mode === 'running' || (this.mode === 'paused' && this.modeBeforePause === 'running');
    if (!this.continuousRun || !running || this.doorsDone < 1) return false;
    this.inputVersion++;
    this.row.state = 'none';
    this.startFinish();
    return true;
  }

  // game: which game to play (see src/questions.js). age: the age picked on the start screen.
  // level: which of that age's levels to play (0 is the first).
  // reached: the highest level open to the child, which an endless run draws from.
  // pace: 'slow', 'normal' or 'fast' (see config.js).
  // endless: true for the mode that gets faster and faster until the first miss ends it.
  startRun({ game = CONFIG.game, age = CONFIG.age, level = 0, reached = level, pace = CONFIG.pace, endless = false, playMode = CONFIG.playMode, learning } = {}) {
    this.resetRun();
    this.pace = CONFIG.paces[pace] ?? CONFIG.paces[CONFIG.pace];
    this.endless = endless;
    this.playMode = playModeOrDefault(playMode);
    this.endlessTravel = this.pace.travel;
    this.gameId = game;
    this.age = age;
    this.learning = endless ? null : restoreLearning(age, game, learning, this.playMode);
    this.level = Math.min(LEVELS - 1, Math.max(0, level));
    this.setScene(game, this.level);
    this.reached = Math.min(LEVELS - 1, Math.max(0, reached));
    this.gapTimer = 0.25;
    this.mode = 'running';
    this.character?.root.scale.setScalar(1.2);
    this.resize();
    if (this.character?.def?.greeting) this.character.react(this.character.def.greeting);
  }

  toIdle() {
    this.resetRun();
    this.mode = 'idle';
  }

  pause() {
    if (!['running', 'finishing', 'tutorial'].includes(this.mode)) return false;
    this.inputVersion = (this.inputVersion ?? 0) + 1;
    this.modeBeforePause = this.mode;
    this.mode = 'paused';
    return true;
  }

  resume() {
    if (this.mode !== 'paused') return;
    this.mode = this.modeBeforePause;
    this.last = performance.now();
  }

  // --- Player input ---------------------------------------------------------

  setLane(index, input = 'tap') {
    if (!['running', 'tutorial'].includes(this.mode) || this.inputLocked) return false;
    const tutorialPick = this.mode === 'tutorial' && this.playMode === 'pick';
    if (tutorialPick && this.tutorialStep !== 'tap') return false;
    const choosing = this.mode === 'running' && this.waitsForChoice;
    if ((choosing || tutorialPick) && input === 'swipe') return false;
    if (choosing && (this.row.state !== 'approach' || this.row.committed)) return false;
    const lane = clamp(Math.round(index), 0, LANE_X.length - 1);
    // Choosing the door directly ahead counts too; merely standing there never does.
    if (lane === this.lane && !choosing && !tutorialPick) return false;
    this.lane = lane;
    if (choosing) {
      this.row.committed = true;
      this.inputLocked = true;
    }
    this.events.onMove?.(lane);
    if (this.mode === 'tutorial') {
      if (tutorialPick) {
        this.row.committed = true;
        this.doors[lane].opening = true;
        this.inputLocked = true;
        this.tutorialStep = 'through';
        this.events.onTutorialStep?.('through');
      } else if (this.tutorialStep === 'tap' && (input === 'tap' || input === 'keyboard')) {
        this.tutorialStep = 'swipe';
        this.events.onTutorialStep?.('swipe');
      } else if (this.tutorialStep === 'swipe' && (input === 'swipe' || input === 'keyboard')) {
        this.tutorialStep = 'done';
        this.events.onTutorialStep?.('done');
      }
    }
    return true;
  }

  moveLane(direction, input = 'swipe') {
    return this.setLane(this.lane + direction, input);
  }

  // Only visible geometry is a target. Sky, scenery, floor and gaps have no answer.
  tapTarget(clientX, clientY) {
    if (!['running', 'tutorial'].includes(this.mode)) return null;
    const rect = this.canvas.getBoundingClientRect();
    const across = (clientX - rect.left) / rect.width;
    const down = (clientY - rect.top) / rect.height;
    if (across < 0 || across > 1 || down < 0 || down > 1) return null;
    this.camera.updateMatrixWorld();
    this.row.group.updateMatrixWorld(true);
    this.character.root.updateMatrixWorld(true);
    this.raycaster.setFromCamera(new THREE.Vector2(across * 2 - 1, -(down * 2 - 1)), this.camera);
    const characterMeshes = [];
    this.character.root.traverseVisible(node => { if (node.isMesh) characterMeshes.push(node); });
    const characterHit = this.raycaster.intersectObjects(characterMeshes, false)[0];
    let closest = characterHit ? { kind: 'character', distance: characterHit.distance } : null;
    if (this.row.state === 'approach' && this.row.group.visible && !this.row.locked && !this.row.committed) {
      this.doors.forEach((door, lane) => {
        const targets = [...door.tapMeshes, ...(door.signGroup.visible ? [door.signTarget] : [])];
        const hit = this.raycaster.intersectObjects(targets, false)[0];
        if (hit && (!closest || hit.distance < closest.distance)) closest = { kind: 'door', lane, distance: hit.distance };
      });
    }
    return closest;
  }

  tapAt(clientX, clientY) {
    const target = this.tapTarget(clientX, clientY);
    if (target?.kind === 'character') return this.tapCharacter();
    return target?.kind === 'door' && this.row.age >= 0.4 ? this.setLane(target.lane) : false;
  }

  tapCharacter() {
    if (!['running', 'tutorial'].includes(this.mode) || this.inputLocked || this.row.locked || this.row.committed) return false;
    if (this.characterTapCooldown > 0 || this.character.reacting) return false;
    this.character.react('tap');
    this.characterTapCooldown = MOVE_SECONDS.tap;
    this.events.onCharacterTap?.();
    return true;
  }

  updateRunningPersonality(dt) {
    this.characterTapCooldown = Math.max(0, (this.characterTapCooldown ?? 0) - dt);
    if (this.mode !== 'running' || this.character?.def?.id !== 'dino') return;
    this.runningRoarIn = Math.max(0, (this.runningRoarIn ?? 5.5) - dt);
    // Never compete with a spoken question, count-along, answer or celebration.
    if (this.row.state !== 'approach' || this.row.age < 2 || this.row.locked || this.row.committed
      || this.row.replayHold || this.inputLocked || this.character.reacting || this.events.isSpeaking?.()) return;
    if (this.runningRoarIn <= 0) {
      this.character.react('runRoar');
      this.runningRoarIn = 11 + Math.random() * 4;
    }
  }

  // --- Questions ------------------------------------------------------------

  get round() { return roundRules(this.age); }
  get continuousRun() { return !this.endless && this.playMode === 'run'; }
  get answerTotal() { return this.continuousRun ? this.doorsDone : this.round.doors; }
  get waitsForChoice() { return !this.endless && this.playMode !== 'run'; }

  travelTime() {
    if (this.endless) return this.endlessTravel;
    if (this.continuousRun) {
      const increase = Math.min(CONFIG.gentleRun.maxSpeedIncrease, (this.runSpeedCredit ?? 0) * CONFIG.gentleRun.speedPerCorrect);
      return this.pace.travel * CONFIG.gentleRun.startTravelScale / (1 + increase);
    }
    return Math.max(CONFIG.minTravelTime, this.pace.travel - CONFIG.travelTimeStep * this.speedSteps);
  }

  thinkingTime(question) {
    const ease = CONFIG.ageEase[this.age] ?? CONFIG.ageEase[6];
    const shown = ['same', 'count'].includes(question.kind) ? question.answer : question.kind === 'add' && question.pictures ? question.answer : 0;
    const counted = ['dots', 'both', 'objects'].includes(question.doors) ? Math.max(...question.choices) : 0;
    const think = this.pace === CONFIG.paces.slow ? 3.5 : this.pace === CONFIG.paces.fast ? 1.8 : 2.5;
    return think * ease.slower + Math.min(14, shown + counted) * ease.perItem + 0.5;
  }

  // Pick mode already waits. Run mode pauses the gates for speech and renews thinking time.
  replayQuestion() {
    const row = this.row;
    if (this.mode !== 'running' || this.endless || row.state !== 'approach' || row.committed || row.locked) return false;
    if (!this.waitsForChoice) {
      row.replayHold = true;
      row.replayWait = 0;
      row.replayWaitLimit = Math.max(this.events.questionSeconds?.(row.question) ?? 0,
        Math.min(24, this.events.teachingSeconds?.(row.question) ?? 0)) + CONFIG.maxWaitForVoice;
    }
    return true;
  }

  // Practice uses the actual controls and doors, with no timer, questions, or points.
  startTutorial({ age = CONFIG.age, pace = CONFIG.pace, playMode = CONFIG.playMode } = {}) {
    this.startRun({ game: 'colors', age, pace, playMode });
    this.mode = 'tutorial';
    this.nextQuestion();
    this.row.z = CHOICE_Z;
    this.row.age = 1;
    this.speed = 0;
    this.placeRow(0);
    this.tutorialStep = 'tap';
    this.events.onTutorialStep?.('tap');
  }

  updateTutorial(dt) {
    if (this.tutorialStep !== 'through') return;
    this.row.z += this.speed * dt;
    this.placeRow(dt);
    if (this.row.z > this.runnerZ + 0.9) {
      this.row.group.visible = false;
      this.tutorialStep = 'done';
      this.events.onTutorialStep?.('done');
    }
  }

  tutorialPosition(lane) {
    const rect = this.canvas.getBoundingClientRect();
    // A resized camera may not have rendered yet when the overlay asks for its position.
    this.camera.updateMatrixWorld();
    const point = new THREE.Vector3(LANE_X[lane], DOOR_HEIGHT / 2, this.row.z).project(this.camera);
    return { x: rect.left + (point.x + 1) * rect.width / 2, y: rect.top + (1 - point.y) * rect.height / 2 };
  }

  nextQuestion() {
    this.inputVersion = (this.inputVersion ?? 0) + 1;
    // Endless runs pull questions at random from every level open to the child.
    const widest = Math.min(LEVELS - 1, Math.max(this.reached, CONFIG.endless.minSteps - 1));
    const level = this.endless ? Math.floor(Math.random() * (widest + 1)) : this.level;
    const question = this.learning && !this.endless && this.mode !== 'tutorial'
      ? learningQuestion(this.age, this.gameId, this.learning, this.lastText, this.playMode)
      : makeQuestion(this.gameId, this.age, level, this.lastText);
    this.lastText = question.text;

    const row = this.row;
    row.question = question;
    row.distance = this.endless ? CONFIG.spawnDistance : this.waitsForChoice ? CONFIG.choiceDistance : CONFIG.runSpawnDistance;
    row.z = FRONT_Z - row.distance;
    // Pace controls the running animation and approach after a choice, never answer time.
    row.travelTime = this.travelTime();
    if (!this.endless && !this.waitsForChoice) {
      row.travelTime = Math.max(row.travelTime * CONFIG.ageEase[this.age].slower,
        (this.events.questionSeconds?.(question) ?? 0) + this.thinkingTime(question));
    }
    row.committed = false;
    row.replayHold = false;
    row.replaySpeed = null;
    row.age = 0;
    row.state = 'approach';
    row.locked = false;
    row.correct = false;
    row.feedbackDelay = 0;
    this.inputLocked = false;
    row.group.visible = true;
    this.setRowFade(1);

    // When the answers are colors, the doors themselves are the answers, with plain frames
    // and no signs. Otherwise the doors get three bright colors and a sign with the answer on top.
    const isColor = question.paint === true;
    const hexes = isColor ? question.choices.map((id) => COLORS[id]) : shuffle(DOOR_COLORS).slice(0, 3);
    this.doors.forEach((door, i) => {
      door.panelMaterial.color.set(hexes[i]);
      if (isColor) door.frameMaterial.color.set('#eceff1');
      else door.frameMaterial.color.set(hexes[i]).multiplyScalar(0.7);
      door.hinge.rotation.y = 0;
      door.opening = false;
      door.open = 0;
      door.pulse = 0;
      door.group.scale.set(1, 1, 1);
      door.signGroup.visible = !isColor;
      this.drawSign(door, question.choices[i]);
    });

    if (this.mode !== 'tutorial') this.events.onQuestion?.(question, {
      level, index: this.doorsDone, total: this.continuousRun ? null : this.round.doors,
    });
  }

  // Score near the doors so the reaction happens as the runner reaches the answer.
  lockIn() {
    const row = this.row;
    row.locked = true;
    row.chosen = this.lane;
    row.correct = row.chosen === row.question.correctIndex;
    this.inputLocked = true;
    if (row.correct) this.answeredRight();
  }

  report(correct, trick = false, move = null) {
    if (this.learning && !this.endless && Number.isInteger(this.row.question.learningStep)) {
      this.learning = learnFromAnswer(this.age, this.gameId, this.learning, correct, this.row.question.learningStep, this.playMode);
    }
    return this.events.onAnswer?.({
      learning: this.endless ? null : this.learning,
      correct,
      trick, // true when the runner did one of its special tricks
      move,
      question: this.row.question,
      score: this.score,
      mistakes: this.mistakes,
      results: [...this.results],
      total: this.answerTotal,
      playMode: this.playMode,
      continuous: this.continuousRun,
      endless: this.endless,
      travel: this.row.travelTime, // seconds this row of doors took to arrive
    });
  }

  answeredRight() {
    const row = this.row;
    const door = this.doors[row.chosen];
    this.score += 1;
    this.doorsDone += 1;
    this.results.push(true);
    if (this.continuousRun) {
      if (this.results.length > 6) this.results.shift();
      this.runSpeedCredit = Math.min(CONFIG.gentleRun.maxSpeedIncrease / CONFIG.gentleRun.speedPerCorrect,
        (this.runSpeedCredit ?? 0) + 1);
    }
    if (this.score % CONFIG.correctPerSpeedStep === 0) this.speedSteps += 1;

    door.opening = true;
    door.pulse = 0.65;
    this.drawSign(door, row.question.answer, 'signRight');
    this.popSparks(LANE_X[row.chosen], 1.6, this.runnerZ - 0.6, 1.25);
    // Mostly a jump and a spin; every so often a special trick (a backflip, a dance...).
    const trick = this.score % CONFIG.trickEvery === 0 && (this.endless || this.continuousRun || this.doorsDone < this.round.doors);
    const move = this.character.react(trick ? 'trick' : 'cheer');
    this.waitForFeedback = false;
    row.feedbackDelay = trick ? CONFIG.gapAfterTrick : CONFIG.gapAfterCorrect;
    if (this.endless) {
      // Every right answer makes the belt faster.
      this.endlessTravel = Math.max(CONFIG.endless.minTravel, this.endlessTravel * CONFIG.endless.faster);
      this.gapTimer = Math.min(CONFIG.gapAfterCorrect, this.endlessTravel * 0.12);
    } else {
      this.pushedBack = false; // a right answer brings the runner back to the front
      this.gapTimer = trick ? CONFIG.gapAfterTrick : CONFIG.gapAfterCorrect;
    }
    const speechTime = this.report(true, trick, move);
    if (!this.endless && Number.isFinite(speechTime)) this.gapTimer = Math.max(this.gapTimer, Math.min(3, speechTime));
  }

  // Run & choose gets three chances; Pick doors completes its short round.
  // The third correction finishes before the party. Advanced Challenge keeps its own rules.
  answeredWrong() {
    const row = this.row;
    const q = row.question;
    this.doorsDone += 1;
    this.mistakes = (this.mistakes ?? 0) + 1;
    this.results.push(false);
    if (this.continuousRun) {
      if (this.results.length > 6) this.results.shift();
      this.runSpeedCredit = Math.max(0, (this.runSpeedCredit ?? 0) - CONFIG.gentleRun.easeAfterMiss);
    }
    this.speedSteps = Math.max(0, this.speedSteps - CONFIG.speedStepsLostOnMiss);

    this.drawSign(this.doors[row.chosen], q.choices[row.chosen], 'signWrong');
    this.drawSign(this.doors[q.correctIndex], q.answer, 'signRight');
    this.doors[q.correctIndex].pulse = 1.2;
    this.shake = 0.3;
    this.character.react('oops');
    if (this.endless) {
      // The doors stay where they are, with the right one marked, while the run winds up.
      this.report(false);
      this.startFinish();
      return;
    }
    this.pushedBack = true;
    this.waitForFeedback = true;
    row.correctionAge = 0;
    row.correctionLimit = Math.max(CONFIG.maxWaitForVoice,
      Math.min(24, this.events.teachingSeconds?.(q) ?? 0));
    row.feedbackDelay = CONFIG.gapAfterWrong;
    row.state = 'pushing';
    this.gapTimer = CONFIG.gapAfterWrong;
    this.report(false);
  }

  // Pick doors and every finished Run & choose session get a full dance.
  // The advanced Challenge has a brief finish after its first miss.
  startFinish() {
    this.mode = 'finishing';
    this.finishTimer = 0;
    this.confettiTimer = 0;
    this.inputLocked = false;
    if (!this.endless) {
      this.pushedBack = false;
      this.startDance();
    }
    this.events.onFinishing?.({ score: this.score, total: this.answerTotal, endless: this.endless });
  }

  // --- Every frame ----------------------------------------------------------

  frame(now) {
    requestAnimationFrame(this.frame);
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    if (this.suspendRendering) return; // the character-world view owns the screen
    if (this.mode !== 'paused') this.update(dt);
    this.renderer.render(this.scene, this.camera);
  }

  update(dt) {
    const playing = this.mode === 'running' || this.mode === 'finishing' || (this.mode === 'tutorial' && this.playMode === 'pick');
    const travel = this.continuousRun ? this.travelTime() * (CONFIG.ageEase[this.age]?.slower ?? 1)
      : this.row.state === 'none' ? this.travelTime() : (this.row.travelTime ?? this.travelTime());
    const targetSpeed = this.dancers.length || (this.mode === 'tutorial' && this.playMode !== 'pick') ? 0
      : playing ? CONFIG.spawnDistance / travel : IDLE_SPEED;
    this.speed += (targetSpeed - this.speed) * Math.min(1, dt * 2.5);

    const distance = this.dancers.length ? 0 : this.speed * dt;
    this.pathOffset = (this.pathOffset + distance) % PATH_REPEAT;
    this.worldMaterials.path.map.offset.y = this.pathOffset / PATH_REPEAT;
    updateScenery(this.scenery, dt, distance);

    const targetX = LANE_X[this.lane];
    const before = this.runnerX;
    this.runnerX += (targetX - this.runnerX) * Math.min(1, dt * 16);
    const dx = this.runnerX - before;

    if (this.mode === 'running') this.updateRow(dt);
    if (this.mode === 'tutorial') this.updateTutorial(dt);
    if (this.mode === 'finishing') this.updateFinish(dt);
    this.updateRunningPersonality(dt);

    if (this.row.state !== 'pushing') {
      const targetZ = this.pushedBack ? BACK_Z : FRONT_Z;
      this.runnerZ += (targetZ - this.runnerZ) * Math.min(1, dt * 4);
    }

    if (this.character) {
      this.character.root.position.set(this.runnerX, 0, this.runnerZ);
      this.character.update(dt, this.dancers.length ? 0 : this.speed,
        this.dancers.length ? 0 : clamp(targetX - this.runnerX, -1, 1), this.dancers.length ? 0 : dx);
    }
    if (this.dancers.length) {
      this.partyJumpTime += dt;
      const jump = partyJump(this.partyJumpTime);
      this.danceStage?.userData.animate?.(this.finishTimer);
      this.dancers.forEach((dancer, i) => {
        const [x, z] = DANCE_SPOTS[i];
        dancer.root.position.set(x, partyHeight(i) + jump.height, z);
        dancer.root.rotation.y = jump.turn;
        if (dancer !== this.character) dancer.update(dt, 0, 0, 0);
      });
    }
    this.shadow.position.x = this.runnerX;
    this.shadow.position.z = this.runnerZ;

    for (const spark of this.sparks) {
      if (spark.life <= 0) continue;
      spark.life -= dt;
      spark.velocity.y -= 14 * dt;
      spark.mesh.position.addScaledVector(spark.velocity, dt);
      spark.mesh.rotation.x += spark.turn.x * dt;
      spark.mesh.rotation.y += spark.turn.y * dt;
      spark.mesh.scale.setScalar(Math.max(0.01, Math.min(1, spark.life / 0.5)));
      if (spark.life <= 0) spark.mesh.visible = false;
    }

    // A small wobble of the camera after a bump.
    this.camera.position.copy(this.cameraHome);
    if (this.dancers.length) {
      const blend = Math.min(1, this.finishTimer / 1.2);
      const eased = blend * blend * (3 - 2 * blend);
      const width = this.canvas.clientWidth, height = this.canvas.clientHeight;
      this.partyFrame ??= partyFraming(width, height);
      this.camera.fov = this.cameraRunFov + (44 - this.cameraRunFov) * eased;
      this.camera.setViewOffset(width, height, 0, this.partyFrame.offset * eased, width, height);
      this.camera.position.lerp(this.partyFrame.position, eased);
      const target = this.partyFrame.target;
      const runRotation = this.cameraRunRotation;
      this.camera.lookAt(target);
      this.camera.quaternion.slerpQuaternions(runRotation, this.camera.quaternion.clone(), eased);
    } else if (this.cameraRunRotation) this.camera.quaternion.copy(this.cameraRunRotation);
    if (this.shake > 0) {
      this.shake -= dt;
      const strength = Math.max(0, this.shake) * 0.5;
      this.camera.position.x += Math.sin(this.shake * 70) * strength;
      this.camera.position.y += Math.cos(this.shake * 55) * strength * 0.6;
    }
  }

  updateRow(dt) {
    const row = this.row;
    this.gapTimer -= dt;

    if (row.state === 'none') {
      if (this.gapTimer > 0) return;
      // Let the voice finish what it is saying before the next doors come, within reason.
      if (!this.endless && this.waitForFeedback && this.gapTimer > -CONFIG.maxWaitForVoice && this.events.isSpeaking?.()) return;
      const finished = this.continuousRun ? this.mistakes >= CONFIG.gentleRun.mistakesAllowed
        : this.doorsDone >= this.round.doors;
      if (!this.endless && finished) this.startFinish();
      else this.nextQuestion();
      return;
    }

    row.age += dt;
    if (this.waitsForChoice && row.state === 'approach' && !row.committed) {
      // The path and character keep running, but no answer is submitted by elapsed time.
      this.placeRow(dt);
      return;
    }

    if (row.replayHold) {
      row.replayWait += dt;
      if (row.replayWait < 0.15 || (this.events.isSpeaking?.() && row.replayWait < row.replayWaitLimit)) return;
      row.replayHold = false;
      row.replaySpeed = Math.max(0, this.runnerZ - this.character.front - row.z) / this.thinkingTime(row.question);
    }
    if (row.state === 'pushing' && this.waitForFeedback) {
      row.correctionAge = (row.correctionAge ?? 0) + dt;
      // Keep the marked answer in view while the explanation plays. The runner
      // and scenery still move; only the question's doors wait here.
      if (row.correctionAge < CONFIG.correctionHold
        || (row.correctionAge < (row.correctionLimit ?? CONFIG.maxWaitForVoice) && this.events.isSpeaking?.())) {
        this.placeRow(dt);
        return;
      }
      this.waitForFeedback = false; // already listened here; do not wait a second time after fading
    }
    const rowSpeed = !this.endless && row.locked ? Math.max(this.speed, CONFIG.spawnDistance / CONFIG.paces.normal.travel)
      : !this.endless && !this.waitsForChoice ? row.replaySpeed ?? row.distance / row.travelTime : this.speed;
    row.z += rowSpeed * dt;
    const front = this.character.front;
    const contactZ = this.runnerZ - front; // where the doors touch the runner

    if (row.state === 'approach') {
      if (!row.locked && row.z >= contactZ - rowSpeed * LOCK_TIME) this.lockIn();
      if (row.locked && row.z >= contactZ) {
        if (row.correct) row.state = 'passing';
        else {
          this.answeredWrong();
          // A previous miss may already have pushed the runner to the back. Do not
          // fall through into fading before the new correction gets its hold.
          this.placeRow(dt);
          return;
        }
      }
    }

    if (row.state === 'pushing') {
      // The closed door shoves the runner back, then fades away.
      this.runnerZ = Math.min(BACK_Z, Math.max(this.runnerZ, row.z + front));
      if (this.runnerZ >= BACK_Z) row.state = 'passing';
    }

    if (row.state === 'passing') {
      if (row.z > this.runnerZ + 0.4) this.inputLocked = false;
      // After a wrong answer the doors fade slowly, so the right one can be seen.
      const fadeFrom = row.correct ? this.runnerZ + 0.9 : this.runnerZ - front;
      const fadeTime = row.correct ? 0.18 : 0.55;
      if (row.z > fadeFrom) {
        this.setRowFade(Math.max(0, row.fade - dt / fadeTime));
        if (row.fade <= 0) {
          // Correct-answer praise and movement share one interval. After a visible
          // correction, keep only a brief settling beat as the doors clear.
          if (!this.endless && !row.correct) this.gapTimer = row.feedbackDelay ?? 0;
          row.state = 'none';
          row.group.visible = false;
          this.inputLocked = false;
        }
      }
    }

    this.placeRow(dt);
  }

  updateFinish(dt) {
    if (this.mode !== 'finishing') return;
    this.finishTimer += dt;
    this.partyBubbles?.update(this.finishTimer);
    if (!this.endless && this.dancers?.length) {
      if (this.finishTimer >= PARTY_POP_END && !this.partyFinale) {
        this.partyFinale = true;
        this.partyJumpTime = 0;
        this.popSparks(0, 3.3, -1, 1.8);
        this.events.onPartyFinale?.();
      }
      this.events.onPartyFrame?.(this.finishTimer);
    }
    this.confettiTimer -= dt;
    if (this.confettiTimer <= 0) {
      this.confettiTimer = 0.26;
      this.popSparks(
        this.runnerX + (Math.random() - 0.5) * 5,
        1.5 + Math.random() * 2.5,
        this.runnerZ - 0.5 - Math.random() * 3,
        1.25,
      );
    }
    if (this.finishTimer >= (this.endless ? CONFIG.endlessCelebrateTime : CONFIG.celebrateTime)) {
      this.endRun();
    }
  }

  endRun() {
    if (this.mode !== 'finishing') return false;
    this.mode = 'over';
    this.inputVersion = (this.inputVersion ?? 0) + 1;
    this.events.onRunEnd?.({
      endless: this.endless,
      bubblesPopped: this.endless ? null : this.partyBubbles?.popped ?? 0,
      score: this.score,
      total: this.answerTotal,
      continuous: this.continuousRun,
      level: this.level,
      results: [...this.results],
    });
    return true;
  }

  placeRow(dt) {
    const row = this.row;
    // New doors drop in from above.
    const drop = 1 - Math.min(1, row.age / 0.35);
    row.group.position.set(0, 7 * drop * drop * drop, row.z);
    for (const door of this.doors) {
      if (door.opening) {
        door.open = Math.min(1, door.open + dt / DOOR_OPEN_TIME);
        door.hinge.rotation.y = door.open * 1.7;
      }
      // The right door grows and shrinks to say "it was this one".
      if (door.pulse > 0) {
        door.pulse -= dt;
        const grow = 1 + 0.14 * Math.abs(Math.sin(door.pulse * Math.PI * 2.5));
        door.group.scale.set(grow, grow, 1);
      }
    }
  }

  // --- Fitting the view to the screen ---------------------------------------

  // How much of the top of the screen the question area covers (0 to 1).
  // The view is framed so that the door signs never go under it.
  setTopClear(fraction) {
    const value = clamp(fraction || 0, 0, 0.62);
    if (Math.abs(value - this.topClear) < 0.005) return;
    this.topClear = value;
    this.resize();
  }

  resize() {
    const width = this.canvas.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || window.innerHeight;
    if (!width || !height) return;
    this.renderer.setSize(width, height, false);

    const aspect = width / height;
    const camera = this.camera;
    const rad = Math.PI / 180;
    const sin = Math.sin(CAMERA_HEIGHT_ANGLE);
    const cos = Math.cos(CAMERA_HEIGHT_ANGLE);

    // Where things should sit on the screen, as a fraction of its height from the top:
    const top = this.topClear + 0.02; // the tops of the far-away door signs, just under the question
    const spot = aspect > 1 ? 0.9 : RUNNER_SCREEN_SPOT; // the bumped-back runner, when there is room
    const lowest = 0.91; // the bumped-back runner, at the very lowest

    // A fairly narrow view from further back keeps far-away door signs big enough to read.
    let fov = aspect < 0.62 ? 46 : aspect < 1.1 ? 44 : 40;
    let pitch = 0;
    let distance = 10;

    for (let pass = 0; pass < 6; pass++) {
      const tanUp = Math.tan((fov / 2) * rad);
      // Pull the camera back until all three lanes fit where the runner stands when bumped back.
      distance = clamp((CONFIG.laneWidth + 0.8) / (tanUp * aspect), 10, 26);
      const camY = 0.6 + distance * sin;
      const camZ = BACK_Z + distance * cos;

      // How far below level the camera has to look to see each of the two things.
      const toRunner = CAMERA_HEIGHT_ANGLE;
      const farthest = this.mode === 'tutorial' || this.waitsForChoice ? CONFIG.choiceDistance : this.endless ? CONFIG.spawnDistance : CONFIG.runSpawnDistance;
      const toSigns = Math.atan2(camY - SIGN_TOP_Y, camZ - (FRONT_Z - farthest));
      const screenY = (angle, tilt) => 0.5 + Math.tan(angle - tilt) / (2 * tanUp);

      // First choice: the runner at its usual spot.
      pitch = toRunner - Math.atan((spot - 0.5) * 2 * tanUp);
      if (screenY(toSigns, pitch) >= top) break;

      // Otherwise tilt down so the signs clear the question.
      pitch = toSigns - Math.atan((top - 0.5) * 2 * tanUp);
      if (screenY(toRunner, pitch) <= lowest) break;

      // If the runner would then drop off the bottom, widen the view until both fit.
      let low = toSigns;
      let high = toRunner;
      for (let i = 0; i < 40; i++) {
        const mid = (low + high) / 2;
        const balance = Math.tan(toSigns - mid) * (lowest - 0.5) - Math.tan(toRunner - mid) * (top - 0.5);
        if (balance > 0) low = mid;
        else high = mid;
      }
      pitch = (low + high) / 2;
      const wider = clamp((2 * Math.atan(Math.tan(toRunner - pitch) / (2 * (lowest - 0.5)))) / rad, fov, 82);
      if (wider - fov < 0.05) break;
      fov = wider;
    }

    camera.aspect = aspect;
    camera.fov = fov;
    this.cameraRunFov = fov;
    this.partyFrame = null;
    camera.clearViewOffset();
    this.cameraHome.set(0, 0.6 + distance * sin, BACK_Z + distance * cos);
    camera.position.copy(this.cameraHome);
    camera.rotation.set(-pitch, 0, 0);
    this.cameraRunRotation = camera.quaternion.clone();
    camera.updateProjectionMatrix();
  }

  // Used by the automatic test player during development.
  debugState() {
    return {
      mode: this.mode,
      game: this.gameId,
      endless: this.endless,
      playMode: this.playMode,
      travel: this.travelTime(),
      lane: this.lane,
      score: this.score,
      level: this.level,
      doorsDone: this.doorsDone,
      pushedBack: this.pushedBack,
      speed: this.speed,
      rowState: this.row.state,
      rowZ: this.row.z,
      awaitingChoice: this.waitsForChoice && this.row.state === 'approach' && !this.row.committed,
      question: this.row.question,
    };
  }
}
