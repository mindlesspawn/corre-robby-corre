// One temporary renderer for a character's place; closed views release their GPU resources.
import * as THREE from 'three';
import { buildCharacter, disposeObject } from './looks.js';
import { buildHomePiece, homeBase, homeCamera } from './home-scene.js';
import { HOME_ITEMS, HOME_THEMES, HOME_SPOTS, nextHomeGift, homePosition, fitHomePosition } from './home-progress.js';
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
  const piece = buildHomePiece(id); scene.add(piece);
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
  constructor(container, def, onTap, onMove) {
    this.container = container; this.def = def; this.onTap = onTap; this.onMove = onMove;
    this.pickMove = createVariety(); this.moveSlot = null; this.selected = null;
    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.domElement.setAttribute('aria-label', HOME_THEMES[def.id].en);
    this.renderer.domElement.setAttribute('role', 'img');
    container.append(this.renderer.domElement);
    this.scene = new THREE.Scene(); light(this.scene);
    this.scene.add(homeBase(def.id));
    this.character = buildCharacter(def);
    this.character.root.scale.setScalar(1.6);
    this.character.root.position.set(0, 0.1, 1.05);
    this.character.root.rotation.y = def.facesCamera ? 0.35 : Math.PI + 0.35;
    this.character.root.userData.homeTarget = 'character';
    this.character.react('greet'); this.scene.add(this.character.root);
    this.pieces = []; this.time = 0; this.greetAt = Infinity;
    this.effects = [];
    this.selection = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.8, 32), new THREE.MeshBasicMaterial({ color: '#fff0a3', transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
    this.selection.rotation.x = -Math.PI / 2; this.selection.visible = false; this.scene.add(this.selection);
    this.raycaster = new THREE.Raycaster();
    const cast = event => {
      const r = this.renderer.domElement.getBoundingClientRect();
      this.raycaster.setFromCamera(new THREE.Vector2((event.clientX - r.left) / r.width * 2 - 1,
        1 - (event.clientY - r.top) / r.height * 2), this.camera);
    };
    const groundAt = event => {
      cast(event);
      const hit = this.raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.08), new THREE.Vector3());
      return hit ? [hit.x, hit.z] : null;
    };
    const targetAt = event => {
      cast(event);
      const hit = this.raycaster.intersectObjects([this.character.root, ...this.pieces.filter(Boolean), ...(this.marker ? [this.marker] : [])], true)[0];
      let node = hit?.object;
      while (node && node.userData.homeTarget === undefined) node = node.parent;
      return node?.userData.homeTarget;
    };
    const canvas = this.renderer.domElement;
    canvas.tabIndex = 0;
    this.cancelDrag = () => {
      const press = this.press; this.press = null;
      if (press?.dragging && this.pieces[press.target]) this.pieces[press.target].position.set(press.origin[0], 0.08, press.origin[1]);
      if (press && canvas.hasPointerCapture(press.pointer)) canvas.releasePointerCapture(press.pointer);
      canvas.classList.remove('dragging');
    };
    canvas.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) { this.cancelDrag(); return; }
      const target = targetAt(event), point = groundAt(event), piece = this.pieces[target];
      this.press = { pointer: event.pointerId, target, x: event.clientX, y: event.clientY,
        origin: piece ? [piece.position.x, piece.position.z] : null, point, dragging: false };
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', event => {
      const press = this.press;
      if (!press || press.pointer !== event.pointerId || !press.origin || this.moveSlot !== null) return;
      if (!press.dragging && Math.hypot(event.clientX - press.x, event.clientY - press.y) < 10) return;
      const point = groundAt(event);
      if (!point || !press.point) return;
      press.dragging = true; this.select(press.target); canvas.classList.add('dragging');
      const position = fitHomePosition(this.home, press.target, [press.origin[0] + point[0] - press.point[0], press.origin[1] + point[1] - press.point[1]]);
      this.pieces[press.target].position.set(position[0], 0.3, position[1]);
    });
    canvas.addEventListener('pointerup', event => {
      const press = this.press; this.press = null;
      canvas.classList.remove('dragging');
      if (!press || press.pointer !== event.pointerId) return;
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
      if (press.dragging) {
        const piece = this.pieces[press.target]; this.drop(press.target, [piece.position.x, piece.position.z]); return;
      }
      if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > 22) return;
      if (this.moveSlot !== null) { const point = groundAt(event); if (point && Math.hypot(...point) <= 5.3) this.drop(this.moveSlot, point); return; }
      if (press.target === undefined || press.target !== targetAt(event)) return;
      if (this.time - (this.lastTap ?? -1) < 0.18) return;
      this.lastTap = this.time;
      this.select(press.target); this.react(press.target); this.onTap(press.target);
    });
    canvas.addEventListener('pointercancel', this.cancelDrag);
    canvas.addEventListener('lostpointercapture', this.cancelDrag);
    window.addEventListener('blur', this.cancelDrag);
    canvas.addEventListener('keydown', event => {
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
        node.scale.setScalar(size < 1 ? Math.max(0.01, 1 - Math.pow(1 - size, 3) + Math.sin(size * Math.PI) * 0.14) : 1);
        const dragging = this.press?.dragging && this.press.target === node.userData.homeTarget;
        const kind = HOME_ITEMS[node.name].kind;
        node.position.y = dragging ? 0.3 : 0.08 + Math.sin(bounce / 0.6 * Math.PI) * (kind === 'ball' ? 0.85 : 0.25);
        node.rotation.z = !reduced && ['tree', 'palm', 'flowers', 'bamboo', 'eggs', 'drums'].includes(kind) ? Math.sin(bounce * 22) * bounce * 0.18 : 0;
        node.rotation.y = !reduced && kind === 'ball' ? Math.sin(bounce / 0.6 * Math.PI) * 1.5 : 0;
        if (!reduced) {
          const rotor = node.getObjectByName('rotor'); if (rotor) rotor.rotation.z = this.time % (Math.PI * 2);
          node.traverse(part => { if (part.userData.droplet !== undefined) part.position.y = 0.58 + Math.sin(this.time * 4 + part.userData.droplet) * 0.13; });
        }
      }
      const selected = this.pieces[this.selected];
      this.selection.visible = Boolean(selected);
      if (selected) this.selection.position.set(selected.position.x, 0.1, selected.position.z);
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
      this.renderer.render(this.scene, this.camera);
    };
    this.frame = requestAnimationFrame(tick);
  }

  resize() {
    const width = Math.max(1, this.container.clientWidth), height = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(width, height, false); this.camera = homeCamera(width, height);
  }

  setHome(home, animatedSlot = -1) {
    this.cancelDrag(); this.home = home;
    for (const piece of this.pieces.filter(Boolean)) { this.scene.remove(piece); disposeObject(piece); }
    if (this.marker) { this.scene.remove(this.marker); disposeObject(this.marker); this.marker = null; }
    this.pieces = home.pieces.map((choice, slot) => {
      if (choice === null) return null;
      const node = buildHomePiece(HOME_THEMES[this.def.id].projects[slot][choice]);
      const [x, z] = homePosition(home, slot); node.position.set(x, 0.08, z);
      node.userData.homeTarget = slot; node.userData.placedAt = slot === animatedSlot ? this.time : this.time - 1;
      this.scene.add(node); return node;
    });
    const next = nextHomeGift(home);
    if (next >= 0) {
      const marker = new THREE.Group(); const [x, z] = fitHomePosition(home, next, HOME_SPOTS[next]); marker.position.set(x, 0.12, z);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.06, 8, 32), new THREE.MeshBasicMaterial({ color: '#fff3a6' }));
      ring.rotation.x = Math.PI / 2; marker.add(ring);
      for (const turn of [0, Math.PI / 2]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.12), new THREE.MeshStandardMaterial({ color: '#ffe08b' }));
        bar.position.y = 0.3; bar.rotation.z = turn; marker.add(bar);
      }
      marker.userData.homeTarget = next; this.marker = marker; this.scene.add(marker);
    }
  }

  select(slot) { this.selected = Number.isInteger(slot) ? slot : null; }

  screenPoint(slot) {
    const piece = this.pieces[slot]; if (!piece) return null;
    this.camera.updateMatrixWorld();
    const point = piece.position.clone().add(new THREE.Vector3(0, 0.5, 0)).project(this.camera);
    return { x: (point.x + 1) * this.container.clientWidth / 2, y: (1 - point.y) * this.container.clientHeight / 2 };
  }

  setMoveMode(slot) {
    this.moveSlot = this.pieces[slot] ? slot : null;
    this.renderer.domElement.classList.toggle('placing', this.moveSlot !== null);
  }

  drop(slot, point) {
    const position = fitHomePosition(this.home, slot, point);
    if (!position || !this.pieces[slot]) return;
    this.home.positions[slot] = position;
    this.pieces[slot].position.set(position[0], 0.08, position[1]);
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
