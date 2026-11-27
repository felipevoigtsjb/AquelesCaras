import * as THREE from 'three';

/** Tamanho de um voxel em metros. O personagem tem cerca de 52 voxels (~1 m, estilo chibi). */
export const VOXEL = 0.02;

export type Part = 'body' | 'head' | 'legL' | 'legR' | 'armL' | 'armR' | 'tail';

/** Pontos de articulação (em voxels) de cada parte do corpo. */
const PIVOTS: Record<Part, [number, number, number]> = {
  body: [0, 0, 0],
  head: [0, 31, 0],
  legL: [-4.5, 16, 0],
  legR: [4.5, 16, 0],
  armL: [-12, 30, 0],
  armR: [12, 30, 0],
  tail: [7, 17, -5],
};

export class VoxelBuilder {
  readonly parts = new Map<Part, Map<string, number>>();

  box(p: Part, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: number): void {
    let m = this.parts.get(p);
    if (!m) this.parts.set(p, (m = new Map()));
    for (let x = x0; x < x1; x++)
      for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) m.set(`${x},${y},${z}`, c);
  }

  /** Desenha a caixa e o espelho dela no eixo X. */
  sym(p: Part, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: number): void {
    this.box(p, x0, x1, y0, y1, z0, z1, c);
    this.box(p, -x1, -x0, y0, y1, z0, z1, c);
  }

  vox(p: Part, x: number, y: number, z: number, c: number): void {
    this.box(p, x, x + 1, y, y + 1, z, z + 1, c);
  }

  frame(p: Part, x0: number, x1: number, y0: number, y1: number, z: number, c: number): void {
    this.box(p, x0, x1, y0, y0 + 1, z, z + 1, c);
    this.box(p, x0, x1, y1 - 1, y1, z, z + 1, c);
    this.box(p, x0, x0 + 1, y0, y1, z, z + 1, c);
    this.box(p, x1 - 1, x1, y0, y1, z, z + 1, c);
  }

  /** Repinta só os voxels que já existem dentro da caixa. */
  paint(p: Part, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: number): void {
    const m = this.parts.get(p);
    if (!m) return;
    for (let x = x0; x < x1; x++)
      for (let y = y0; y < y1; y++)
        for (let z = z0; z < z1; z++) {
          const k = `${x},${y},${z}`;
          if (m.has(k)) m.set(k, c);
        }
  }
}

export interface Rig {
  root: THREE.Group;
  parts: Partial<Record<Part, THREE.Group>>;
}

let sharedGeo: THREE.BoxGeometry | null = null;
let sharedMat: THREE.MeshLambertMaterial | null = null;

function voxelMaterial(): THREE.MeshLambertMaterial {
  if (sharedMat) return sharedMat;
  // Textura com borda sutil para cada face parecer um bloco.
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const g = c.getContext('2d')!;
  g.fillStyle = '#d0d0d0';
  g.fillRect(0, 0, 16, 16);
  g.fillStyle = '#ffffff';
  g.fillRect(1, 1, 14, 14);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  sharedMat = new THREE.MeshLambertMaterial({ map: tex });
  return sharedMat;
}

/** Converte o modelo em malhas instanciadas, uma por parte do corpo, removendo voxels internos. */
export function buildRig(b: VoxelBuilder): Rig {
  sharedGeo ??= new THREE.BoxGeometry(VOXEL, VOXEL, VOXEL);
  const mat = voxelMaterial();
  const root = new THREE.Group();
  const parts: Rig['parts'] = {};
  const mt = new THREE.Matrix4();
  const col = new THREE.Color();
  for (const [p, m] of b.parts) {
    const piv = PIVOTS[p];
    const list: [number, number, number, number][] = [];
    for (const [k, c] of m) {
      const [x, y, z] = k.split(',').map(Number);
      const hidden =
        m.has(`${x + 1},${y},${z}`) && m.has(`${x - 1},${y},${z}`) &&
        m.has(`${x},${y + 1},${z}`) && m.has(`${x},${y - 1},${z}`) &&
        m.has(`${x},${y},${z + 1}`) && m.has(`${x},${y},${z - 1}`);
      if (!hidden) list.push([x, y, z, c]);
    }
    const mesh = new THREE.InstancedMesh(sharedGeo, mat, list.length);
    list.forEach(([x, y, z, c], i) => {
      mt.makeTranslation((x + 0.5 - piv[0]) * VOXEL, (y + 0.5 - piv[1]) * VOXEL, (z + 0.5 - piv[2]) * VOXEL);
      mesh.setMatrixAt(i, mt);
      mesh.setColorAt(i, col.setHex(c));
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const g = new THREE.Group();
    g.position.set(piv[0] * VOXEL, piv[1] * VOXEL, piv[2] * VOXEL);
    g.add(mesh);
    root.add(g);
    parts[p] = g;
  }
  return { root, parts };
}

/** Gerador determinístico simples para detalhes como cachos de cabelo. */
export function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
