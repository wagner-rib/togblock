/* TEMPORARY: lets the owner compare stage scenes on the preview. Remove once one is chosen. */
import { SCENE_BACKDROP, type SceneKind } from './scenes';

const LABELS: Record<SceneKind, string> = { plain: 'Teal', wood: 'Wood', baseplate: 'Baseplate' };

export function initialScene(): SceneKind {
  const s = new URLSearchParams(location.search).get('scene') as SceneKind | null;
  return s && s in LABELS ? s : 'plain';
}

export function mountSceneTrial(stage: HTMLElement, current: SceneKind, onChange: (s: SceneKind) => void): void {
  const bar = document.createElement('div');
  bar.className = 'scene-trial';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Background (preview only)');
  const paint = (s: SceneKind) => {
    stage.dataset.scene = s;
    stage.style.setProperty('--scene-backdrop', SCENE_BACKDROP[s]);
    bar.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.scene === s)));
  };
  (Object.keys(LABELS) as SceneKind[]).forEach((s) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.scene = s;
    b.textContent = LABELS[s];
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      paint(s);
      onChange(s);
      const u = new URL(location.href);
      u.searchParams.set('scene', s);
      history.replaceState(null, '', u);
    });
    bar.append(b);
  });
  stage.append(bar);
  paint(current);
}
