import * as THREE from 'three';
import type { Rig } from './voxel';

const WALK_SPEED = 2.6; // m/s
const TURN_RATE = 12;

/** Personagem na arena: posição, direção, caminhada automática e animação. */
export class Actor {
  readonly root: THREE.Group;
  readonly velocity = new THREE.Vector3();
  facing = 0;
  /** Destino da caminhada automática (null = parado ou controlado pelo teclado). */
  target: { pos: THREE.Vector3; facing: number } | null = null;
  private waypoints: { pos: THREE.Vector3; facing: number }[] = [];
  private moveAmount = 0;
  private walkClock = 0;
  private ring: THREE.Mesh;

  constructor(private rig: Rig, scene: THREE.Scene) {
    this.root = new THREE.Group();
    this.root.add(rig.root);
    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.55, 24),
      new THREE.MeshBasicMaterial({ color: 0xffc83a, transparent: true, opacity: 0.9, depthWrite: false }),
    );
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.y = 0.02;
    this.ring.visible = false;
    this.root.add(this.ring);
    scene.add(this.root);
  }

  get position(): THREE.Vector3 {
    return this.root.position;
  }

  set visible(v: boolean) {
    this.root.visible = v;
  }

  get visible(): boolean {
    return this.root.visible;
  }

  /** Indicador visual de fala (anel brilhante aos pés). */
  setSpeaking(on: boolean, t: number): void {
    this.ring.visible = on;
    if (on) {
      const s = 1 + Math.sin(t * 6) * 0.08;
      this.ring.scale.set(s, s, s);
    }
  }

  /**
   * Caminha até o destino. Se a linha reta passar pela fogueira, contorna por um ponto lateral.
   * Não faz nada se o destino já é o atual.
   */
  goTo(pos: THREE.Vector3, facing: number, obstacle: { x: number; z: number; r: number }): void {
    const final = this.waypoints.at(-1) ?? this.target;
    if (final && final.pos.equals(pos) && final.facing === facing) return;
    const from = this.root.position;
    const clear = obstacle.r + 0.45;
    const dx = pos.x - from.x, dz = pos.z - from.z;
    const len2 = dx * dx + dz * dz || 1;
    const k = Math.max(0, Math.min(1, ((obstacle.x - from.x) * dx + (obstacle.z - from.z) * dz) / len2));
    const cx = from.x + dx * k - obstacle.x, cz = from.z + dz * k - obstacle.z;
    this.waypoints = [];
    if (cx * cx + cz * cz < clear * clear) {
      const side = (from.x + pos.x) / 2 >= obstacle.x ? 1 : -1;
      const wp = new THREE.Vector3(obstacle.x + side * (clear + 0.3), 0, obstacle.z);
      this.target = { pos: wp, facing };
      this.waypoints.push({ pos: pos.clone(), facing });
    } else {
      this.target = { pos: pos.clone(), facing };
    }
  }

  teleport(pos: THREE.Vector3, facing: number): void {
    this.waypoints = [];
    this.root.position.copy(pos);
    this.facing = facing;
    this.target = null;
  }

  /** Movimento manual (teclado): direção no plano XZ, já normalizada ou menor. */
  moveManual(dir: THREE.Vector3, dt: number, collide: (p: THREE.Vector3) => THREE.Vector3): void {
    this.target = null;
    this.waypoints = [];
    const amount = Math.min(1, dir.length());
    if (amount > 0.05) {
      const next = this.root.position.clone().addScaledVector(dir, WALK_SPEED * dt);
      this.root.position.copy(collide(next));
      this.turnTowards(Math.atan2(dir.x, dir.z), dt);
    }
    this.moveAmount = amount;
  }

  update(dt: number, t: number, collide: (p: THREE.Vector3) => THREE.Vector3): void {
    if (this.target) {
      const to = this.target.pos.clone().sub(this.root.position);
      to.y = 0;
      const dist = to.length();
      if (dist > 0.05) {
        const step = Math.min(dist, WALK_SPEED * dt);
        to.normalize();
        const next = this.root.position.clone().addScaledVector(to, step);
        this.root.position.copy(collide(next));
        this.turnTowards(Math.atan2(to.x, to.z), dt);
        this.moveAmount = 1;
      } else if (this.waypoints.length) {
        this.target = this.waypoints.shift()!;
      } else {
        this.root.position.x = this.target.pos.x;
        this.root.position.z = this.target.pos.z;
        this.turnTowards(this.target.facing, dt);
        this.moveAmount = 0;
      }
      // Sobe suavemente no toco.
      this.root.position.y += (this.target.pos.y * (dist < 0.6 ? 1 : 0) - this.root.position.y) * Math.min(1, dt * 10);
    } else {
      this.root.position.y += (0 - this.root.position.y) * Math.min(1, dt * 10);
    }
    this.root.rotation.y = this.facing;
    this.animate(dt, t);
  }

  get arrived(): boolean {
    if (!this.target) return true;
    if (this.waypoints.length) return false;
    const dx = this.target.pos.x - this.root.position.x;
    const dz = this.target.pos.z - this.root.position.z;
    return dx * dx + dz * dz < 0.01;
  }

  private turnTowards(angle: number, dt: number): void {
    let d = angle - this.facing;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this.facing += d * Math.min(1, dt * TURN_RATE);
  }

  private animate(dt: number, t: number): void {
    const p = this.rig.parts;
    this.walkClock += dt * 11 * this.moveAmount;
    const sw = Math.sin(this.walkClock) * 0.7 * this.moveAmount;
    if (p.legL) p.legL.rotation.x = sw;
    if (p.legR) p.legR.rotation.x = -sw;
    if (p.armL) { p.armL.rotation.x = -sw * 0.9; p.armL.rotation.z = -0.05; }
    if (p.armR) { p.armR.rotation.x = sw * 0.9; p.armR.rotation.z = 0.05; }
    if (p.head) p.head.rotation.z = Math.sin(t * 2 + this.root.id) * 0.04;
    if (p.tail) p.tail.rotation.z = Math.sin(t * 3 + this.root.id) * 0.25;
    this.rig.root.position.y = this.moveAmount > 0.1 ? Math.abs(Math.sin(this.walkClock)) * 0.03 : 0;
  }
}
