// One temporary renderer for a character's place; closed views release their GPU resources.
import * as THREE from 'three';
import { buildCharacter, disposeObject } from './looks.js';
import { buildHomePiece, homeBase, homeCamera, HOME_SPOTS } from './home-scene.js';
import { HOME_THEMES, nextHomeGift } from './home-progress.js';

const thumbnails = new Map();
function light(scene) {
  scene.add(new THREE.HemisphereLight(0xffffff, 0x91a3a0, 2));
  const sun = new THREE.DirectionalLight(0xfff4df, 2.2);
  sun.position.set(3, 8, 6); scene.add(sun);
}

export class HomeView {
  constructor(container, def, onTap) {
    this.container = container; this.def = def; this.onTap = onTap;
    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.domElement.setAttribute('aria-label', HOME_THEMES[def.id].en);
    this.renderer.domElement.setAttribute('role', 'img');
    container.append(this.renderer.domElement);
    this.scene = new THREE.Scene(); light(this.scene);
    this.scene.add(homeBase(def.id));
    this.character = buildCharacter(def);
    this.character.root.scale.setScalar(1.3);
    this.character.root.position.set(0, 0.1, 1.05);
    this.character.root.rotation.y = def.facesCamera ? 0.35 : Math.PI + 0.35;
    this.character.root.userData.homeTarget = 'character';
    this.character.react('greet'); this.scene.add(this.character.root);
    this.pieces = []; this.time = 0; this.greetAt = Infinity;
    this.raycaster = new THREE.Raycaster();
    const targetAt = event => {
      const r = this.renderer.domElement.getBoundingClientRect();
      this.raycaster.setFromCamera(new THREE.Vector2((event.clientX - r.left) / r.width * 2 - 1,
        1 - (event.clientY - r.top) / r.height * 2), this.camera);
      const hit = this.raycaster.intersectObjects([this.character.root, ...this.pieces.filter(Boolean), ...(this.marker ? [this.marker] : [])], true)[0];
      let node = hit?.object;
      while (node && node.userData.homeTarget === undefined) node = node.parent;
      return node?.userData.homeTarget;
    };
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) { this.press = null; return; }
      this.press = { pointer: event.pointerId, target: targetAt(event), x: event.clientX, y: event.clientY };
    });
    canvas.addEventListener('pointerup', event => {
      const press = this.press; this.press = null;
      if (!press || press.pointer !== event.pointerId || press.target === undefined || press.target !== targetAt(event)
        || Math.hypot(event.clientX - press.x, event.clientY - press.y) > 22) return;
      if (this.time - (this.lastTap ?? -1) < 0.18) return;
      this.lastTap = this.time;
      this.react(press.target); this.onTap(press.target);
    });
    canvas.addEventListener('pointercancel', () => { this.press = null; });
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
        node.position.y = 0.08 + Math.sin(bounce / 0.6 * Math.PI) * 0.35;
        if (!reduced) {
          const rotor = node.getObjectByName('rotor'); if (rotor) rotor.rotation.z = this.time % (Math.PI * 2);
          node.traverse(part => { if (part.userData.droplet !== undefined) part.position.y = 0.58 + Math.sin(this.time * 4 + part.userData.droplet) * 0.13; });
        }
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
    for (const piece of this.pieces.filter(Boolean)) { this.scene.remove(piece); disposeObject(piece); }
    if (this.marker) { this.scene.remove(this.marker); disposeObject(this.marker); this.marker = null; }
    this.pieces = home.pieces.map((choice, slot) => {
      if (choice === null) return null;
      const node = buildHomePiece(HOME_THEMES[this.def.id].projects[slot][choice]);
      node.position.fromArray(HOME_SPOTS[slot]); node.position.y = 0.08;
      node.userData.homeTarget = slot; node.userData.placedAt = slot === animatedSlot ? this.time : this.time - 1;
      this.scene.add(node); return node;
    });
    const next = nextHomeGift(home);
    if (next >= 0) {
      const marker = new THREE.Group(); marker.position.fromArray(HOME_SPOTS[next]); marker.position.y = 0.12;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.06, 8, 32), new THREE.MeshBasicMaterial({ color: '#fff3a6' }));
      ring.rotation.x = Math.PI / 2; marker.add(ring);
      for (const turn of [0, Math.PI / 2]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.12), new THREE.MeshStandardMaterial({ color: '#ffe08b' }));
        bar.position.y = 0.3; bar.rotation.z = turn; marker.add(bar);
      }
      marker.userData.homeTarget = next; this.marker = marker; this.scene.add(marker);
    }
  }

  react(slot) {
    if (slot === 'character') this.character.react(this.def.id === 'dino' ? 'roar' : this.def.id === 'ninja' ? 'bow' : 'wave');
    else {
      const piece = this.pieces[slot]; if (piece) piece.userData.tappedAt = this.time;
      this.character.react('cheer');
    }
    this.greetAt = this.time + 3;
  }

  thumbnail(id) {
    if (thumbnails.has(id)) return thumbnails.get(id);
    const scene = new THREE.Scene(); light(scene);
    const piece = buildHomePiece(id); scene.add(piece);
    const bounds = new THREE.Box3().setFromObject(piece), center = bounds.getCenter(new THREE.Vector3());
    const extent = bounds.getSize(new THREE.Vector3()), radius = Math.max(extent.x, extent.y, extent.z) * 0.76;
    const camera = new THREE.OrthographicCamera(-radius, radius, radius, -radius, 0.1, 100);
    camera.position.set(center.x + 3, center.y + 2.3, center.z + 5); camera.lookAt(center);
    this.renderer.setSize(180, 180, false); this.renderer.render(scene, camera);
    const image = this.renderer.domElement.toDataURL('image/png');
    thumbnails.set(id, image); disposeObject(piece); this.resize();
    return image;
  }

  close() {
    cancelAnimationFrame(this.frame); this.observer.disconnect();
    disposeObject(this.scene); this.renderer.renderLists.dispose();
    this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove();
  }
}
