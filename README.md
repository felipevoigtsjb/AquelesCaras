# Aqueles Caras Game

Jogo de **storytelling e dedução social** por voz, em voxel, para navegador.

5 participantes contam uma história cada sobre o mesmo tema, mas só uma é verdadeira. 5 jurados fazem perguntas, discutem e eliminam quem acham que está mentindo, até descobrir o **dono da verdade**.

## Documentação

- [Documento de design (GDD)](docs/GDD.md): regras, personagens, arena, progressão e plano de desenvolvimento.

## Status

**Fase 1 (Sala e fluxo):** protótipo jogável em modo simulação, num computador só.

## Como rodar

Requer Node.js 20 ou mais novo.

```bash
npm install
npm run dev
```

Abra o endereço que aparecer no terminal (normalmente http://localhost:5173).

Outros comandos:

| Comando | O que faz |
|---|---|
| `npm test` | Roda os testes das regras da partida |
| `npm run build` | Gera a versão de produção em `dist/` |
| `npm run build:single` | Gera um único `index.html` em `dist-single/`, fácil de compartilhar |

## Como jogar o protótipo (Fase 1)

- No lobby, escolha quem você controla, embaralhe os personagens, ligue até 2 bots jurados e ajuste os tempos.
- Durante a partida, troque de jogador com as teclas **1** a **0** para testar cada ponto de vista.
- **WASD** anda pela arena nos momentos livres. Arraste o mouse para girar a câmera.
- **V** alterna para a câmera de espectador.
- Controles de teste: velocidade (até 10×), **Pular fase** e **Piloto automático** (o jogo joga sozinho).
- Sem voz nesta fase: o anel dourado e o ícone de microfone mostram quem pode falar.

## Estrutura

```
src/
  game/     Regras e máquina de estados da partida (sem nada visual; vai para o servidor na Fase 2)
  sim/      Jogadores simulados da Fase 1
  render/   Cena 3D: arena Fogueira, personagens voxel, câmera
  ui/       Interface: lobby, faixa da fase, ficha, ações e revelação
```
