// One temporary renderer for a character's place; closed views release their GPU resources.
import * as THREE from 'three';
import { buildCharacter, disposeObject } from './looks.js';
import { buildHomePiece, buildConnectedWorld, buildConnectedBlocks, worldCamera, wholeWorldView, buildWorldBlocks, limitWorldView } from './home-scene.js';
import { WORLD_SCALE, sectionOrigin, toWorldPoint, worldSection } from './home-world.js';
import { HOME_ITEMS, HOME_THEMES, HOME_SPOTS, nextHomeGift, homePosition, homeYard, fitHomePosition, BLOCK_KINDS, BLOCK_STEP, BLOCK_HEIGHT, courtyardCount, homeBlockTarget } from './home-progress.js';
import { createVariety } from './variety.js';

const thumbnails = new Map();
function light(scene) {
  scene.add(new THREE.HemisphereLight(0xffffff, 0x91a3a0, 2));
  const sun = new THREE.DirectionalLight(0xfff4df, 2.2);
  sun.position.set(3, 8, 6); scene.add(sun);
}

// Reuse the existing renderer and cache; reward cards do not need another WebGL context.
export function homeThumbnail(renderer, id) {
  if (thumbnails.has(id)) return thumbnails.get(id);
  const scene = new THREE.Scene(); light(scene);
  const piece = id.startsWith('block-') ? buildWorldBlocks([{ yard: 0, x: 0, z: 0, h: 0, kind: id.slice(6) }], 0) : buildHomePiece(id); scene.add(piece);
  const bounds = new THREE.Box3().setFromObject(piece), center = bounds.getCenter(new THREE.Vector3());
  const extent = bounds.getSize(new THREE.Vector3()), radius = Math.max(extent.x, extent.y, extent.z) * 0.76;
  const camera = new THREE.OrthographicCamera(-radius, radius, radius, -radius, 0.1, 100);
  camera.position.set(center.x + 3, center.y + 2.3, center.z + 5); camera.lookAt(center);
  const size = renderer.getSize(new THREE.Vector2()), color = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
  try {
    renderer.setClearColor(0x000000, 0); renderer.setSize(180, 180, false); renderer.render(scene, camera);
    const image = renderer.domElement.toDataURL('image/png');
    thumbnails.set(id, image); return image;
  } finally {
    disposeObject(piece); renderer.setClearColor(color, alpha); renderer.setSize(size.x, size.y, false);
  }
}

export class HomeView {
  constructor(container, def, onTap, onMove, onBuild) {
    this.container = container; this.def = def; this.onTap = onTap; this.onMove = onMove; this.onBuild = onBuild;
    this.yard = 0; this.buildKind = null; this.cursorCell = [-2, 0];
    this.count = 1; this.color = 'default'; this.view = { zoom: .65, pan: [0, -2] };
    this.pickMove = createVariety(); this.moveSlot = null; this.selected = null;
    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.domElement.setAttribute('aria-label', HOME_THEMES[def.id].en);
    this.renderer.domElement.setAttribute('role', 'img');
    container.append(this.renderer.domElement);
    this.scene = new THREE.Scene(); light(this.scene);
    this.base = buildConnectedWorld(def.id, this.count); this.scene.add(this.base);
    this.blocks = new THREE.Group(); this.scene.add(this.blocks);
    this.buildHints = new THREE.Group(); this.scene.add(this.buildHints);
    this.moveHints = new THREE.Group(); this.scene.add(this.moveHints);
    this.character = buildCharacter(def);
    this.character.root.scale.setScalar(1.6);
    this.character.root.position.set(0, 0.18, 1.05 * WORLD_SCALE);
    this.character.root.rotation.y = def.facesCamera ? 0.35 : Math.PI + 0.35;
    this.character.root.userData.homeTarget = 'character';
    this.character.react('greet'); this.scene.add(this.character.root);
    this.pieces = []; this.time = 0; this.greetAt = Infinity;
    this.effects = [];
    this.selection = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.02, 32), new THREE.MeshBasicMaterial({ color: '#fff0a3', transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
    this.selection.rotation.x = -Math.PI / 2; this.selection.visible = false; this.scene.add(this.selection);
    this.buildCursor = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(.94 * WORLD_SCALE, .06, .94 * WORLD_SCALE)), new THREE.LineBasicMaterial({ color: '#fff5a1' }));
    this.buildCursor.visible = false; this.scene.add(this.buildCursor);
    this.raycaster = new THREE.Raycaster();
    const cast = event => {
      const r = this.renderer.domElement.getBoundingClientRect();
      this.raycaster.setFromCamera(new THREE.Vector2((event.clientX - r.left) / r.width * 2 - 1,
        1 - (event.clientY - r.top) / r.height * 2), this.camera);
    };
    const groundAt = event => {
      cast(event);
      const hit = this.raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.18), new THREE.Vector3());
      return hit ? [hit.x, hit.z] : null;
    };
    const panPixels = (dx, dy) => {
      this.overview = false;
      const rect = this.renderer.domElement.getBoundingClientRect();
      const center = { clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 };
      const before = groundAt(center), after = groundAt({ clientX: center.clientX + dx, clientY: center.clientY + dy });
      if (!before || !after) return;
      this.view = limitWorldView({ zoom: this.view.zoom, pan: this.view.pan.map((n, i) => n + before[i] - after[i]) }, this.count);
      this.updateCamera();
    };
    const targetAt = event => {
      cast(event);
      const hit = this.raycaster.intersectObjects([this.character.root, ...this.pieces.filter(Boolean), ...(this.marker ? [this.marker] : [])], true)[0];
      let node = hit?.object;
      while (node && node.userData.homeTarget === undefined) node = node.parent;
      if (node) return node.userData.homeTarget;
      // A generous screen-space target makes little gifts easy to pick up.
      const rect = canvas.getBoundingClientRect();
      const candidates = this.pieces.flatMap((piece, slot) => {
        if (!piece) return [];
        const p = piece.position.clone().add(new THREE.Vector3(0, .45, 0)).project(this.camera);
        const distance = Math.hypot(event.clientX - rect.left - (p.x + 1) * rect.width / 2,
          event.clientY - rect.top - (1 - p.y) * rect.height / 2);
        return distance <= 32 ? [{ slot, distance }] : [];
      }).sort((a, b) => a.distance - b.distance);
      return candidates[0]?.slot;
    };
    const buildPointAt = event => {
      cast(event);
      const hit = this.raycaster.intersectObjects([this.blocks, this.character.root, ...this.pieces.filter(Boolean)], true)[0];
      return hit ? hit.object.userData.worldCell ?? null : worldSection(groundAt(event), this.count);
    };
    const canvas = this.renderer.domElement;
    canvas.tabIndex = 0;
    this.cancelDrag = () => {
      const press = this.press; this.press = null;
      if (press && canvas.hasPointerCapture(press.pointer)) canvas.releasePointerCapture(press.pointer);
      canvas.classList.remove('dragging');
    };
    canvas.addEventListener('pointerdown', event => {
      this.keyboardBuild = false;
      if (!event.isPrimary || event.button !== 0) { this.cancelDrag(); return; }
      const target = targetAt(event);
      this.press = { pointer: event.pointerId, target, x: event.clientX, y: event.clientY,
        lastX: event.clientX, lastY: event.clientY, panning: false,
        buildPoint: this.buildKind ? buildPointAt(event) : null };
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', event => {
      if (!this.press) canvas.classList.toggle('hovering-piece', targetAt(event) !== undefined);
      const press = this.press;
      if (!press || press.pointer !== event.pointerId) return;
      if (!press.panning && Math.hypot(event.clientX - press.x, event.clientY - press.y) < 10) return;
      press.panning = true; canvas.classList.add('dragging');
      panPixels(event.clientX - press.lastX, event.clientY - press.lastY);
      press.lastX = event.clientX; press.lastY = event.clientY;
    });
    canvas.addEventListener('pointerup', event => {
      const press = this.press; this.press = null;
      canvas.classList.remove('dragging');
      if (!press || press.pointer !== event.pointerId) return;
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
      if (press.panning) return; // exploring never places, moves or removes anything
      if (this.overview || this.view.zoom < .55) {
        const location = worldSection(groundAt(event), this.count);
        if (location) this.setYard(location.yard);
        return; // overview taps zoom into a section before allowing edits
      }
      if (this.buildKind) {
        if (Math.hypot(event.clientX - press.x, event.clientY - press.y) <= 18 && press.buildPoint) {
          this.yard = press.buildPoint.yard;
          this.cursorCell = press.buildPoint.point.map(value => Math.round(value / BLOCK_STEP));
          this.onBuild?.(this.yard, press.buildPoint.point, this.buildKind);
        }
        return;
      }
      if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > 22) return;
      if (this.moveSlot !== null) {
        const location = worldSection(groundAt(event), this.count);
        if (location?.yard === homeYard(this.moveSlot)) this.drop(this.moveSlot, location.point);
        return;
      }
      if (press.target === undefined || press.target !== targetAt(event)) return;
      if (this.time - (this.lastTap ?? -1) < 0.18) return;
      this.lastTap = this.time;
      this.select(press.target); this.react(press.target); this.onTap(press.target);
    });
    canvas.addEventListener('pointercancel', this.cancelDrag);
    canvas.addEventListener('lostpointercapture', this.cancelDrag);
    window.addEventListener('blur', this.cancelDrag);
    canvas.addEventListener('wheel', event => {
      event.preventDefault(); this.cancelDrag();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1;
      if (event.ctrlKey || event.metaKey) this.zoomBy(Math.exp(-event.deltaY * unit * .002));
      else panPixels(-(event.deltaX || (event.shiftKey ? event.deltaY : 0)) * unit, event.shiftKey ? 0 : -event.deltaY * unit);
    }, { passive: false });
    canvas.addEventListener('keydown', event => {
      if (['+', '=', '-', 'Home'].includes(event.key)) {
        event.preventDefault();
        if (event.key === 'Home') this.seeAll(); else this.zoomBy(event.key === '-' ? 1 / 1.25 : 1.25);
        return;
      }
      const panStep = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[event.key];
      if (panStep && (event.altKey || (!this.buildKind && this.selected === null))) {
        event.preventDefault(); this.overview = false;
        this.view = limitWorldView({ ...this.view, pan: this.view.pan.map((n, i) => n + panStep[i]) }, this.count);
        this.updateCamera(); return;
      }
      if (this.buildKind) {
        const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
        this.keyboardBuild = true;
        if (step) { event.preventDefault(); this.cursorCell = this.cursorCell.map((n, i) => Math.max(-4, Math.min(4, n + step[i]))); }
        else if (['Enter', ' ', 'Backspace'].includes(event.key)) { event.preventDefault(); this.onBuild?.(this.yard, this.cursorCell.map(n => n * BLOCK_STEP), event.key === 'Backspace' ? 'erase' : this.buildKind); }
        return;
      }
      const offsets = { ArrowLeft: [-0.35, 0], ArrowRight: [0.35, 0], ArrowUp: [0, -0.35], ArrowDown: [0, 0.35] };
      if (!offsets[event.key] || !this.pieces[this.selected]) return;
      event.preventDefault();
      const point = homePosition(this.home, this.selected).map((n, i) => n + offsets[event.key][i]);
      this.drop(this.selected, point);
    });
    this.observer = new ResizeObserver(() => this.resize()); this.observer.observe(container);
    this.resize();
    let last = performance.now();
    const tick = now => {
      this.frame = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
      if (document.hidden) return;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.time += dt;
      if (this.time >= this.greetAt) { this.character.react('greet'); this.greetAt = Infinity; }
      if (!reduced) this.character.update(dt, 0, 0, 0);
      for (const node of this.pieces.filter(Boolean)) {
        const elapsed = this.time - node.userData.placedAt;
        const size = reduced ? 1 : Math.min(1, elapsed / 0.55);
        const bounce = reduced ? 0 : Math.max(0, 0.6 - (this.time - (node.userData.tappedAt ?? -10)));
        node.scale.setScalar(1.25 * (size < 1 ? Math.max(0.01, 1 - Math.pow(1 - size, 3) + Math.sin(size * Math.PI) * 0.14) : 1));
        const kind = HOME_ITEMS[node.name].kind;
        node.position.y = this.moveSlot === node.userData.homeTarget ? 0.75 : 0.18 + Math.sin(bounce / 0.6 * Math.PI) * (kind === 'ball' ? 0.85 : 0.25);
        node.rotation.z = !reduced && ['tree', 'palm', 'flowers', 'bamboo', 'eggs', 'drums'].includes(kind) ? Math.sin(bounce * 22) * bounce * 0.18 : 0;
        node.rotation.y = !reduced && kind === 'ball' ? Math.sin(bounce / 0.6 * Math.PI) * 1.5 : 0;
        if (!reduced) {
          const rotor = node.getObjectByName('rotor'); if (rotor) rotor.rotation.z = this.time % (Math.PI * 2);
          node.traverse(part => { if (part.userData.droplet !== undefined) part.position.y = 0.58 + Math.sin(this.time * 4 + part.userData.droplet) * 0.13; });
        }
      }
      const selected = this.pieces[this.selected];
      this.selection.visible = Boolean(selected) && !this.buildKind;
      if (selected) this.selection.position.set(selected.position.x, 0.2, selected.position.z);
      for (const effect of [...this.effects]) {
        const age = this.time - effect.userData.started;
        if (age > 1.15) { this.scene.remove(effect); disposeObject(effect); this.effects.splice(this.effects.indexOf(effect), 1); continue; }
        effect.children.forEach((spark, i) => {
          const angle = i / effect.children.length * Math.PI * 2;
          spark.position.set(Math.cos(angle) * age * 1.4, 0.4 + Math.sin(age / 1.15 * Math.PI) * 0.9, Math.sin(angle) * age * 1.4);
          spark.rotation.z = age * 4; spark.material.opacity = 1 - age / 1.15;
        });
      }
      if (this.marker) this.marker.scale.setScalar(reduced ? 1 : 1 + Math.sin(this.time * 3) * 0.06);
      this.buildCursor.visible = Boolean(this.buildKind) && this.keyboardBuild && this.validBuildCells?.has(`${this.yard},${this.cursorCell.join(',')}`);
      const cursor = toWorldPoint(this.yard, this.cursorCell.map(n => n * BLOCK_STEP));
      this.buildCursor.position.set(cursor[0], .25, cursor[1]);
      this.renderer.render(this.scene, this.camera);
    };
    this.frame = requestAnimationFrame(tick);
  }

  resize() {
    const width = Math.max(1, this.container.clientWidth), height = Math.max(1, this.container.clientHeight);
    if (this.overview) this.view = wholeWorldView(width, height, this.count);
    this.renderer.setSize(width, height, false); this.updateCamera();
  }

  updateCamera() {
    this.camera = worldCamera(Math.max(1, this.container.clientWidth), Math.max(1, this.container.clientHeight), this.view, this.count);
  }

  zoomBy(factor) {
    this.cancelDrag(); this.overview = false; this.view = limitWorldView({ ...this.view, zoom: this.view.zoom * factor }, this.count); this.updateCamera();
  }

  seeAll() {
    this.cancelDrag(); this.overview = true; this.view = wholeWorldView(this.container.clientWidth, this.container.clientHeight, this.count); this.updateCamera();
  }

  setHome(home, animatedSlot = -1) {
    this.cancelDrag(); this.home = home;
    const count = courtyardCount(home);
    if (count !== this.count || home.color !== this.color) {
      this.count = count; this.color = home.color; this.scene.remove(this.base); disposeObject(this.base);
      this.base = buildConnectedWorld(this.def.id, count, home.color); this.scene.add(this.base); this.updateCamera();
    }
    for (const piece of this.pieces.filter(Boolean)) { this.scene.remove(piece); disposeObject(piece); }
    if (this.marker) { this.scene.remove(this.marker); disposeObject(this.marker); this.marker = null; }
    this.scene.remove(this.blocks); disposeObject(this.blocks);
    this.blocks = buildConnectedBlocks(home.blocks ?? [], this.count);
    this.scene.add(this.blocks);
    this.pieces = home.pieces.map((choice, slot) => {
      if (choice === null) return null;
      const node = buildHomePiece(HOME_THEMES[this.def.id].projects[slot][choice]);
      const [x, z] = toWorldPoint(homeYard(slot), homePosition(home, slot)); node.position.set(x, 0.18, z);
      node.userData.homeTarget = slot; node.userData.placedAt = slot === animatedSlot ? this.time : this.time - 1;
      this.scene.add(node); return node;
    });
    const next = nextHomeGift(home);
    if (next >= 0) {
      const marker = new THREE.Group(); const [x, z] = toWorldPoint(homeYard(next), fitHomePosition(home, next, HOME_SPOTS[next]) ?? HOME_SPOTS[next]); marker.position.set(x, 0.2, z);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.06, 8, 32), new THREE.MeshBasicMaterial({ color: '#fff3a6' }));
      ring.rotation.x = Math.PI / 2; marker.add(ring);
      for (const turn of [0, Math.PI / 2]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.12), new THREE.MeshStandardMaterial({ color: '#ffe08b' }));
        bar.position.y = 0.3; bar.rotation.z = turn; marker.add(bar);
      }
      marker.userData.homeTarget = next; marker.visible = !this.buildKind; this.marker = marker; this.scene.add(marker);
    }
    if (this.pieces[animatedSlot]) {
      const p = this.pieces[animatedSlot].position;
      this.overview = false;
      this.view = limitWorldView({ zoom: 1.6, pan: [p.x, p.z] }, this.count); this.updateCamera();
    }
    this.updateBuildHints(); this.updateMoveHints();
  }

  select(slot) { this.selected = Number.isInteger(slot) ? slot : null; }

  setBuildMode(kind) {
    this.cancelDrag(); this.setMoveMode(null);
    this.buildKind = BLOCK_KINDS.includes(kind) || kind === 'erase' ? kind : null;
    if (this.buildKind && !this.overview && this.view.zoom < 1.2) { this.view.zoom = 1.2; this.updateCamera(); }
    if (this.marker) this.marker.visible = !this.buildKind;
    this.renderer.domElement.classList.toggle('building', Boolean(this.buildKind));
    this.updateBuildHints();
  }

  updateBuildHints() {
    this.scene.remove(this.buildHints); disposeObject(this.buildHints);
    this.buildHints = new THREE.Group(); this.validBuildCells = new Set(); this.scene.add(this.buildHints);
    if (!this.buildKind || !this.home) return;
    const cells = [];
    for (let yard = 0; yard < this.count; yard++) for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) {
      if (!homeBlockTarget(this.home, yard, [x * BLOCK_STEP, z * BLOCK_STEP], this.buildKind)) continue;
      this.validBuildCells.add(`${yard},${x},${z}`);
      const stack = this.home.blocks.filter(b => b.yard === yard && b.x === x && b.z === z).length;
      const point = toWorldPoint(yard, [x * BLOCK_STEP, z * BLOCK_STEP]);
      cells.push([point[0], (.13 + stack * BLOCK_HEIGHT) * WORLD_SCALE, point[1]]);
    }
    if (!cells.length) return;
    const hints = new THREE.InstancedMesh(new THREE.BoxGeometry(.84 * WORLD_SCALE, .025, .84 * WORLD_SCALE),
      new THREE.MeshBasicMaterial({ color: this.buildKind === 'erase' ? '#f7b9b7' : '#b0e5da', transparent: true, opacity: .65 }), cells.length);
    const matrix = new THREE.Matrix4(); cells.forEach((cell, i) => { matrix.makeTranslation(...cell); hints.setMatrixAt(i, matrix); });
    this.buildHints.add(hints);
  }

  setYard(yard) {
    if (!this.home || !Number.isInteger(yard) || yard < 0 || yard >= courtyardCount(this.home)) return;
    this.cancelDrag(); this.overview = false; this.yard = yard;
    const [x, z] = sectionOrigin(yard);
    this.view = { zoom: this.buildKind ? 1.2 : yard === 0 ? .65 : .8, pan: [x, z + (yard === 0 ? -2 : 0)] }; this.updateCamera();
  }

  screenPoint(slot) {
    const piece = this.pieces[slot]; if (!piece) return null;
    this.camera.updateMatrixWorld();
    const point = piece.position.clone().add(new THREE.Vector3(0, 0.5, 0)).project(this.camera);
    return { x: (point.x + 1) * this.container.clientWidth / 2, y: (1 - point.y) * this.container.clientHeight / 2 };
  }

  setMoveMode(slot) {
    this.moveSlot = this.pieces[slot] ? slot : null;
    if (this.moveSlot !== null) this.setYard(homeYard(slot));
    this.renderer.domElement.classList.toggle('placing', this.moveSlot !== null);
    this.updateMoveHints();
  }

  updateMoveHints() {
    this.scene.remove(this.moveHints); disposeObject(this.moveHints); this.moveHints = new THREE.Group(); this.scene.add(this.moveHints);
    if (this.moveSlot === null || !this.home) return;
    const points = [];
    for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) {
      const point = [x * BLOCK_STEP, z * BLOCK_STEP], fitted = fitHomePosition(this.home, this.moveSlot, point);
      if (fitted && Math.hypot(fitted[0] - point[0], fitted[1] - point[1]) < .05) points.push(toWorldPoint(homeYard(this.moveSlot), point));
    }
    if (!points.length) return;
    for (const [geometry, color, y] of [[new THREE.CircleGeometry(.65, 24), '#fff1a6', .22], [new THREE.RingGeometry(.62, .72, 24), '#67bdaa', .23]]) {
      const pads = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }), points.length);
      const matrix = new THREE.Matrix4();
      points.forEach(([x, z], i) => { matrix.makeRotationX(-Math.PI / 2); matrix.setPosition(x, y, z); pads.setMatrixAt(i, matrix); });
      this.moveHints.add(pads);
    }
  }

  drop(slot, point) {
    const position = fitHomePosition(this.home, slot, point);
    if (!position || !this.pieces[slot]) return;
    this.home.positions[slot] = position;
    const world = toWorldPoint(homeYard(slot), position);
    this.pieces[slot].position.set(world[0], 0.18, world[1]);
    this.select(slot); this.setMoveMode(null); this.react(slot, false);
    this.onMove?.(slot, position);
  }

  burst(slot, big = false) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const piece = this.pieces[slot]; if (!piece) return;
    const effect = new THREE.Group(); effect.position.copy(piece.position); effect.userData.started = this.time;
    for (let i = 0; i < (big ? 14 : 7); i++) {
      effect.add(new THREE.Mesh(new THREE.OctahedronGeometry(big ? 0.1 : 0.065), new THREE.MeshBasicMaterial({ color: ['#ffce64', '#f69ac4', '#fff6cc', '#8ad7e3'][i % 4], transparent: true })));
    }
    this.effects.push(effect); this.scene.add(effect);
  }

  react(slot, celebrate = false) {
    if (slot === 'character') this.character.react(this.pickMove(this.def.id === 'dino' ? ['roar', 'wave', 'cheer'] : this.def.id === 'ninja' ? ['bow', 'wave', 'trick'] : ['wave', 'cheer', 'trick']));
    else {
      const piece = this.pieces[slot]; if (piece) piece.userData.tappedAt = this.time;
      if (celebrate) this.character.react(this.pickMove(['cheer', 'wave', 'trick']));
      this.burst(slot, celebrate);
    }
    this.greetAt = this.time + 3;
  }

  thumbnail(id) {
    return homeThumbnail(this.renderer, id);
  }

  close() {
    this.cancelDrag(); window.removeEventListener('blur', this.cancelDrag);
    cancelAnimationFrame(this.frame); this.observer.disconnect();
    disposeObject(this.scene); this.renderer.renderLists.dispose();
    this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove();
  }
}
