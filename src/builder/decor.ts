/* Nursery-wall stickers on the baseplate (balloon, plane, clouds, bunting), in the spirit of
 * the product photos. Drawn on canvases at runtime and laid flat on the plate in the empty
 * bands above and below the name, so they never sit under or over a letter. Kept out of
 * the order image (see BuilderPreview.capture). */
import * as THREE from 'three';

type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;
interface Sticker { w: number; h: number; draw: Draw }

const OUTLINE = '#ffffff';

/** A path filled and given a thick white die-cut border with a soft drop shadow. */
function cutout(g: CanvasRenderingContext2D, path: Path2D, fill: string | CanvasGradient, border = 14): void {
  g.save();
  g.shadowColor = 'rgba(30,50,70,.28)';
  g.shadowBlur = 10;
  g.shadowOffsetX = 3;
  g.shadowOffsetY = 5;
  g.lineJoin = 'round';
  g.lineWidth = border * 2;
  g.strokeStyle = OUTLINE;
  g.stroke(path);
  g.restore();
  g.fillStyle = fill;
  g.fill(path);
}

function cloudPath(cx: number, cy: number, s: number): Path2D {
  const p = new Path2D();
  const puffs: [number, number, number][] = [[-0.55, 0.12, 0.3], [-0.22, -0.12, 0.38], [0.2, -0.2, 0.42], [0.55, 0.05, 0.32], [0.05, 0.14, 0.36]];
  for (const [x, y, r] of puffs) { p.moveTo(cx + (x + r) * s, cy + y * s); p.arc(cx + x * s, cy + y * s, r * s, 0, Math.PI * 2); }
  p.rect(cx - 0.55 * s, cy + 0.05 * s, 1.1 * s, 0.37 * s);
  return p;
}

const cloud: Sticker = {
  w: 1.7, h: 1,
  draw(g, w, h) {
    const s = w * 0.52;
    const path = cloudPath(w / 2, h * 0.5, s);
    // Merge the puffs into one silhouette before the border, so inner arcs don't show
    const m = document.createElement('canvas'); m.width = w; m.height = h;
    const mg = m.getContext('2d')!;
    mg.fillStyle = '#000'; mg.fill(path);
    g.save();
    g.shadowColor = 'rgba(30,50,70,.25)'; g.shadowBlur = 10; g.shadowOffsetX = 3; g.shadowOffsetY = 5;
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) g.drawImage(m, Math.cos(a) * 13, Math.sin(a) * 13);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = OUTLINE; g.fillRect(0, 0, w, h);
    g.restore();
    const grad = g.createLinearGradient(0, h * 0.15, 0, h * 0.9);
    grad.addColorStop(0, '#bfe3fb'); grad.addColorStop(1, '#7cc0ec');
    g.fillStyle = grad; g.fill(path);
    // Crayon-ish speckle
    g.save(); g.clip(path);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(255,255,255,${0.15 + Math.random() * 0.25})`;
      g.fillRect(Math.random() * w, Math.random() * h, 3, 2);
    }
    g.restore();
  },
};

const balloon: Sticker = {
  w: 0.8, h: 1,
  draw(g, w, h) {
    const cx = w / 2, r = w * 0.36, cy = h * 0.36;
    const env = new Path2D();
    env.moveTo(cx, cy + r * 1.35);
    env.bezierCurveTo(cx - r * 0.6, cy + r * 1.05, cx - r * 1.05, cy + r * 0.6, cx - r, cy);
    env.arc(cx, cy, r, Math.PI, 0);
    env.bezierCurveTo(cx + r * 1.05, cy + r * 0.6, cx + r * 0.6, cy + r * 1.05, cx, cy + r * 1.35);
    const basket = new Path2D();
    basket.roundRect(cx - r * 0.28, h * 0.82, r * 0.56, r * 0.42, 6);
    const whole = new Path2D();
    whole.addPath(env); whole.addPath(basket);
    whole.rect(cx - r * 0.3, cy + r * 1.3, r * 0.6, h * 0.82 - (cy + r * 1.3));
    cutout(g, whole, 'rgba(255,255,255,1)');
    // Stripes, clipped to the envelope
    g.save(); g.clip(env);
    const stripes = ['#e63b3b', '#ffd23f', '#3dbb5c', '#2f7fd8', '#ffd23f', '#e63b3b'];
    const sw = (r * 2) / stripes.length;
    stripes.forEach((c, i) => { g.fillStyle = c; g.fillRect(cx - r + i * sw, 0, sw + 1, h); });
    const shade = g.createRadialGradient(cx - r * 0.4, cy - r * 0.4, r * 0.1, cx, cy, r * 1.5);
    shade.addColorStop(0, 'rgba(255,255,255,.35)'); shade.addColorStop(1, 'rgba(0,0,0,.18)');
    g.fillStyle = shade; g.fillRect(0, 0, w, h);
    g.restore();
    g.strokeStyle = '#6b4a2b'; g.lineWidth = 4;
    for (const dx of [-0.22, 0.22]) { g.beginPath(); g.moveTo(cx + dx * r, cy + r * 1.28); g.lineTo(cx + dx * r * 1.1, h * 0.83); g.stroke(); }
    g.fillStyle = '#a8703f'; g.fill(basket);
    g.strokeStyle = '#7a4e28'; g.lineWidth = 3; g.stroke(basket);
  },
};

const plane: Sticker = {
  w: 1.6, h: 1,
  draw(g, w, h) {
    const u = w / 16; // drawing unit
    const body = new Path2D();
    body.ellipse(w * 0.5, h * 0.52, u * 5.2, u * 1.7, 0, 0, Math.PI * 2);
    const tail = new Path2D();
    tail.moveTo(w * 0.5 - u * 4.2, h * 0.5);
    tail.lineTo(w * 0.5 - u * 6.6, h * 0.14);
    tail.lineTo(w * 0.5 - u * 5.4, h * 0.13);
    tail.lineTo(w * 0.5 - u * 2.6, h * 0.45);
    tail.closePath();
    const wingTop = new Path2D();
    wingTop.roundRect(w * 0.5 - u * 0.4, h * 0.08, u * 2.2, h * 0.42, u);
    const wingLow = new Path2D();
    wingLow.roundRect(w * 0.5 - u * 0.8, h * 0.55, u * 2.4, h * 0.4, u);
    const prop = new Path2D();
    prop.ellipse(w * 0.5 + u * 5.6, h * 0.52, u * 0.45, u * 2.6, 0, 0, Math.PI * 2);
    const whole = new Path2D();
    [body, tail, wingTop, wingLow, prop].forEach((p) => whole.addPath(p));
    cutout(g, whole, '#ffffff');
    const stripe = (p: Path2D) => {
      g.save(); g.clip(p);
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#e63b3b';
      for (let y = 0; y < h; y += u * 1.2) g.fillRect(0, y, w, u * 0.6);
      g.restore();
      g.strokeStyle = '#b52a2a'; g.lineWidth = 3; g.stroke(p);
    };
    stripe(wingLow);
    g.fillStyle = '#e63b3b'; g.fill(tail);
    const yel = g.createLinearGradient(0, h * 0.35, 0, h * 0.7);
    yel.addColorStop(0, '#ffe066'); yel.addColorStop(1, '#f5b72a');
    g.fillStyle = yel; g.fill(body);
    g.strokeStyle = '#c98a12'; g.lineWidth = 3; g.stroke(body);
    stripe(wingTop);
    for (let i = 0; i < 3; i++) {
      g.beginPath(); g.arc(w * 0.5 - u * 2.6 + i * u * 1.5, h * 0.5, u * 0.5, 0, Math.PI * 2);
      g.fillStyle = '#7cc8f2'; g.fill(); g.strokeStyle = '#2f7fd8'; g.lineWidth = 3; g.stroke();
    }
    g.fillStyle = '#8b5a2b'; g.fill(prop);
    g.beginPath(); g.arc(w * 0.5 + u * 5.2, h * 0.52, u * 0.5, 0, Math.PI * 2); g.fillStyle = '#e63b3b'; g.fill();
  },
};

const bunting: Sticker = {
  w: 2.6, h: 1,
  draw(g, w, h) {
    const colours = ['#e63b3b', '#ffd23f', '#2f7fd8', '#3dbb5c', '#ff8a3d', '#8e5bd8'];
    const n = colours.length, x0 = w * 0.04, x1 = w * 0.96;
    const sag = (x: number) => h * 0.1 + Math.sin(((x - x0) / (x1 - x0)) * Math.PI) * h * 0.14;
    const flags: Path2D[] = [];
    const whole = new Path2D();
    for (let i = 0; i < n; i++) {
      const a = x0 + ((i + 0.12) / n) * (x1 - x0), b = x0 + ((i + 0.88) / n) * (x1 - x0), m = (a + b) / 2;
      const f = new Path2D();
      f.moveTo(a, sag(a)); f.lineTo(b, sag(b)); f.lineTo(m, sag(m) + h * 0.62); f.closePath();
      flags.push(f); whole.addPath(f);
    }
    const line = new Path2D();
    line.moveTo(x0, sag(x0));
    for (let x = x0; x <= x1; x += 8) line.lineTo(x, sag(x));
    g.save(); g.lineWidth = 34; g.strokeStyle = OUTLINE; g.lineJoin = 'round'; g.lineCap = 'round';
    g.shadowColor = 'rgba(30,50,70,.25)'; g.shadowBlur = 10; g.shadowOffsetX = 3; g.shadowOffsetY = 5;
    g.stroke(whole); g.stroke(line); g.restore();
    flags.forEach((f, i) => { g.fillStyle = colours[i]; g.fill(f); });
    g.fillStyle = OUTLINE; g.fill(whole); // flatten the inner joins…
    flags.forEach((f, i) => { g.fillStyle = colours[i]; g.fill(f); }); // …then repaint
    g.strokeStyle = '#5b4636'; g.lineWidth = 4; g.stroke(line);
  },
};

const sun: Sticker = {
  w: 1, h: 1,
  draw(g, w, h) {
    const cx = w / 2, cy = h / 2, r = w * 0.24;
    const rays = new Path2D();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, b = a + Math.PI / 12;
      rays.moveTo(cx + Math.cos(a - 0.12) * r * 1.15, cy + Math.sin(a - 0.12) * r * 1.15);
      rays.lineTo(cx + Math.cos(b - Math.PI / 12) * r * 1.75, cy + Math.sin(b - Math.PI / 12) * r * 1.75);
      rays.lineTo(cx + Math.cos(a + 0.12) * r * 1.15, cy + Math.sin(a + 0.12) * r * 1.15);
      rays.closePath();
    }
    const disc = new Path2D(); disc.arc(cx, cy, r * 1.18, 0, Math.PI * 2);
    const whole = new Path2D(); whole.addPath(rays); whole.addPath(disc);
    cutout(g, whole, '#ffb92e');
    const grad = g.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
    grad.addColorStop(0, '#fff1a6'); grad.addColorStop(1, '#ffc93c');
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = grad; g.fill();
  },
};

function texture(st: Sticker, renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const PX = 320; // per unit of height
  const c = document.createElement('canvas');
  c.width = Math.round(st.w * PX); c.height = PX;
  st.draw(c.getContext('2d')!, c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}

/** Where each sticker sits: band above/below the name, u across the frame (-1…1), height as a share of the band, a small tilt. */
const LAYOUT: { st: Sticker; band: -1 | 1; u: number; k: number; tilt: number }[] = [
  { st: bunting, band: -1, u: -0.68, k: 0.95, tilt: -0.04 }, // top-left: the view buttons sit top-right
  { st: sun, band: -1, u: -0.1, k: 0.75, tilt: 0 },
  { st: cloud, band: -1, u: 0.75, k: 0.6, tilt: 0 },
  { st: balloon, band: 1, u: -0.8, k: 1, tilt: -0.08 },
  { st: cloud, band: 1, u: -0.35, k: 0.6, tilt: 0 },
  { st: plane, band: 1, u: 0.3, k: 0.85, tilt: 0.1 },
  { st: cloud, band: 1, u: 0.8, k: 0.55, tilt: 0 },
];

export class Decor {
  readonly group = new THREE.Group();
  private items: { mesh: THREE.Mesh; spec: (typeof LAYOUT)[number] }[] = [];

  constructor(renderer: THREE.WebGLRenderer) {
    const cache = new Map<Sticker, THREE.CanvasTexture>();
    for (const spec of LAYOUT) {
      if (!cache.has(spec.st)) cache.set(spec.st, texture(spec.st, renderer));
      const mat = new THREE.MeshStandardMaterial({
        map: cache.get(spec.st)!, transparent: true, alphaTest: 0.02, roughness: 0.6, metalness: 0,
        depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(spec.st.w, spec.st.h), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = -1.6; // just above the plate (−2), under the letters (0)
      mesh.receiveShadow = true;
      mesh.renderOrder = -1;
      this.items.push({ mesh, spec });
      this.group.add(mesh);
    }
  }

  /**
   * Fit the stickers into the plate around a name `width` × `height` mm (centred on the
   * origin), for a top-down frame of `aspect` that fits the name with `margin`.
   */
  layout(width: number, height: number, aspect: number, margin: number): void {
    const halfH = Math.max((height * margin) / 2, (width * margin) / (2 * aspect)); // visible half-height
    const halfW = halfH * aspect;
    const gap = halfH - height / 2; // empty band above/below the name
    const band = THREE.MathUtils.clamp(gap * 0.82, height * 0.45, height * 1.1);
    for (const { mesh, spec } of this.items) {
      const hgt = band * spec.k;
      let wid = hgt * spec.st.w;
      const maxW = halfW * 0.55;
      const s = wid > maxW ? maxW / wid : 1;
      wid *= s;
      mesh.scale.set(hgt * s, hgt * s, 1);
      // Centre of the band, pushed out if the band is thinner than the sticker
      const z = height / 2 + Math.max(gap, band) / 2 + 4;
      const x = THREE.MathUtils.clamp(spec.u * halfW, -halfW + wid * 0.35, halfW - wid * 0.35);
      mesh.position.set(x, -1.6, spec.band * z);
      mesh.rotation.z = spec.tilt;
    }
  }

  dispose(): void {
    const maps = new Set<THREE.Texture>();
    for (const { mesh } of this.items) {
      const m = mesh.material as THREE.MeshStandardMaterial;
      if (m.map) maps.add(m.map);
      m.dispose();
      mesh.geometry.dispose();
    }
    maps.forEach((t) => t.dispose());
  }
}
