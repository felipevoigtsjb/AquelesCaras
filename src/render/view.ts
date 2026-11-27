import * as THREE from 'three';
import { Actor } from './actor';
import { FogueiraArena } from './arena';
import { CHARACTERS, buildCharacter } from './characters';
import { buildRig } from './voxel';
import { canMoveFreely, knowsTruth, speakerGoesToFire, voiceStatus } from '../game/rules';
import type { MatchState, Player, PlayerId } from '../game/types';
import { seeded } from './voxel';

export type CameraMode = 'jogador' | 'espectador';

/** Cena 3D: arena, personagens, câmera em 3ª pessoa e câmera de espectador. */
export class GameView {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
  readonly arena: FogueiraArena;
  private actors = new Map<PlayerId, Actor>();
  private labels = new Map<PlayerId, HTMLDivElement>();
  private keys = new Set<string>();
  private camYawOffset = 0;
  private smoothYaw = 0;
  private camPos = new THREE.Vector3(0, 9, 12);
  private camLook = new THREE.Vector3(0, 0.5, 0);
  private wander = new Map<PlayerId, { next: number; offset: THREE.Vector3 }>();
  private rand = seeded(1234);
  private dragging = false;

  constructor(private canvas: HTMLCanvasElement, private labelLayer: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.arena = new FogueiraArena(this.scene);
    this.bindInput();
    this.resize();
    addEventListener('resize', () => this.resize());
  }

  /** (Re)cria os personagens de uma partida. Jurados recebem a toga. */
  setPlayers(players: Player[]): void {
    for (const a of this.actors.values()) this.scene.remove(a.root);
    this.actors.clear();
    this.labelLayer.replaceChildren();
    this.labels.clear();
    for (const p of players) {
      const def = CHARACTERS[p.characterId];
      const actor = new Actor(buildRig(buildCharacter(def, p.role === 'jurado')), this.scene);
      const seat = this.arena.layout.seat(p.role, p.seat);
      actor.teleport(seat.pos, seat.facing);
      this.actors.set(p.id, actor);
      const label = document.createElement('div');
      label.className = 'name-tag';
      this.labelLayer.appendChild(label);
      this.labels.set(p.id, label);
    }
    for (let i = 0; i < 5; i++) this.arena.setStumpActive(i, true);
  }

  private bindInput(): void {
    addEventListener('keydown', (e) => {
      if (isTyping(e)) return;
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    this.canvas.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.canvas.setPointerCapture(e.pointerId);
    });
    this.canvas.addEventListener('pointerup', () => (this.dragging = false));
    this.canvas.addEventListener('pointermove', (e) => {
      if (this.dragging) this.camYawOffset -= e.movementX * 0.006;
    });
  }

  private resize(): void {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private collide = (p: THREE.Vector3): THREE.Vector3 => {
    const { bounds, obstacle } = this.arena.layout;
    p.x = Math.max(-bounds.x, Math.min(bounds.x, p.x));
    p.z = Math.max(-bounds.z, Math.min(bounds.z, p.z));
    const dx = p.x - obstacle.x, dz = p.z - obstacle.z;
    const d = Math.hypot(dx, dz);
    if (d < obstacle.r && d > 0.0001) {
      p.x = obstacle.x + (dx / d) * obstacle.r;
      p.z = obstacle.z + (dz / d) * obstacle.r;
    }
    return p;
  };

  update(dt: number, t: number, state: MatchState, controlledId: PlayerId | null, mode: CameraMode): void {
    const free = canMoveFreely(state.phase);
    const layout = this.arena.layout;
    let fireSpeaking = false;

    for (const p of state.players) {
      const a = this.actors.get(p.id)!;
      // Eliminado sai da sala (vira espectador).
      if (p.eliminated && state.phase !== 'eliminacao') {
        a.visible = false;
        continue;
      }
      a.visible = true;
      const seat = layout.seat(p.role, p.seat);
      const isSpeaker = state.speakerId === p.id;
      const atFire = isSpeaker && speakerGoesToFire(state);

      if (atFire) {
        a.goTo(layout.speakSpot.pos, layout.speakSpot.facing, layout.obstacle);
        if (a.arrived) fireSpeaking = true;
      } else if (p.id === controlledId && mode === 'jogador' && free) {
        this.driveControlled(a, dt);
      } else if (free && p.id !== controlledId) {
        this.wanderNear(p.id, a, seat, t);
      } else {
        a.goTo(seat.pos, seat.facing, layout.obstacle);
      }
      a.update(dt, t, this.collide);
      a.setSpeaking(voiceStatus(state, p).canSpeak && isSpeaker, t);
    }
    for (const p of state.players) {
      if (p.role === 'participante') this.arena.setStumpActive(p.seat, !p.eliminated);
    }
    this.arena.update(t, dt, fireSpeaking);
    this.updateCamera(dt, state, controlledId, mode, fireSpeaking);
    this.renderer.render(this.scene, this.camera);
    this.updateLabels(state, controlledId);
  }

  private driveControlled(a: Actor, dt: number): void {
    const k = this.keys;
    let ix = 0, iz = 0;
    if (k.has('KeyA') || k.has('ArrowLeft')) ix -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) ix += 1;
    if (k.has('KeyW') || k.has('ArrowUp')) iz -= 1;
    if (k.has('KeyS') || k.has('ArrowDown')) iz += 1;
    const yaw = this.cameraYaw(a);
    const dir = new THREE.Vector3(ix, 0, iz);
    if (dir.lengthSq() > 1) dir.normalize();
    dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    if (dir.lengthSq() > 0.01 || !a.target) a.moveManual(dir, dt, this.collide);
  }

  /** Personagens simulados andam um pouco perto do lugar nos momentos livres. */
  private wanderNear(id: PlayerId, a: Actor, seat: { pos: THREE.Vector3; facing: number }, t: number): void {
    let w = this.wander.get(id);
    if (!w || t > w.next) {
      const roam = this.rand() < 0.35;
      w = {
        next: t + 3 + this.rand() * 5,
        offset: roam ? new THREE.Vector3((this.rand() - 0.5) * 2.4, 0, (this.rand() - 0.5) * 1.6) : new THREE.Vector3(),
      };
      this.wander.set(id, w);
    }
    const pos = seat.pos.clone().add(w.offset);
    if (w.offset.lengthSq() > 0) pos.y = 0;
    a.goTo(pos, seat.facing, this.arena.layout.obstacle);
  }

  /**
   * Direção da câmera em 3ª pessoa: por padrão, atrás do personagem olhando para a fogueira.
   * Suavizada para não girar bruscamente perto do centro. Arrastar o mouse gira a câmera.
   */
  private cameraYaw(a: Actor): number {
    const d = Math.hypot(a.position.x, a.position.z);
    if (d > 1.6) {
      const want = Math.atan2(a.position.x, a.position.z);
      let diff = want - this.smoothYaw;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      this.smoothYaw += diff * 0.04;
    }
    return this.smoothYaw + this.camYawOffset;
  }

  private updateCamera(dt: number, state: MatchState, controlledId: PlayerId | null, mode: CameraMode, fireSpeaking: boolean): void {
    const target = new THREE.Vector3();
    const look = new THREE.Vector3();
    const controlled = controlledId != null ? state.players[controlledId] : null;
    const a = controlledId != null ? this.actors.get(controlledId) : undefined;
    if (mode === 'jogador' && a && controlled && !controlled.eliminated) {
      // 3ª pessoa: atrás do próprio personagem.
      const yaw = this.cameraYaw(a);
      const back = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
      target.copy(a.position).addScaledVector(back, 3.4).add(new THREE.Vector3(0, 2.1, 0));
      look.copy(a.position).addScaledVector(back, -2).add(new THREE.Vector3(0, 0.6, 0));
    } else if (fireSpeaking) {
      // Espectador: corte para quem está falando na fogueira, como num programa de TV.
      const s = this.arena.layout.speakSpot.pos;
      target.set(s.x + 1.7, 1.35, s.z - 2.3);
      look.set(s.x, 0.65, s.z);
    } else {
      target.set(0, 8.5, 11.5);
      look.set(0, 0, 0.3);
    }
    const k = 1 - Math.pow(0.004, dt);
    this.camPos.lerp(target, k);
    this.camLook.lerp(look, k);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  private updateLabels(state: MatchState, controlledId: PlayerId | null): void {
    const viewer = controlledId != null ? state.players[controlledId] : null;
    const showTruth = knowsTruth(state, viewer);
    const w = innerWidth, h = innerHeight;
    const v = new THREE.Vector3();
    for (const p of state.players) {
      const label = this.labels.get(p.id)!;
      const a = this.actors.get(p.id)!;
      if (!a.visible) { label.hidden = true; continue; }
      v.copy(a.position).add(new THREE.Vector3(0, 1.35, 0)).project(this.camera);
      if (v.z > 1) { label.hidden = true; continue; }
      label.hidden = false;
      label.style.transform = `translate(-50%,-100%) translate(${((v.x + 1) / 2) * w}px,${((1 - v.y) / 2) * h}px)`;
      const voice = voiceStatus(state, p);
      const tags: string[] = [];
      if (p.id === controlledId) tags.push('<b class="tag you">você</b>');
      if (p.isBot) tags.push('<b class="tag bot">bot</b>');
      if (showTruth && p.id === state.truthId) tags.push('<b class="tag truth">verdade</b>');
      const mic = voice.canSpeak ? (voice.channel === 'participantes' ? 'mic-team' : 'mic-on') : 'mic-off';
      label.className = `name-tag ${p.role} ${state.speakerId === p.id ? 'speaking' : ''}`;
      label.innerHTML = `<span class="mic ${mic}" aria-label="${voice.canSpeak ? 'microfone aberto' : 'mutado'}"></span>${escapeHtml(p.name)}${tags.join('')}`;
    }
  }
}

function isTyping(e: KeyboardEvent): boolean {
  const el = e.target as HTMLElement | null;
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
