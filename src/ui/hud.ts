import { TIMER_LABELS } from '../game/config';
import type { MatchEngine } from '../game/match';
import { knowsTruth } from '../game/rules';
import type { MatchState, Player, PlayerId, Timers } from '../game/types';
import { CHARACTERS } from '../render/characters';
import { escapeHtml } from '../render/view';

export interface HudCallbacks {
  start(): void;
  shuffle(): void;
  setBots(n: number): void;
  setTimer(key: keyof Timers, seconds: number): void;
  setControlled(id: PlayerId): void;
  submitTheme(text: string): void;
  finishSpeaking(): void;
  ask(targetId: PlayerId, text: string): void;
  pass(): void;
  vote(targetId: PlayerId): void;
  voteBestLie(targetId: PlayerId): void;
  backToLobby(): void;
  rematch(): void;
}

export interface HudContext {
  engine: MatchEngine;
  controlledId: PlayerId;
  spectator: boolean;
  bots: number;
}

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const name = (s: MatchState, id: PlayerId | null) => (id == null ? '?' : escapeHtml(s.players[id].name));
const fmt = (sec: number) => {
  const s = Math.ceil(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Interface sobre a cena: faixa da fase, roda de jogadores, ficha, ações e revelação. */
export class Hud {
  private actionKey = '';
  private fichaKey = '';
  private revealKey = '';
  private lobbyKey = '';
  private openFicha = new Set<PlayerId>();

  constructor(private cb: HudCallbacks) {}

  update(ctx: HudContext): void {
    const s = ctx.engine.state;
    const viewer = s.players[ctx.controlledId];
    document.body.dataset.phase = s.phase;
    this.renderLobby(ctx);
    $('banner').hidden = s.phase === 'lobby';
    if (s.phase === 'lobby') {
      $('roster').hidden = $('side').hidden = $('actions').hidden = $('qcard').hidden = $('reveal').hidden = true;
      return;
    }
    this.renderBanner(s, ctx.engine);
    this.renderRoster(s, viewer);
    this.renderSide(ctx, viewer);
    this.renderQuestion(s);
    this.renderActions(ctx, viewer);
    this.renderReveal(ctx);
  }

  toast(html: string): void {
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = html;
    $('toasts').appendChild(t);
    setTimeout(() => t.classList.add('out'), 3200);
    setTimeout(() => t.remove(), 3800);
  }

  // ---------- lobby ----------

  private renderLobby(ctx: HudContext): void {
    const s = ctx.engine.state;
    const el = $('lobby');
    el.hidden = s.phase !== 'lobby';
    if (el.hidden) { this.lobbyKey = ''; return; }
    const key = `${s.players.map((p) => `${p.characterId}${p.isBot}`).join()}|${ctx.controlledId}|${ctx.bots}`;
    if (key === this.lobbyKey) return;
    this.lobbyKey = key;
    const slot = (p: Player) => `
      <button type="button" class="slot ${p.id === ctx.controlledId ? 'on' : ''}" data-pick="${p.id}" ${p.isBot ? 'disabled' : ''}>
        <span class="dot" style="background:${CHARACTERS[p.characterId].color}"></span>
        <span class="slot-name">${escapeHtml(p.name)}</span>
        ${p.isBot ? '<b class="tag bot">bot</b>' : `<kbd>${(p.id + 1) % 10}</kbd>`}
      </button>`;
    const timers = ctx.engine.timers;
    el.innerHTML = `
      <div class="lobby-card">
        <header>
          <h1>Aqueles Caras</h1>
          <p>Protótipo da Fase 1 · modo simulação: você controla um jogador e os outros agem sozinhos.</p>
        </header>
        <div class="lobby-grid">
          <section>
            <h2><span class="team-dot jur"></span>Jurados</h2>
            <div class="slots">${s.players.filter((p) => p.role === 'jurado').map(slot).join('')}</div>
            <h2><span class="team-dot par"></span>Participantes</h2>
            <div class="slots">${s.players.filter((p) => p.role === 'participante').map(slot).join('')}</div>
            <div class="row">
              <button type="button" class="btn ghost" id="shuffleBtn">Embaralhar personagens</button>
              <label class="field inline">Bots jurados
                <select id="botsSel">${[0, 1, 2].map((n) => `<option ${n === ctx.bots ? 'selected' : ''}>${n}</option>`).join('')}</select>
              </label>
            </div>
            <p class="hint">Clique num jogador para controlá-lo. Durante a partida, troque com as teclas 1 a 0.</p>
          </section>
          <section>
            <h2>Tempos (segundos)</h2>
            <div class="timers">
              ${(Object.keys(TIMER_LABELS) as (keyof Timers)[]).map((k) => `
                <label class="field">${TIMER_LABELS[k]}
                  <input type="number" min="3" max="600" step="1" id="t-${k}" data-timer="${k}" value="${timers[k]}">
                </label>`).join('')}
            </div>
          </section>
        </div>
        <button type="button" class="btn big" id="startBtn">Começar partida</button>
      </div>`;
    el.querySelectorAll<HTMLButtonElement>('[data-pick]').forEach((b) =>
      b.addEventListener('click', () => this.cb.setControlled(Number(b.dataset.pick))));
    $('shuffleBtn').onclick = () => this.cb.shuffle();
    ($('botsSel') as HTMLSelectElement).onchange = (e) => this.cb.setBots(Number((e.target as HTMLSelectElement).value));
    el.querySelectorAll<HTMLInputElement>('[data-timer]').forEach((i) =>
      i.addEventListener('change', () => {
        const v = Math.max(3, Math.min(600, Math.round(Number(i.value) || 0)));
        i.value = String(v);
        this.cb.setTimer(i.dataset.timer as keyof Timers, v);
      }));
    $('startBtn').onclick = () => this.cb.start();
  }

  // ---------- faixa da fase ----------

  private renderBanner(s: MatchState, engine: MatchEngine): void {
    const { title, sub } = phaseText(s, engine);
    const roundLabel = s.round === 0 ? (s.phase === 'historia' ? 'Histórias' : 'Preparação') : s.isFinal ? 'Final' : `Rodada ${s.round}`;
    const timer = s.waitingTheme ? 'aguardando' : s.phaseDuration > 0 ? fmt(s.timeLeft) : '';
    const pct = s.phaseDuration > 0 ? (s.timeLeft / s.phaseDuration) * 100 : 0;
    $('banner').innerHTML = `
      <div class="banner-top"><span class="round">${roundLabel}</span><span class="timer ${s.timeLeft < 6 && s.phaseDuration > 0 ? 'low' : ''}">${timer}</span></div>
      <div class="phase-title">${title}</div>
      <div class="phase-sub">${sub}</div>
      ${s.phaseDuration > 0 && !s.waitingTheme ? `<div class="bar"><i style="width:${pct}%"></i></div>` : ''}
      ${s.theme ? `<div class="theme">Tema: <b>${escapeHtml(s.theme)}</b></div>` : ''}`;
  }

  // ---------- roda de jogadores ----------

  private renderRoster(s: MatchState, viewer: Player): void {
    const showTruth = knowsTruth(s, viewer);
    const row = (p: Player) => {
      const tags = [
        p.id === viewer.id ? '<b class="tag you">você</b>' : '',
        p.isBot ? '<b class="tag bot">bot</b>' : '',
        showTruth && p.id === s.truthId ? '<b class="tag truth">verdade</b>' : '',
        p.eliminated ? `<b class="tag out">saiu na ${p.eliminatedRound}ª</b>` : '',
      ].join('');
      const voted = s.phase === 'votacao' && p.role === 'jurado' && s.votes[p.id] != null ? '<span class="voted" title="já votou">✓</span>' : '';
      return `<li class="${p.eliminated ? 'out' : ''} ${s.speakerId === p.id ? 'speaking' : ''}">
        <span class="dot" style="background:${CHARACTERS[p.characterId].color}"></span>
        <span class="who">${escapeHtml(p.name)}</span>${tags}${voted}<kbd>${(p.id + 1) % 10}</kbd></li>`;
    };
    const el = $('roster');
    el.hidden = false;
    el.innerHTML = `
      <h3><span class="team-dot jur"></span>Jurados</h3><ul>${s.players.filter((p) => p.role === 'jurado').map(row).join('')}</ul>
      <h3><span class="team-dot par"></span>Participantes</h3><ul>${s.players.filter((p) => p.role === 'participante').map(row).join('')}</ul>`;
  }

  // ---------- papel e ficha ----------

  private renderSide(ctx: HudContext, viewer: Player): void {
    const s = ctx.engine.state;
    const el = $('side');
    el.hidden = false;
    const key = `${viewer.id}|${ctx.spectator}|${s.storyIndex}|${s.phase === 'historia'}|${s.questions.length}|${s.players.map((p) => +p.eliminated).join('')}|${s.truthId}|${s.phase === 'sorteio'}|${[...this.openFicha].join()}`;
    if (key === this.fichaKey) return;
    this.fichaKey = key;

    let role = '';
    if (ctx.spectator || viewer.eliminated) {
      role = `<div class="role spec"><small>Você está</small><b>assistindo</b><p>${viewer.eliminated ? 'Você foi eliminado e virou espectador.' : 'Câmera de espectador (tecla V volta para o jogador).'}</p></div>`;
    } else if (viewer.role === 'jurado') {
      role = `<div class="role jur"><small>Seu papel</small><b>Jurado</b><p>Descubra quem está contando a verdade.</p></div>`;
    } else if (viewer.id === s.truthId) {
      role = `<div class="role truth"><small>Seu papel · segredo</small><b>Dono da verdade</b><p>Escolha um tema e conte uma história real sua. Seu time precisa te proteger.</p></div>`;
    } else {
      role = `<div class="role par"><small>Seu papel · segredo</small><b>Mentiroso</b><p>O dono da verdade é <b>${name(s, s.truthId)}</b>. Proteja ele com uma história falsa convincente.</p>
        <button type="button" class="btn ghost small" disabled title="Disponível na Fase 3 (IA)">Pedir ajuda com história falsa · Fase 3</button></div>`;
    }

    let ficha = '';
    if (viewer.role === 'jurado' || ctx.spectator || viewer.eliminated) {
      const parts = s.players.filter((p) => p.role === 'participante');
      ficha = `<h3>Ficha</h3><ul class="ficha">${parts.map((p) => {
        const told = s.storyOrder.indexOf(p.id);
        const status = told === -1 || told > s.storyIndex || (told === s.storyIndex && s.phase === 'historia')
          ? (s.phase === 'historia' && s.speakerId === p.id ? 'contando agora…' : 'ainda não contou')
          : 'história contada';
        const qa = s.questions.filter((q) => q.targetId === p.id);
        const open = this.openFicha.has(p.id);
        return `<li class="${p.eliminated ? 'out' : ''}">
          <div class="ficha-head"><span class="dot" style="background:${CHARACTERS[p.characterId].color}"></span><b>${escapeHtml(p.name)}</b><span class="muted">${status}</span></div>
          <p class="summary">Resumo automático da história: disponível na Fase 3 (transcrição + IA).</p>
          ${qa.length ? `<button type="button" class="link" data-ficha="${p.id}">${open ? 'ver menos' : `ver mais · ${qa.length} pergunta${qa.length > 1 ? 's' : ''}`}</button>` : ''}
          ${open ? `<ol class="qa">${qa.map((q) => `<li><span class="muted">R${q.round} · ${name(s, q.jurorId)}:</span> ${escapeHtml(q.text)}</li>`).join('')}</ol>` : ''}
        </li>`;
      }).join('')}</ul>`;
    }
    el.innerHTML = role + ficha;
    el.querySelectorAll<HTMLButtonElement>('[data-ficha]').forEach((b) =>
      b.addEventListener('click', () => {
        const id = Number(b.dataset.ficha);
        if (this.openFicha.has(id)) this.openFicha.delete(id);
        else this.openFicha.add(id);
      }));
  }

  // ---------- pergunta em destaque ----------

  private renderQuestion(s: MatchState): void {
    const q = s.currentQuestion;
    const el = $('qcard');
    el.hidden = !q || s.phase !== 'resposta';
    if (!q || el.hidden) return;
    const juror = s.players[q.jurorId];
    el.innerHTML = `<small>${name(s, q.jurorId)}${juror.isBot ? ' (bot)' : ''} pergunta a ${name(s, q.targetId)}</small><p>“${escapeHtml(q.text)}”</p>`;
  }

  // ---------- ações do jogador controlado ----------

  private renderActions(ctx: HudContext, viewer: Player): void {
    const s = ctx.engine.state;
    const el = $('actions');
    const voted = s.votes[viewer.id];
    const bestVoted = s.bestLieVotes[viewer.id];
    const key = [s.phase, s.speakerId, viewer.id, ctx.spectator, s.voteAttempt, s.round, s.jurorTurnIndex, voted, bestVoted, s.bestLie?.winnerId, s.waitingTheme].join('|');
    if (key === this.actionKey) return;
    this.actionKey = key;
    const html = this.actionHtml(ctx, viewer);
    el.hidden = !html;
    el.innerHTML = html;
    this.bindActions(el, s);
  }

  private actionHtml(ctx: HudContext, viewer: Player): string {
    const s = ctx.engine.state;
    if (ctx.spectator || viewer.eliminated) return '';
    const isSpeaker = s.speakerId === viewer.id;
    switch (s.phase) {
      case 'tema':
        if (viewer.id !== s.truthId) return `<p class="wait">Esperando ${name(s, s.truthId)} escolher o tema…</p>`;
        return `<form id="themeForm" class="inline-form">
          <label for="themeInput">Qual é o tema da sua história verdadeira?</label>
          <div class="row"><input id="themeInput" maxlength="120" placeholder="Ex.: A vez que eu me perdi numa viagem" autocomplete="off">
          <button class="btn" type="submit">Enviar tema</button></div></form>`;
      case 'preparacao':
        return viewer.role === 'participante'
          ? `<p class="wait">Prepare sua história. O canal de voz do seu time está aberto: os jurados não ouvem.</p>`
          : `<p class="wait">Os participantes estão se preparando. Você não ouve a conversa deles.</p>`;
      case 'historia':
      case 'resposta':
        if (isSpeaker) {
          return `<div class="row center"><p class="wait">Você está com a palavra na fogueira. ${s.phase === 'historia' ? 'Conte sua história.' : 'Responda à pergunta.'}</p>
            <button class="btn" type="button" data-act="finish">Terminar fala</button></div>`;
        }
        return `<p class="wait">${name(s, s.speakerId)} está falando…</p>`;
      case 'pergunta': {
        if (ctx.engine.currentJurorId !== viewer.id) return `<p class="wait">Vez de ${name(s, ctx.engine.currentJurorId)} perguntar…</p>`;
        const options = ctx.engine.participants();
        return `<form id="askForm" class="inline-form">
          <label>Sua pergunta (1 por rodada, não acumula)</label>
          <div class="chips">${options.map((p, i) => `<label class="chip"><input type="radio" name="target" value="${p.id}" ${i === 0 ? 'checked' : ''}>${escapeHtml(p.name)}</label>`).join('')}</div>
          <div class="row"><input id="askInput" maxlength="200" placeholder="Digite a pergunta" autocomplete="off">
          <button class="btn" type="submit">Perguntar</button><button class="btn ghost" type="button" data-act="pass">Passar a vez</button></div></form>`;
      }
      case 'discussao':
      case 'desempate':
        return viewer.role === 'jurado'
          ? `<p class="wait">Discutam! Microfone aberto para os jurados. Os participantes ouvem.</p>`
          : `<p class="wait">Os jurados estão discutindo. Você está mutado, mas ouve tudo.</p>`;
      case 'votacao':
        if (viewer.role !== 'jurado') return `<p class="wait">Os jurados estão votando…</p>`;
        if (s.votes[viewer.id] != null) return `<p class="wait">Voto registrado em <b>${name(s, s.votes[viewer.id]!)}</b>. Aguardando os outros jurados…</p>`;
        return `<div class="vote"><p>${s.isFinal ? 'Final: quem está <b>mentindo</b>?' : 'Quem está <b>mentindo</b>? O mais votado sai.'}${s.voteAttempt ? ' (desempate)' : ''}</p>
          <div class="chips">${s.voteCandidates.map((id) => `<button type="button" class="btn vote-btn" data-vote="${id}">${name(s, id)}</button>`).join('')}</div></div>`;
      case 'melhorMentira':
        if (s.bestLie) return '';
        if (s.bestLieVotes[viewer.id] != null) return `<p class="wait">Voto registrado. Aguardando os outros…</p>`;
        return `<div class="vote"><p>Vote na <b>melhor mentira</b> da partida</p><div class="chips">${s.bestLieCandidates
          .filter((id) => id !== viewer.id)
          .map((id) => `<button type="button" class="btn vote-btn" data-best="${id}">${name(s, id)}</button>`).join('')}</div></div>`;
      default:
        return '';
    }
  }

  private bindActions(el: HTMLElement, _s: MatchState): void {
    const themeForm = el.querySelector<HTMLFormElement>('#themeForm');
    if (themeForm) {
      const input = themeForm.querySelector<HTMLInputElement>('#themeInput')!;
      input.focus();
      themeForm.onsubmit = (e) => { e.preventDefault(); this.cb.submitTheme(input.value); };
    }
    const askForm = el.querySelector<HTMLFormElement>('#askForm');
    if (askForm) {
      const input = askForm.querySelector<HTMLInputElement>('#askInput')!;
      input.focus();
      askForm.onsubmit = (e) => {
        e.preventDefault();
        const target = askForm.querySelector<HTMLInputElement>('input[name=target]:checked');
        if (target && input.value.trim()) this.cb.ask(Number(target.value), input.value);
        else input.focus();
      };
    }
    el.querySelector<HTMLButtonElement>('[data-act=finish]')?.addEventListener('click', () => this.cb.finishSpeaking());
    el.querySelector<HTMLButtonElement>('[data-act=pass]')?.addEventListener('click', () => this.cb.pass());
    el.querySelectorAll<HTMLButtonElement>('[data-vote]').forEach((b) => b.addEventListener('click', () => this.cb.vote(Number(b.dataset.vote))));
    el.querySelectorAll<HTMLButtonElement>('[data-best]').forEach((b) => b.addEventListener('click', () => this.cb.voteBestLie(Number(b.dataset.best))));
  }

  // ---------- revelação ----------

  private renderReveal(ctx: HudContext): void {
    const s = ctx.engine.state;
    const el = $('reveal');
    const show = s.phase === 'revelacao' || s.phase === 'fim' || (s.phase === 'melhorMentira' && !!s.bestLie);
    el.hidden = !show;
    if (!show || !s.result) { this.revealKey = ''; return; }
    const key = `${s.phase}|${s.bestLie?.winnerId}`;
    if (key === this.revealKey) return;
    this.revealKey = key;
    const r = s.result;
    const jurors = s.players.filter((p) => p.role === 'jurado');
    const finals = s.voteHistory.filter((v) => v.result != null || v.attempt === 0);
    const rows = jurors.map((j) => `<tr><th>${escapeHtml(j.name)}</th>${finals.map((v) => {
      const t = v.votes[j.id];
      const cls = t == null ? 'none' : t === s.truthId ? 'wrong' : 'right';
      return `<td class="${cls}">${t == null ? '—' : escapeHtml(s.players[t].name)}</td>`;
    }).join('')}</tr>`).join('');
    const head = finals.map((v) => `<th>${v.final ? 'Final' : `R${v.round}`}${v.attempt ? ' (desemp.)' : ''}</th>`).join('');
    const truth = s.players[s.truthId!];
    const bl = s.bestLie;
    el.innerHTML = `<div class="reveal-card">
      <small>Revelação</small>
      <h2 class="${r.winner}">${r.winner === 'jurados' ? 'Os jurados venceram!' : 'Os participantes venceram!'}</h2>
      <p class="big">O dono da verdade era <b>${escapeHtml(truth.name)}</b>${truth.eliminated ? `, eliminado na ${truth.eliminatedRound}ª rodada` : ''}.</p>
      <p>Na final, os jurados apontaram <b>${name(s, r.declaredTruthId)}</b> como verdade ${r.juryCorrect ? '✔ acertaram' : '✘ erraram'}.</p>
      <div class="table-wrap"><table><thead><tr><th>Jurado</th>${head}</tr></thead><tbody>${rows}</tbody></table></div>
      <p class="legend"><span class="right">■</span> votou num mentiroso · <span class="wrong">■</span> votou no dono da verdade</p>
      ${bl ? `<div class="best"><small>Melhor mentira</small><b>${name(s, bl.winnerId)}</b><span>${bl.automatic ? 'automática: enganou o júri na final' : bl.drawn ? 'empate decidido por sorteio' : 'escolhida pelos jogadores'}</span></div>` : '<p class="muted">Em seguida: votação da melhor mentira.</p>'}
      ${s.phase === 'fim' ? `<div class="row center"><button type="button" class="btn" id="rematchBtn">Jogar de novo</button><button type="button" class="btn ghost" id="lobbyBtn">Voltar ao lobby</button></div>` : ''}
    </div>`;
    el.querySelector<HTMLButtonElement>('#rematchBtn')?.addEventListener('click', () => this.cb.rematch());
    el.querySelector<HTMLButtonElement>('#lobbyBtn')?.addEventListener('click', () => this.cb.backToLobby());
  }
}

function phaseText(s: MatchState, engine: MatchEngine): { title: string; sub: string } {
  switch (s.phase) {
    case 'sorteio': return { title: 'Sorteio', sub: 'O jogo está sorteando quem vai contar a verdade. Só os participantes vão saber.' };
    case 'tema': return s.waitingTheme
      ? { title: 'Tempo esgotado', sub: `Aguardando ${name(s, s.truthId)} digitar o tema. O jogo nunca escolhe o tema.` }
      : { title: 'Escolha do tema', sub: 'O dono da verdade escolhe o tema da história real dele.' };
    case 'preparacao': return { title: 'Preparação', sub: 'Os mentirosos montam suas histórias falsas sobre o tema.' };
    case 'historia': return { title: `História ${s.storyIndex + 1} de ${s.storyOrder.length}`, sub: `${name(s, s.speakerId)} está na fogueira contando a história.` };
    case 'pergunta': return { title: 'Perguntas', sub: `Vez de ${name(s, engine.currentJurorId)} (${s.jurorTurnIndex + 1} de ${s.jurorOrder.length}).` };
    case 'resposta': return { title: 'Resposta', sub: `${name(s, s.speakerId)} responde na fogueira.` };
    case 'discussao': return { title: 'Discussão', sub: 'Os jurados conversam. Os participantes ouvem, mas estão mutados.' };
    case 'desempate': return { title: 'Desempate', sub: `Empate entre ${s.voteCandidates.map((id) => name(s, id)).join(' e ')}. Discussão extra antes da nova votação.` };
    case 'votacao': return { title: s.isFinal ? 'Votação final' : 'Votação', sub: s.isFinal ? 'Entre os dois finalistas, quem está mentindo?' : 'Cada jurado vota em quem acha que está mentindo.' };
    case 'eliminacao': return { title: 'Eliminado', sub: `${name(s, s.lastEliminatedId)} saiu da roda e virou espectador.` };
    case 'revelacao': return { title: 'Revelação', sub: 'Hora da verdade.' };
    case 'melhorMentira': return { title: 'Melhor mentira', sub: s.bestLie ? 'Temos um vencedor.' : 'Todos votam na mentira mais convincente.' };
    case 'fim': return { title: 'Fim de partida', sub: '' };
    default: return { title: '', sub: '' };
  }
}
