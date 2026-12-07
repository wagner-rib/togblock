/* A few small brick pieces on the baseplate (a mini star, a mini heart, a couple of loose
 * bricks), tucked into the free corners at real brick scale and snapped to the studs, so the
 * plate isn't bare without competing with the name. They sit in the empty plate above and
 * below the name, never under a letter, and are left out of the order image
 * (see BuilderPreview.capture). */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { COLOURS } from './themes';

const PITCH = 8;
const PLATE = 3.2;
const BRICK = 9.6;
const GAP = 0.1;           // per side, as moulded parts are 7.8mm per 8mm cell
const STUD_R = 2.4;
const STUD_H = 1.7;
const PLATE_Y = -2;        // the baseplate surface (scenes.ts)
const CLEAR = 16;          // min gap (mm) between a piece and the letters
const EDGE = 3;            // gap (mm) to the frame edge

const INK: Record<string, string> = {
  R: COLOURS.red.hex, O: '#F28C28', Y: COLOURS.yellow.hex, G: COLOURS.green.hex, L: '#8CC63F',
  B: COLOURS.blue.hex, S: COLOURS.sky_blue.hex, P: COLOURS.pink.hex, W: COLOURS.white.hex, N: '#8B5A2B',
};

// Rows run far → near (top of the screen in Top view → bottom); '.' leaves the plate bare
const PICTURES: Record<string, string[]> = {
  heart: [
    '.R.R.',
    'RRRRR',
    '.RRR.',
    '..R..',
  ],
  star: [
    '..Y..',
    'YYYYY',
    '.YYY.',
    'Y...Y',
  ],
};

/** A w×d-stud part `h` tall, base on y=0, centred on x/z. */
function part(w: number, d: number, h: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const body = new THREE.BoxGeometry(w * PITCH - 2 * GAP, h, d * PITCH - 2 * GAP);
  body.translate(0, h / 2, 0);
  parts.push(body);
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) {
    const stud = new THREE.CylinderGeometry(STUD_R, STUD_R, STUD_H, 18);
    stud.translate((i - (w - 1) / 2) * PITCH, h + STUD_H / 2, (j - (d - 1) / 2) * PITCH);
    parts.push(stud);
  }
  const g = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());
  return g;
}

/** Glossy moulded plastic, like the Decorative Dots pieces. */
const plastic = (hex: string) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.28, metalness: 0 });

interface Piece { group: THREE.Group; w: number; d: number }
interface Item extends Piece { band: -1 | 1; u: number; snap: boolean }

export class Decor {
  readonly group = new THREE.Group();
  private items: Item[] = [];
  private geos: THREE.BufferGeometry[] = [];
  private mats = new Map<string, THREE.MeshStandardMaterial>();

  constructor() {
    // Top band (far side): rainbow left, a cloud, star toward the right
    // Just a few small pieces tucked into the free corners (top-right holds the view buttons)
    this.add(this.picture('star'), -1, -1);
    this.add(this.picture('heart'), 1, -1);
    this.add(this.loose([[2, 2, 'S', -0.25, 0, 0], [1, 1, 'Y', 0.55, 24, -4]]), 1, 1, false);
  }

  private mat(code: string): THREE.MeshStandardMaterial {
    if (!this.mats.has(code)) this.mats.set(code, plastic(INK[code]));
    return this.mats.get(code)!;
  }

  private keep(g: THREE.BufferGeometry): THREE.BufferGeometry {
    this.geos.push(g);
    return g;
  }

  private mesh(g: THREE.BufferGeometry, code: string): THREE.Mesh {
    const m = new THREE.Mesh(g, this.mat(code));
    m.castShadow = m.receiveShadow = true;
    return m;
  }

  /** Pixel picture from 1×1 plates, one merged mesh per colour. */
  private picture(key: string): Piece {
    const rows = PICTURES[key];
    const cols = Math.max(...rows.map((r) => r.length));
    const unit = part(1, 1, PLATE);
    const byInk = new Map<string, THREE.BufferGeometry[]>();
    rows.forEach((row, r) => [...row].forEach((ch, c) => {
      if (!INK[ch]) return;
      const g = unit.clone().translate((c - (cols - 1) / 2) * PITCH, 0, (r - (rows.length - 1) / 2) * PITCH);
      if (!byInk.has(ch)) byInk.set(ch, []);
      byInk.get(ch)!.push(g);
    }));
    unit.dispose();
    const group = new THREE.Group();
    byInk.forEach((list, ch) => {
      group.add(this.mesh(this.keep(mergeGeometries(list)!), ch));
      list.forEach((g) => g.dispose());
    });
    return { group, w: cols, d: rows.length };
  }

  /** Loose bricks dropped on the plate: [w, d, colour, x in 2-stud steps, yaw°, z in mm]. */
  private loose(spec: [number, number, string, number, number, number][]): Piece {
    const group = new THREE.Group();
    for (const [w, d, code, x, yaw, z] of spec) {
      const m = this.mesh(this.keep(part(w, d, BRICK)), code);
      m.position.set(x * PITCH * 2, 0, z);
      m.rotation.y = THREE.MathUtils.degToRad(yaw);
      group.add(m);
    }
    return { group, w: 5, d: 4 };
  }

  private add(p: Piece, band: -1 | 1, u: number, snap = true): void {
    this.items.push({ ...p, band, u, snap });
    this.group.add(p.group);
  }

  /**
   * Lay the pieces out around a name `width` × `height` mm (centred on the origin), for a
   * top-down frame of `aspect` that fits the name with `margin`. `overhead`: the camera looks
   * straight down (Top view).
   */
  layout(width: number, height: number, aspect: number, margin: number, overhead = true): void {
    const halfH = Math.max((height * margin) / 2, (width * margin) / (2 * aspect));
    const halfW = halfH * aspect;
    const gap = halfH - height / 2; // plate showing above/below the name
    // Odd-sized pieces centre on a stud (4 mod 8), even ones between studs, as on the baseplate
    const snap = (v: number, n: number) => {
      const off = n % 2 ? PITCH / 2 : 0;
      return Math.round((v - off) / PITCH) * PITCH + off;
    };
    for (const it of this.items) {
      const w = it.w * PITCH, d = it.d * PITCH;
      // Out against the frame edge, but never closer than CLEAR to the letters (may run off-frame)
      const z = it.band * Math.max(halfH - d / 2 - EDGE, height / 2 + d / 2 + CLEAR);
      const x = THREE.MathUtils.clamp(it.u * halfW, -halfW + w / 2 + EDGE, halfW - w / 2 - EDGE);
      // From an angle the far side is behind the letters, so only show it from above
      it.group.visible = overhead || it.band === 1;
      it.group.position.set(it.snap ? snap(x, it.w) : x, PLATE_Y, it.snap ? snap(z, it.d) : z);
    }
  }

  dispose(): void {
    this.geos.forEach((g) => g.dispose());
    this.mats.forEach((m) => m.dispose());
  }
}
