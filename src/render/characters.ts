import { VoxelBuilder, seeded } from './voxel';

export interface CharacterDef {
  id: number;
  name: string;
  /** Cor de identificação na interface. */
  color: string;
  description: string;
  build(b: VoxelBuilder): void;
}

interface Outfit {
  skin: number;
  shirt: number;
  shirtDark: number;
  pants: number;
  shoe: number;
  sole: number;
  belt?: number;
  cuff?: number;
  hand?: number;
  neck?: number;
  noHead?: boolean;
}

/** Corpo base compartilhado (pernas, tronco, braços, pescoço e cabeça). Frente = +Z. */
function humanoid(b: VoxelBuilder, o: Outfit): void {
  for (const [p, s] of [['legL', -1], ['legR', 1]] as const) {
    const xa = s < 0 ? -9 : 1;
    const xb = s < 0 ? -1 : 9;
    b.box(p, xa, xb, 0, 2, -4, 6, o.sole);
    b.box(p, xa, xb, 2, 5, -4, 6, o.shoe);
    b.box(p, s < 0 ? -8 : 1, s < 0 ? -1 : 8, 5, 16, -3, 4, o.pants);
  }
  b.box('body', -9, 9, 15, 18, -4, 5, o.belt ?? o.pants);
  b.box('body', -10, 10, 18, 31, -5, 6, o.shirt);
  for (const [p, s] of [['armL', -1], ['armR', 1]] as const) {
    const xa = s < 0 ? -14 : 10;
    const xb = s < 0 ? -10 : 14;
    b.box(p, xa, xb, 20, 31, -3, 4, o.shirt);
    b.box(p, xa, xb, 20, 22, -3, 4, o.cuff ?? o.shirtDark);
    b.box(p, xa + (s < 0 ? 1 : 0), xb - (s < 0 ? 0 : 1), 16, 20, -2, 3, o.hand ?? o.skin);
  }
  b.box('head', -3, 3, 31, 33, -3, 3, o.neck ?? o.skin);
  if (!o.noHead) b.box('head', -10, 10, 33, 51, -8, 9, o.skin);
}

function eyes(b: VoxelBuilder, y: number, c: number, hl?: number, z = 8): void {
  b.sym('head', 3, 6, y, y + 4, z, z + 1, c);
  if (hl != null) {
    b.box('head', -6, -5, y + 3, y + 4, z, z + 1, hl);
    b.box('head', 3, 4, y + 3, y + 4, z, z + 1, hl);
  }
}

const WHITE = 0xffffff;

export const CHARACTERS: CharacterDef[] = [
  {
    id: 0, name: 'Téo', color: '#2f6fd8', description: 'Moletom azul, óculos e fone de ouvido.',
    build(b) {
      humanoid(b, { skin: 0xf2c79c, shirt: 0x2f6fd8, shirtDark: 0x2457b0, pants: 0x2b3446, shoe: 0xe24a4a, sole: 0xf2f2f2 });
      const H = 0x7a4a22, K = 0x15161c, D = 0x2a2f3d;
      b.box('head', -11, 11, 47, 53, -9, 10, H); b.sym('head', 9, 11, 38, 50, -9, 5, H); b.box('head', -11, 11, 36, 53, -9, -6, H);
      b.box('head', -7, 1, 45, 47, 9, 10, H); b.box('head', 1, 8, 46, 48, 9, 10, H); b.box('head', -2, 6, 53, 55, -6, 8, H);
      eyes(b, 40, 0x2a1d2e, WHITE);
      b.frame('head', -8, -1, 39, 46, 9, K); b.frame('head', 1, 8, 39, 46, 9, K); b.box('head', -1, 1, 43, 44, 9, 10, K);
      b.box('head', -1, 1, 38, 40, 9, 10, 0xd9a77c);
      b.box('head', -3, 3, 35, 36, 8, 9, 0x8a2430); b.sym('head', 3, 4, 36, 37, 8, 9, 0x8a2430);
      b.sym('head', 7, 9, 37, 38, 8, 9, 0xf09a8a);
      b.box('head', -12, 12, 55, 57, -2, 2, D); b.sym('head', 11, 12, 44, 57, -2, 2, D); b.sym('head', 11, 14, 38, 46, -3, 3, 0xe8e8ee);
      b.sym('body', 3, 4, 22, 30, 5, 6, WHITE); b.box('body', -6, 6, 19, 21, 5, 6, 0x2457b0); b.box('body', -7, 7, 25, 31, -7, -5, 0x2457b0);
    },
  },
  {
    id: 1, name: 'Nina', color: '#f2c83a', description: 'Boina amarela, cachos e brincos dourados.',
    build(b) {
      const HA = 0x2b1719, Y = 0xf2c83a;
      humanoid(b, { skin: 0xa86a42, shirt: 0xe8675a, shirtDark: 0xc94f45, pants: 0x2c3e70, belt: 0x5a3320, shoe: Y, sole: 0xf2f2f2 });
      b.box('head', -11, 11, 46, 53, -9, 9, HA); b.box('head', -12, 12, 34, 53, -11, -6, HA); b.sym('head', 10, 13, 34, 50, -9, 4, HA);
      const r = seeded(7);
      for (let y = 34; y < 51; y++) for (let z = -9; z < 4; z++) { if (r() > 0.5) b.vox('head', 13, y, z, HA); if (r() > 0.5) b.vox('head', -14, y, z, HA); }
      for (let x = -12; x < 12; x++) for (let y = 34; y < 53; y++) if (r() > 0.5) b.vox('head', x, y, -12, HA);
      eyes(b, 39, 0x241c30, WHITE);
      b.sym('head', 2, 7, 44, 45, 8, 9, HA);
      b.box('head', -1, 1, 37, 39, 9, 10, 0x8c5232);
      b.box('head', -3, 3, 34, 35, 8, 9, 0xc0303f); b.box('head', -2, 2, 35, 36, 8, 9, 0xc0303f);
      b.sym('head', 6, 8, 37, 38, 8, 9, 0xd86a5a);
      b.box('head', -10, 10, 53, 55, -8, 8, Y); b.box('head', -7, 7, 55, 57, -6, 6, Y); b.box('head', -1, 1, 57, 59, -1, 1, 0xd9a520);
      b.sym('head', 13, 14, 32, 38, 0, 2, Y);
      b.box('body', -6, 6, 30, 31, -4, 6, 0xc94f45);
      for (let i = 0; i < 5; i++) b.box('body', -5 + i, 5 - i, 30 - i, 31 - i, 5, 6, 0xf3ead8);
      b.box('body', -1, 2, 15, 18, 4, 6, Y);
    },
  },
  {
    id: 2, name: 'Fred', color: '#2fae6a', description: 'Barba ruiva, camisa verde e headset.',
    build(b) {
      const O = 0xe8782a, OD = 0xc75f1a, D = 0x2a2f3d;
      humanoid(b, { skin: 0xf4cba2, shirt: 0x2fae6a, shirtDark: 0x23874f, pants: 0xa88a62, belt: 0x4a2e1c, shoe: 0x6b3e22, sole: 0xf2f2f2 });
      b.box('head', -11, 11, 48, 53, -9, 10, O); b.box('head', -11, 11, 36, 53, -9, -6, O); b.sym('head', 9, 11, 33, 50, -9, 9, O);
      b.box('head', -2, 9, 53, 55, -6, 9, O);
      b.box('head', -10, 10, 32, 37, 5, 10, O); b.box('head', -8, 8, 30, 32, 3, 9, O);
      b.box('head', -3, 3, 37, 38, 9, 10, WHITE); b.box('head', -5, 5, 38, 39, 9, 10, OD); b.box('head', -3, 3, 39, 40, 9, 10, OD);
      b.box('head', -1, 1, 40, 42, 9, 10, 0xe0a880);
      eyes(b, 42, 0x241c30, WHITE);
      b.sym('head', 2, 7, 47, 48, 8, 9, OD);
      b.box('head', -12, 12, 55, 57, -3, 1, D); b.sym('head', 11, 12, 40, 57, -3, 1, D); b.sym('head', 11, 14, 39, 46, -4, 2, D);
      b.box('head', 13, 14, 37, 39, 1, 11, D); b.box('head', 5, 14, 37, 38, 10, 11, D); b.box('head', 3, 6, 36, 39, 10, 12, 0x15161c);
      for (let i = 0; i < 4; i++) { b.box('body', 1 + i, 5, 30 - i, 31 - i, 5, 6, 0xcfeedd); b.box('body', -5, -1 - i, 30 - i, 31 - i, 5, 6, 0xcfeedd); }
      for (const y of [19, 22, 25]) b.box('body', -1, 1, y, y + 1, 5, 6, WHITE);
      b.box('body', -1, 2, 15, 18, 4, 6, 0xd8dde6);
    },
  },
  {
    id: 3, name: 'Bip', color: '#7b52d9', description: 'Robô com visor de tela e antena rosa.',
    build(b) {
      const W = 0xeceef3, P = 0x7b52d9, C = 0x3fe3e3, G = 0x4a4f5e, Dk = 0x1b1a33, PK = 0xf05aa0;
      humanoid(b, { noHead: true, skin: G, neck: G, shirt: W, shirtDark: G, pants: 0xdfe2ea, belt: 0xc4c8d2, shoe: P, sole: G, hand: P });
      b.box('head', -11, 11, 35, 51, -7, 8, W); b.box('head', -9, 9, 33, 53, -7, 8, W); b.box('head', -9, 9, 35, 51, -9, 10, W);
      b.box('head', -7, 7, 37, 48, 9, 10, Dk);
      b.sym('head', 2, 5, 42, 46, 9, 10, C); b.box('head', -5, -4, 45, 46, 9, 10, WHITE); b.box('head', 2, 3, 45, 46, 9, 10, WHITE);
      b.box('head', -3, 3, 39, 40, 9, 10, C); b.sym('head', 3, 4, 40, 41, 9, 10, C);
      b.sym('head', 11, 12, 38, 46, -3, 4, P); b.sym('head', 12, 13, 39, 45, -2, 3, C);
      b.box('head', -1, 1, 53, 57, -1, 1, G); b.box('head', -4, 4, 53, 54, -3, 3, P);
      b.box('head', -2, 2, 57, 61, -2, 2, PK); b.box('head', -3, 3, 58, 60, -1, 1, PK); b.box('head', -1, 1, 58, 60, -3, 3, PK);
      b.box('body', -7, 7, 30, 31, -4, 5, G);
      b.box('body', -5, 5, 21, 28, 5, 6, P); b.box('body', -2, 2, 22, 26, 5, 6, C);
      b.box('armL', -15, -9, 27, 32, -4, 5, P); b.box('armR', 9, 15, 27, 32, -4, 5, P);
    },
  },
  {
    id: 4, name: 'Miau', color: '#e9952f', description: 'Gato astronauta com capacete de vidro.',
    build(b) {
      const Or = 0xe9952f, OD = 0xc76a1a;
      humanoid(b, { skin: Or, shirt: 0xeceef3, shirtDark: 0xb9c0cf, pants: 0xeceef3, belt: 0x8a94ab, shoe: 0x8a94ab, sole: 0x5f6880, hand: 0xd3d8e2 });
      b.box('head', -2, -1, 46, 51, 8, 9, OD); b.box('head', 1, 2, 46, 51, 8, 9, OD);
      b.box('head', -4, -3, 50, 51, -8, 9, OD); b.box('head', 3, 4, 50, 51, -8, 9, OD);
      b.sym('head', 9, 10, 42, 43, -6, 7, OD); b.sym('head', 9, 10, 45, 46, -6, 7, OD);
      b.sym('head', 4, 9, 51, 54, -2, 3, Or); b.sym('head', 5, 8, 54, 56, -1, 2, Or); b.sym('head', 6, 7, 56, 57, 0, 1, Or);
      b.sym('head', 5, 8, 51, 54, 2, 3, 0xf28aa8);
      b.sym('head', 3, 7, 40, 45, 8, 9, 0x2e6a35); b.sym('head', 4, 6, 40, 45, 8, 9, 0x111111); b.sym('head', 5, 6, 44, 45, 8, 9, WHITE);
      b.box('head', -3, 3, 36, 39, 9, 10, 0xf6e6cf); b.box('head', -1, 1, 38, 40, 10, 11, 0xe86a8a); b.box('head', -1, 1, 36, 37, 10, 11, 0x6b2b22);
      b.sym('head', 10, 15, 38, 39, 7, 8, WHITE); b.sym('head', 10, 14, 36, 37, 7, 8, WHITE);
      for (let x = -19; x < 19; x++) for (let y = 34; y < 63; y++) {
        const d = Math.hypot(x + 0.5, y + 0.5 - 44);
        if (Math.abs(d - 17.5) < 0.85) { b.vox('head', x, y, -1, 0x93dde9); b.vox('head', x, y, 0, 0x93dde9); }
      }
      b.box('body', -9, 9, 30, 32, -6, 7, 0x9aa3b8);
      b.box('body', -5, 5, 22, 27, 5, 6, 0x8a94ab);
      b.box('body', -4, -2, 23, 25, 6, 7, 0xe84a4a); b.box('body', -1, 1, 23, 25, 6, 7, 0xf2c83a); b.box('body', 2, 4, 23, 25, 6, 7, 0x3fc0f0);
      for (let i = 0; i < 26; i++) {
        const x = 7 + Math.round(Math.sin(i * 0.2) * 2) + (i > 18 ? Math.round((i - 18) * 0.7) : 0);
        const y = 15 + i, z = -7 - Math.round(Math.min(i, 8) * 0.5);
        b.box('tail', x - 1, x + 2, y, y + 1, z - 1, z + 2, i % 6 < 2 ? OD : Or);
      }
    },
  },
  {
    id: 5, name: 'Dona Zuzu', color: '#8e5bb5', description: 'Vovó de coque branco, óculos redondos e cardigã roxo.',
    build(b) {
      const HW = 0xeeeeee, HS = 0xcfcfd6, P = 0x8e5bb5, G = 0xc8a040;
      humanoid(b, { skin: 0xf0c8a8, shirt: P, shirtDark: 0x6e4396, pants: 0x5a5f7a, belt: 0x6e4396, shoe: 0x4a3328, sole: 0xe8e2d8 });
      b.box('head', -11, 11, 47, 53, -9, 9, HW); b.box('head', -11, 11, 36, 53, -9, -6, HW); b.sym('head', 9, 11, 38, 50, -9, 4, HW);
      b.box('head', -8, 0, 46, 48, 8, 9, HS); b.box('head', 0, 8, 47, 48, 8, 9, HS);
      b.box('head', -5, 5, 53, 58, -6, 1, HW); b.box('head', -4, 4, 58, 60, -5, 0, HW); b.box('head', -5, 5, 53, 54, -6, 1, 0xb07ad6);
      eyes(b, 40, 0x3a2a30, WHITE);
      for (const cx of [-5, 4]) { b.frame('head', cx - 3, cx + 4, 39, 46, 9, G); }
      b.box('head', -2, 2, 43, 44, 9, 10, G);
      b.box('head', -1, 1, 38, 40, 9, 10, 0xdca88a);
      b.box('head', -3, 3, 35, 36, 8, 9, 0xa0404a); b.sym('head', 3, 4, 36, 37, 8, 9, 0xa0404a);
      b.sym('head', 6, 9, 37, 38, 8, 9, 0xf0a0a0);
      b.sym('head', 5, 6, 47, 48, 8, 9, 0xd8b8a0);
      b.box('body', -3, 3, 18, 31, 5, 6, 0xf3ead8);
      for (const y of [20, 24, 28]) { b.box('body', -4, -3, y, y + 1, 5, 6, 0xf2c83a); b.box('body', 3, 4, y, y + 1, 5, 6, 0xf2c83a); }
      b.box('body', -10, 10, 18, 20, -5, 6, 0x6e4396);
    },
  },
  {
    id: 6, name: 'Kiko', color: '#ff7b2e', description: 'Skatista de boné virado e camiseta listrada.',
    build(b) {
      const CAP = 0xff7b2e, H = 0x3a2a20, R = 0xe24a4a, SK = 0xd9a27a;
      humanoid(b, { skin: SK, shirt: WHITE, shirtDark: R, pants: 0x4a78b5, belt: 0x2f4f80, shoe: 0x222833, sole: 0xf2f2f2, cuff: SK });
      for (let y = 18; y < 31; y += 3) { b.box('body', -10, 10, y, y + 1, -5, 6, R); b.box('armL', -14, -10, y, y + 1, -3, 4, R); b.box('armR', 10, 14, y, y + 1, -3, 4, R); }
      b.box('armL', -14, -10, 20, 25, -3, 4, SK); b.box('armR', 10, 14, 20, 25, -3, 4, SK);
      b.box('head', -11, 11, 49, 54, -9, 9, CAP); b.box('head', -7, 7, 50, 52, -14, -9, CAP); b.box('head', -1, 1, 54, 55, -1, 1, 0xd65f1a);
      b.box('head', -3, 3, 49, 51, 8, 9, 0xd65f1a);
      b.sym('head', 9, 11, 40, 49, -9, 4, H); b.box('head', -11, 11, 38, 49, -9, -6, H); b.box('head', -9, 9, 47, 49, 8, 9, H);
      eyes(b, 40, 0x241c30, WHITE);
      b.sym('head', 2, 7, 45, 46, 8, 9, H);
      b.box('head', -1, 1, 38, 40, 9, 10, 0xc48a62);
      b.box('head', -4, 4, 35, 36, 8, 9, 0x7a2430); b.box('head', -3, 3, 34, 35, 8, 9, WHITE);
      b.box('legL', -8, -1, 10, 12, -3, 4, 0x3a62a0); b.box('legR', 1, 8, 10, 12, -3, 4, 0x3a62a0);
    },
  },
  {
    id: 7, name: 'Chef Bento', color: '#e24a4a', description: 'Chapéu de cozinheiro alto e avental.',
    build(b) {
      const W = 0xf6f6f6, K = 0x2a2a2a, M = 0x3a2a20;
      humanoid(b, { skin: 0xe8b48c, shirt: W, shirtDark: 0xdadada, pants: K, belt: K, shoe: 0x1a1a1a, sole: 0x555555 });
      b.box('head', -10, 10, 51, 54, -8, 9, W); b.box('head', -11, 11, 54, 63, -9, 10, W); b.box('head', -12, 12, 58, 62, -10, 11, W);
      b.box('head', -10, 10, 51, 52, -8, 9, 0xdedede);
      b.sym('head', 9, 11, 38, 51, -9, 3, M); b.box('head', -10, 10, 38, 51, -9, -6, M);
      eyes(b, 41, 0x241c30, WHITE);
      b.sym('head', 2, 7, 46, 47, 8, 9, M);
      b.box('head', -1, 1, 39, 41, 9, 10, 0xd29a74);
      b.box('head', -6, 6, 37, 39, 9, 10, M); b.sym('head', 6, 8, 38, 40, 9, 10, M);
      b.box('head', -2, 2, 35, 36, 8, 9, 0x8a2430);
      b.box('body', -6, 6, 29, 31, -5, 7, 0xe24a4a); b.box('body', -2, 2, 26, 29, 6, 7, 0xe24a4a);
      for (const y of [20, 23]) { b.box('body', -5, -4, y, y + 1, 5, 6, K); b.box('body', 4, 5, y, y + 1, 5, 6, K); }
      b.box('body', -8, 8, 15, 26, 6, 7, 0xdfe4ea); b.box('body', -8, 8, 25, 26, -5, 7, 0xdfe4ea);
      b.box('legL', -8, -1, 8, 16, 4, 5, 0xdfe4ea); b.box('legR', 1, 8, 8, 16, 4, 5, 0xdfe4ea);
    },
  },
  {
    id: 8, name: 'Luna', color: '#7a9a4a', description: 'Escoteira com lenço no pescoço e chapéu de explorador.',
    build(b) {
      const HA = 0x1f1a1a, KH = 0xc9a86b, KD = 0x8a6a3a, SK = 0xc98a62, R = 0xe24a4a;
      humanoid(b, { skin: SK, shirt: 0x7a9a4a, shirtDark: 0x5c7a34, pants: 0x6b5a3e, belt: 0x4a3a22, shoe: 0x6b3e22, sole: 0x3a2a1a });
      b.box('legL', -8, -1, 5, 12, -3, 4, SK); b.box('legR', 1, 8, 5, 12, -3, 4, SK);
      b.box('legL', -8, -1, 5, 9, -3, 4, 0xf2f2f2); b.box('legR', 1, 8, 5, 9, -3, 4, 0xf2f2f2);
      b.box('head', -11, 11, 46, 52, -9, 9, HA); b.box('head', -11, 11, 36, 52, -9, -6, HA); b.sym('head', 9, 11, 38, 50, -9, 3, HA);
      b.sym('head', 9, 12, 26, 38, -6, -3, HA); b.sym('head', 9, 12, 24, 26, -6, -3, R);
      b.box('head', -13, 13, 51, 53, -11, 11, KH); b.box('head', -9, 9, 53, 57, -8, 8, KH); b.box('head', -9, 9, 53, 54, -8, 8, KD);
      b.box('head', -2, 2, 56, 57, -8, 8, KD);
      eyes(b, 40, 0x241c30, WHITE);
      b.sym('head', 2, 7, 45, 46, 8, 9, HA);
      b.box('head', -1, 1, 38, 40, 9, 10, 0xb0744e);
      b.box('head', -3, 3, 35, 36, 8, 9, 0xa0303a); b.sym('head', 3, 4, 36, 37, 8, 9, 0xa0303a);
      b.sym('head', 6, 8, 37, 38, 8, 9, 0xd88070);
      for (let i = 0; i < 6; i++) b.box('body', -6 + i, 6 - i, 30 - i, 31 - i, 5, 7, R);
      b.box('body', -1, 1, 25, 27, 6, 8, 0xf2c83a);
      b.box('body', -7, -3, 21, 25, 5, 6, 0x5c7a34); b.box('body', 3, 7, 21, 25, 5, 6, 0x5c7a34);
    },
  },
  {
    id: 9, name: 'Rex', color: '#5cbf4a', description: 'Dinossauro verde de camiseta.',
    build(b) {
      const G = 0x5cbf4a, GD = 0x3d8f33, OR = 0xf2a23a, Y = 0xf2c83a;
      humanoid(b, { noHead: true, skin: G, neck: G, shirt: Y, shirtDark: 0xd9a520, pants: G, belt: G, shoe: GD, sole: WHITE, cuff: G, hand: G });
      b.box('head', -10, 10, 33, 50, -8, 8, G); b.box('head', -9, 9, 33, 42, 8, 15, G); b.box('head', -9, 9, 42, 44, 8, 13, G);
      b.box('head', -9, 9, 33, 36, 8, 15, 0xa8e08a);
      for (let x = -8; x < 9; x += 3) b.box('head', x, x + 1, 36, 37, 14, 15, WHITE);
      b.sym('head', 3, 4, 40, 41, 14, 15, GD);
      b.sym('head', 4, 8, 43, 47, 7, 8, WHITE); b.sym('head', 5, 7, 43, 46, 7, 8, 0x111111); b.sym('head', 5, 6, 45, 46, 7, 8, WHITE);
      b.sym('head', 3, 8, 47, 48, 6, 9, GD);
      for (let i = 0; i < 4; i++) b.box('head', -1, 1, 50 - i * 4, 53 - i * 4, -10 - Math.min(i, 1), -8, OR);
      for (let i = 0; i < 4; i++) b.box('body', -1, 1, 28 - i * 4, 31 - i * 4, -8, -5, OR);
      for (let i = 0; i < 18; i++) {
        const r = i < 6 ? 3 : i < 12 ? 2 : 1;
        const y = 16 - Math.round(i * 0.5), z = -6 - i;
        b.box('tail', -r, r, Math.max(1, y - r), y + r, z - 1, z + 1, G);
        if (i % 4 === 1) b.box('tail', -1, 1, y + r, y + r + 2, z - 1, z + 1, OR);
      }
      b.box('body', -6, 6, 24, 28, 5, 6, 0xe24a4a); b.box('body', -4, 4, 25, 27, 5, 6, WHITE);
      for (const p of ['legL', 'legR'] as const) {
        const xa = p === 'legL' ? -9 : 1;
        b.box(p, xa, xa + 8, 0, 2, -4, 6, GD); b.box(p, xa + 1, xa + 2, 0, 2, 6, 7, WHITE); b.box(p, xa + 4, xa + 5, 0, 2, 6, 7, WHITE); b.box(p, xa + 6, xa + 7, 0, 2, 6, 7, WHITE);
      }
    },
  },
];

/** Toga azul-lua dos jurados (GDD seção 9), por cima do personagem. */
export const TOGA_COLOR = 0x5da9ff;

export function applyToga(b: VoxelBuilder): void {
  const T = TOGA_COLOR, TD = 0x3f86d6, W = 0xf3f6fb;
  b.box('body', -11, 11, 8, 31, -7, -5, T); // costas
  b.box('body', -11, -4, 8, 31, -7, 7, T); // lado esquerdo
  b.box('body', 4, 11, 8, 31, -7, 7, T); // lado direito
  b.box('body', -11, 11, 8, 9, -7, 7, TD); // barra
  b.paint('body', -4, 4, 8, 9, -7, 7, TD);
  b.box('body', -5, -3, 22, 31, 6, 8, W); // lapelas
  b.box('body', 3, 5, 22, 31, 6, 8, W);
  b.box('armL', -15, -9, 20, 32, -4, 5, T);
  b.box('armR', 9, 15, 20, 32, -4, 5, T);
  b.box('armL', -15, -9, 20, 21, -4, 5, TD);
  b.box('armR', 9, 15, 20, 21, -4, 5, TD);
}

export function buildCharacter(def: CharacterDef, toga: boolean): VoxelBuilder {
  const b = new VoxelBuilder();
  def.build(b);
  if (toga) applyToga(b);
  return b;
}
