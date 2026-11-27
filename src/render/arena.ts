import * as THREE from 'three';
import { seeded } from './voxel';
import type { Role } from '../game/types';

/**
 * Arena padrão "Fogueira" (GDD seção 11).
 * Toda arena expõe a mesma estrutura: lugares de jurado, lugares de participante e ponto de fala.
 */
export interface ArenaLayout {
  /** Limites da área livre (metros). */
  bounds: { x: number; z: number };
  seat(role: Role, index: number): { pos: THREE.Vector3; facing: number };
  speakSpot: { pos: THREE.Vector3; facing: number };
  /** Obstáculo circular no centro (a fogueira). */
  obstacle: { x: number; z: number; r: number };
}

const SEAT_GAP = 2.4;
const ROW_Z = 4.2;
const STUMP_H = 0.22;

export const FOGUEIRA_LAYOUT: ArenaLayout = {
  bounds: { x: 8, z: 6 },
  seat(role, i) {
    const x = (i - 2) * SEAT_GAP;
    return role === 'jurado'
      ? { pos: new THREE.Vector3(x, 0, -ROW_Z), facing: 0 }
      : { pos: new THREE.Vector3(x, STUMP_H, ROW_Z), facing: Math.PI };
  },
  speakSpot: { pos: new THREE.Vector3(0, 0, -1.5), facing: Math.PI },
  obstacle: { x: 0, z: 0, r: 1.1 },
};

function lambert(color: number, emissive = 0x000000): THREE.MeshLambertMaterial {
  return new THREE.MeshLambertMaterial({ color, emissive });
}

function gridTexture(base: string, line: string, size = 32): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  g.fillStyle = line;
  g.fillRect(0, 0, size, size);
  g.fillStyle = base;
  g.fillRect(1, 1, size - 2, size - 2);
  const r = seeded(size);
  g.fillStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 6; i++) g.fillRect(Math.floor(r() * (size - 4)) + 2, Math.floor(r() * (size - 4)) + 2, 3, 3);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class FogueiraArena {
  readonly group = new THREE.Group();
  readonly layout = FOGUEIRA_LAYOUT;
  private flames: THREE.Mesh[] = [];
  private sparks: { mesh: THREE.Mesh; speed: number; phase: number }[] = [];
  private fireLight: THREE.PointLight;
  private speakLight: THREE.PointLight;
  private stumps: THREE.Mesh[] = [];
  private stumpTops: THREE.Mesh[] = [];
  private glow = 0;

  constructor(scene: THREE.Scene) {
    scene.background = new THREE.Color(0x141933);
    scene.fog = new THREE.Fog(0x141933, 16, 42);
    scene.add(this.group);

    scene.add(new THREE.HemisphereLight(0x8090d0, 0x1a2418, 0.9));
    const moon = new THREE.DirectionalLight(0xaab8ff, 0.9);
    moon.position.set(-8, 14, -6);
    moon.castShadow = true;
    moon.shadow.mapSize.set(2048, 2048);
    Object.assign(moon.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 });
    scene.add(moon);

    this.fireLight = new THREE.PointLight(0xff8a3d, 30, 14, 1.6);
    this.fireLight.position.set(0, 0.9, 0);
    this.group.add(this.fireLight);
    this.speakLight = new THREE.PointLight(0xffc83a, 0, 6, 1.5);
    this.speakLight.position.set(0, 1.6, -2.8);
    this.group.add(this.speakLight);

    this.buildGround();
    this.buildFire();
    this.buildSeats();
    this.buildForest();
    this.buildCamp();
    this.buildSky(scene);
  }

  private buildGround(): void {
    const outer = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.MeshLambertMaterial({ map: Object.assign(gridTexture('#24452c', '#1f3d27'), { repeat: new THREE.Vector2(80, 80) }) }),
    );
    outer.rotation.x = -Math.PI / 2;
    outer.receiveShadow = true;
    this.group.add(outer);
    const b = this.layout.bounds;
    const clearingTex = gridTexture('#5a4a34', '#4d3f2c');
    clearingTex.repeat.set(b.x * 2 + 2, b.z * 2 + 2);
    const clearing = new THREE.Mesh(new THREE.PlaneGeometry(b.x * 2 + 2, b.z * 2 + 2), new THREE.MeshLambertMaterial({ map: clearingTex }));
    clearing.rotation.x = -Math.PI / 2;
    clearing.position.y = 0.005;
    clearing.receiveShadow = true;
    this.group.add(clearing);
  }

  private buildFire(): void {
    const stone = lambert(0x6b6f7a);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.26), stone);
      s.position.set(Math.cos(a) * 0.85, 0.11, Math.sin(a) * 0.85);
      s.rotation.y = -a;
      s.castShadow = s.receiveShadow = true;
      this.group.add(s);
    }
    const wood = lambert(0x6b4226);
    for (let i = 0; i < 4; i++) {
      const log = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.16), wood);
      log.position.y = 0.12 + i * 0.04;
      log.rotation.y = (i * Math.PI) / 4;
      this.group.add(log);
    }
    const colors = [0xff5a1f, 0xff8a3d, 0xffc83a, 0xffe58a];
    for (let i = 0; i < 9; i++) {
      const size = 0.18 + (i % 3) * 0.08;
      const f = new THREE.Mesh(new THREE.BoxGeometry(size, size * 1.6, size), new THREE.MeshBasicMaterial({ color: colors[i % 4] }));
      const a = i * 2.4;
      const r = i === 0 ? 0 : 0.12 + (i % 3) * 0.08;
      f.position.set(Math.cos(a) * r, 0.35, Math.sin(a) * r);
      f.userData.base = f.position.clone();
      f.userData.phase = i * 1.7;
      this.flames.push(f);
      this.group.add(f);
    }
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffd36a });
    for (let i = 0; i < 18; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.04), sparkMat);
      this.sparks.push({ mesh: s, speed: 0.6 + (i % 5) * 0.2, phase: i * 0.37 });
      this.group.add(s);
    }
  }

  private buildSeats(): void {
    // Banco de tronco dos jurados.
    const bark = lambert(0x5a3a22);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.4, 0.45), bark);
    bench.position.set(0, 0.2, -ROW_Z - 0.75);
    bench.castShadow = bench.receiveShadow = true;
    this.group.add(bench);
    const ring = lambert(0xa8794a);
    for (const x of [-6.25, 6.25]) {
      const end = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.34, 0.39), ring);
      end.position.set(x + Math.sign(x) * 0.01, 0.2, -ROW_Z - 0.75);
      this.group.add(end);
    }
    // Tocos dos participantes.
    for (let i = 0; i < 5; i++) {
      const { pos } = this.layout.seat('participante', i);
      const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, STUMP_H, 8), lambert(0x5a3a22));
      stump.position.set(pos.x, STUMP_H / 2, pos.z);
      stump.castShadow = stump.receiveShadow = true;
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.01, 8), lambert(0xc7965e, 0x000000));
      top.position.set(pos.x, STUMP_H + 0.006, pos.z);
      this.stumps.push(stump);
      this.stumpTops.push(top);
      this.group.add(stump, top);
    }
  }

  private buildForest(): void {
    const r = seeded(99);
    const trunk = lambert(0x4a2f1c);
    const leaves = [lambert(0x1f5a3a), lambert(0x2f7d5b), lambert(0x256b48)];
    for (let i = 0; i < 46; i++) {
      const a = r() * Math.PI * 2;
      const d = 11 + r() * 14;
      const x = Math.cos(a) * d * 1.15;
      const z = Math.sin(a) * d;
      const h = 0.8 + r() * 0.8;
      const t = new THREE.Group();
      const tr = new THREE.Mesh(new THREE.BoxGeometry(0.4, h, 0.4), trunk);
      tr.position.y = h / 2;
      t.add(tr);
      for (let k = 0; k < 3; k++) {
        const w = 2.4 - k * 0.7;
        const l = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, w), leaves[(i + k) % 3]);
        l.position.y = h + 0.45 + k * 0.8;
        t.add(l);
      }
      t.traverse((o) => { o.castShadow = true; });
      t.position.set(x, 0, z);
      t.rotation.y = r() * Math.PI;
      t.scale.setScalar(0.9 + r() * 0.6);
      this.group.add(t);
    }
  }

  private buildCamp(): void {
    const tents: [number, number, number, number][] = [
      [-6.5, 8.5, 0xd9573a, 0.4],
      [6.8, 8.2, 0x3f86d6, -0.5],
      [9.5, -6.5, 0xf2c83a, 2.4],
    ];
    for (const [x, z, color, rot] of tents) {
      const tent = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.2, 3, 1), lambert(color));
      tent.rotation.z = Math.PI / 2;
      const g = new THREE.Group();
      tent.position.y = 0.55;
      g.add(tent);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.6, 0.5), lambert(0x2a1a14));
      door.position.set(1.11, 0.32, 0);
      g.add(door);
      g.position.set(x, 0, z);
      g.rotation.y = rot;
      g.traverse((o) => { o.castShadow = o.receiveShadow = true; });
      this.group.add(g);
    }
    // Varal de lanternas atrás dos participantes e dos jurados.
    const pole = lambert(0x4a2f1c);
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd36a });
    for (const z of [-6.6, 6.6]) {
      for (const x of [-7.5, 7.5]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.6, 0.12), pole);
        p.position.set(x, 1.3, z);
        p.castShadow = true;
        this.group.add(p);
      }
      for (let i = 0; i <= 14; i++) {
        const x = -7.5 + (15 / 14) * i;
        const sag = 0.5 * (1 - Math.pow((x / 7.5), 2));
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.12), bulbMat);
        bulb.position.set(x, 2.45 - sag, z);
        this.group.add(bulb);
      }
      const light = new THREE.PointLight(0xffc06a, 6, 9, 1.8);
      light.position.set(0, 2.1, z);
      this.group.add(light);
    }
  }

  private buildSky(scene: THREE.Scene): void {
    const r = seeded(5);
    const pts: number[] = [];
    for (let i = 0; i < 700; i++) {
      const a = r() * Math.PI * 2;
      const e = 0.12 + r() * 1.3;
      const d = 60;
      pts.push(Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d, Math.sin(a) * Math.cos(e) * d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const stars = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.25, fog: false }));
    scene.add(stars);
    const moon = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), new THREE.MeshBasicMaterial({ color: 0xfff6e5, fog: false }));
    moon.position.set(-24, 30, -40);
    moon.rotation.set(0.3, 0.6, 0.2);
    scene.add(moon);
  }

  /** Participante eliminado: o toco apaga. */
  setStumpActive(seat: number, active: boolean): void {
    (this.stumpTops[seat].material as THREE.MeshLambertMaterial).color.setHex(active ? 0xc7965e : 0x2a2a2a);
    (this.stumps[seat].material as THREE.MeshLambertMaterial).color.setHex(active ? 0x5a3a22 : 0x252525);
  }

  /** `speaking` = alguém com a palavra na fogueira: o fogo cresce e ilumina quem fala. */
  update(t: number, dt: number, speaking: boolean): void {
    this.glow += ((speaking ? 1 : 0) - this.glow) * Math.min(1, dt * 3);
    const boost = 1 + this.glow * 0.9;
    for (const f of this.flames) {
      const ph = f.userData.phase as number;
      const base = f.userData.base as THREE.Vector3;
      const s = (0.75 + Math.sin(t * 9 + ph) * 0.2 + Math.sin(t * 13.7 + ph * 2) * 0.1) * boost;
      f.scale.set(s, s * (1.1 + this.glow * 0.4), s);
      f.position.set(base.x, base.y * boost + Math.sin(t * 7 + ph) * 0.05, base.z);
      f.rotation.y = t * 0.8 + ph;
    }
    for (const sp of this.sparks) {
      const k = ((t * sp.speed + sp.phase) % 1.6) / 1.6;
      sp.mesh.position.set(Math.sin(sp.phase * 9 + t) * 0.35 * k, 0.4 + k * (1.6 + this.glow * 1.4), Math.cos(sp.phase * 7) * 0.35 * k);
      sp.mesh.visible = k < 0.95;
    }
    this.fireLight.intensity = (26 + Math.sin(t * 11) * 3 + Math.sin(t * 17) * 2) * (1 + this.glow * 0.8);
    this.speakLight.intensity = this.glow * 18;
  }
}
