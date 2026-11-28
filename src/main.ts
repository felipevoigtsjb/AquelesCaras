import './style.css';
import { DEFAULT_TIMERS } from './game/config';
import { MatchEngine, type PlayerSetup } from './game/match';
import type { MatchEvent, PlayerId, Timers } from './game/types';
import { CHARACTERS } from './render/characters';
import { GameView, escapeHtml, type CameraMode } from './render/view';
import { Simulator } from './sim/simulator';
import { Hud } from './ui/hud';

const canvas = document.getElementById('scene') as HTMLCanvasElement;
const view = new GameView(canvas, document.getElementById('labels')!);

let timers: Timers = { ...DEFAULT_TIMERS };
let bots = 0;
let characterOrder = CHARACTERS.map((c) => c.id);
let controlledId: PlayerId = 0;
let cameraMode: CameraMode = 'jogador';
let speed = 1;
let autopilot = false;
let engine: MatchEngine;
let sim: Simulator;

function setupPlayers(): PlayerSetup[] {
  return characterOrder.map((cid, i) => ({
    name: CHARACTERS[cid].name,
    characterId: cid,
    role: i < 5 ? 'participante' : 'jurado',
    // Os últimos jurados viram bots (no máximo 2).
    isBot: i >= 10 - bots,
  }));
}

function newEngine(): void {
  engine = new MatchEngine({ players: setupPlayers(), timers, seed: Date.now() });
  engine.on(onEvent);
  sim = new Simulator(engine, (id) => !autopilot && id === controlledId);
  if (engine.state.players[controlledId].isBot) controlledId = 0;
  view.setPlayers(engine.state.players);
}

function onEvent(e: MatchEvent): void {
  const s = engine.state;
  const n = (id: PlayerId) => `<b>${escapeHtml(s.players[id].name)}</b>`;
  switch (e.type) {
    case 'theme': hud.toast(`Tema escolhido: <b>${escapeHtml(e.theme)}</b>`); break;
    case 'eliminated': hud.toast(`${n(e.playerId)} foi eliminado`); break;
    case 'tie': hud.toast(`Empate entre ${e.candidates.map(n).join(' e ')}: desempate!`); break;
    case 'drawn': hud.toast(`Empate de novo: o sorteio escolheu ${n(e.chosen)}`); break;
    case 'question': {
      const j = s.players[e.question.jurorId];
      if (j.isBot) hud.toast(`${n(j.id)} (bot) perguntou por texto`);
      break;
    }
    default: break;
  }
}

const hud = new Hud({
  start() {
    engine.start();
  },
  shuffle() {
    characterOrder = [...characterOrder].sort(() => Math.random() - 0.5);
    newEngine();
  },
  setBots(n) {
    bots = n;
    newEngine();
  },
  setTimer(key, seconds) {
    timers = { ...timers, [key]: seconds };
    newEngine();
  },
  setControlled(id) {
    controlledId = id;
  },
  submitTheme: (text) => engine.submitTheme(controlledId, text),
  finishSpeaking: () => engine.finishSpeaking(controlledId),
  ask: (target, text) => engine.askQuestion(controlledId, target, text),
  pass: () => engine.passQuestion(controlledId),
  vote: (target) => engine.castVote(controlledId, target),
  voteBestLie: (target) => engine.castBestLie(controlledId, target),
  backToLobby() {
    newEngine();
  },
  rematch() {
    newEngine();
    engine.start();
  },
});

// ---------- controles de teste (Fase 1) ----------

const speedSel = document.getElementById('speedSel') as HTMLSelectElement;
speedSel.onchange = () => (speed = Number(speedSel.value));
const autoChk = document.getElementById('autoChk') as HTMLInputElement;
autoChk.onchange = () => (autopilot = autoChk.checked);
(document.getElementById('skipBtn') as HTMLButtonElement).onclick = () => engine.skipPhase();
const specBtn = document.getElementById('specBtn') as HTMLButtonElement;
specBtn.onclick = () => toggleSpectator();

function toggleSpectator(): void {
  cameraMode = cameraMode === 'jogador' ? 'espectador' : 'jogador';
  specBtn.setAttribute('aria-pressed', String(cameraMode === 'espectador'));
}

addEventListener('keydown', (e) => {
  const el = e.target as HTMLElement;
  if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return;
  if (/^Digit[0-9]$/.test(e.code)) {
    const d = Number(e.code.slice(5));
    const id = d === 0 ? 9 : d - 1;
    const p = engine.state.players[id];
    if (p.isBot) hud.toast(`${escapeHtml(p.name)} é um bot e não pode ser controlado`);
    else {
      controlledId = id;
      hud.toast(`Agora você controla <b>${escapeHtml(p.name)}</b> (${p.role})`);
    }
  } else if (e.code === 'KeyV') {
    toggleSpectator();
  }
});

// ---------- loop ----------

newEngine();
let last = performance.now();
function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  engine.tick(dt * speed);
  sim.update();
  const spectator = cameraMode === 'espectador';
  view.update(dt, now / 1000, engine.state, controlledId, spectator ? 'espectador' : 'jogador');
  hud.update({ engine, controlledId, spectator, bots });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Acesso de depuração para testes automatizados (ex.: avançar a partida sem esperar o relógio).
(window as unknown as { __aquelesCaras: unknown }).__aquelesCaras = {
  get engine() {
    return engine;
  },
};
