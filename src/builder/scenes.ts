/* Surfaces the letters can sit on in the 3D preview. Textures are drawn on a canvas at
 * runtime (no image downloads) and tiled across a large plane that also catches the
 * letters' shadows; scene fog fades its far edge into the stage colour behind the canvas. */
import * as THREE from 'three';

export type SceneKind = 'plain' | 'wood' | 'baseplate';

export const SCENE_BACKDROP: Record<SceneKind, string> = {
  plain: '#a9c2c5',
  wood: '#e9dccb',
  baseplate: '#dfe6ec',
};

const PLANE_MM = 6000;

function woodTexture(): { canvas: HTMLCanvasElement; tileMm: number } {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d')!;
  const planks = 4;
  const h = c.height / planks;
  const tones = ['#d8b68e', '#cfa97f', '#dcbc96', '#d2ae86'];
  for (let p = 0; p < planks; p++) {
    const y0 = p * h;
    g.fillStyle = tones[p];
    g.fillRect(0, y0, c.width, h);
    // Grain: long wavy lines, a little darker than the plank
    for (let i = 0; i < 26; i++) {
      const y = y0 + 6 + Math.random() * (h - 12);
      const amp = 2 + Math.random() * 5;
      const freq = 0.004 + Math.random() * 0.01;
      const phase = Math.random() * Math.PI * 2;
      g.strokeStyle = `rgba(120,78,40,${0.05 + Math.random() * 0.1})`;
      g.lineWidth = 1 + Math.random() * 2;
      g.beginPath();
      for (let x = 0; x <= c.width; x += 16) g.lineTo(x, y + Math.sin(x * freq + phase) * amp);
      g.stroke();
    }
    // A knot now and then
    if (p % 2 === 0) {
      const kx = 150 + Math.random() * 700, ky = y0 + h / 2;
      const grad = g.createRadialGradient(kx, ky, 2, kx, ky, 22);
      grad.addColorStop(0, 'rgba(110,70,35,.45)');
      grad.addColorStop(1, 'rgba(110,70,35,0)');
      g.fillStyle = grad;
      g.beginPath(); g.ellipse(kx, ky, 34, 12, 0, 0, Math.PI * 2); g.fill();
    }
    // Gap between planks
    g.fillStyle = 'rgba(90,58,30,.45)';
    g.fillRect(0, y0, c.width, 3);
  }
  return { canvas: c, tileMm: planks * 120 }; // 12cm planks
}

function baseplateTexture(): { canvas: HTMLCanvasElement; tileMm: number } {
  const studs = 8;
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  const cell = c.width / studs;
  const base = '#f4f7fa';
  g.fillStyle = base;
  g.fillRect(0, 0, c.width, c.height);
  const r = cell * 0.3; // 4.8mm stud on an 8mm pitch
  for (let i = 0; i < studs; i++) for (let j = 0; j < studs; j++) {
    const x = (i + 0.5) * cell, y = (j + 0.5) * cell;
    // Soft shadow toward the viewer/right, as the key light sits up and to the left
    g.fillStyle = 'rgba(40,60,80,.14)';
    g.beginPath(); g.arc(x + r * 0.25, y + r * 0.35, r * 1.05, 0, Math.PI * 2); g.fill();
    const grad = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.55, '#f7f9fb');
    grad.addColorStop(1, '#d3dbe2');
    g.fillStyle = grad;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(70,90,110,.25)';
    g.lineWidth = 1.5;
    g.stroke();
  }
  return { canvas: c, tileMm: studs * 8 };
}

/** The surface for a scene, or null for 'plain' (shadow-only ground on the CSS stage). */
export function buildSceneSurface(kind: SceneKind, renderer: THREE.WebGLRenderer): THREE.Mesh | null {
  if (kind === 'plain') return null;
  const { canvas, tileMm } = kind === 'wood' ? woodTexture() : baseplateTexture();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(PLANE_MM / tileMm, PLANE_MM / tileMm);
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: kind === 'wood' ? 0.75 : 0.55, metalness: 0 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(PLANE_MM, PLANE_MM), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -2;
  mesh.receiveShadow = true;
  return mesh;
}
