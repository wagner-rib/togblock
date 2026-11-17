/* Home page hero builder. Boots the same 3D preview as /builder with the 'drop' entrance,
 * plays a typing demo until the visitor touches it, and hands the name + theme to /builder
 * through the shareable hash (previewState.ts). Without WebGL the hero photo stays up. */
import { priceLetters, discountPct, SIZE_MM } from '../builder/themes';
import { encodeState, previewChars } from '../builder/previewState';
import type { BuilderPreview } from '../builder/BuilderPreview';
import { initialScene, mountSceneTrial } from '../builder/sceneTrial';

const DEMO = [
  { name: 'LUCA', theme: 'rainbow' },
  { name: 'AOIFE', theme: 'pastel' },
  { name: 'FINN', theme: 'irish' },
  { name: 'OISIN', theme: 'classic' },
  { name: 'EMMA', theme: 'rainbow' },
];
const TYPE_MS = 230;      // between demo keystrokes; each new letter drops as it's typed
const ERASE_MS = 70;
const HOLD_MS = 2800;     // a finished name rests on the shelf this long
const ONE_COLOUR = '#1D4ED8';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const euro = (n: number) => '€' + n.toFixed(2);

export function initHeroBuilder(): void {
  const root = document.querySelector<HTMLElement>('[data-hero-builder]');
  if (!root) return;
  const q = <T extends Element>(sel: string) => root.querySelector<T>(sel)!;
  const stage = q<HTMLElement>('[data-hb-stage]');
  const canvas = q<HTMLCanvasElement>('[data-hb-canvas]');
  const input = q<HTMLInputElement>('[data-hb-input]');
  const form = q<HTMLFormElement>('[data-hb-form]');
  const price = q<HTMLElement>('[data-hb-price]');
  const go = q<HTMLButtonElement>('[data-hb-go]');
  const hint = q<HTMLElement>('[data-hb-hint]');
  const themeBtns = [...root.querySelectorAll<HTMLButtonElement>('[data-hb-theme]')];

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let name = DEMO[0].name;
  let theme = DEMO[0].theme;
  let demo = !reduceMotion;
  let visible = true;
  let preview: BuilderPreview | null = null;

  const render = () => {
    preview?.setProps({ name, theme });
    const n = previewChars(name).length;
    if (!n) {
      price.textContent = 'Up to 12 letters and numbers';
    } else {
      const pct = discountPct(n);
      price.innerHTML = `${n} letter${n > 1 ? 's' : ''} · <strong>${euro(priceLetters(n, 'standard'))}</strong> · ${SIZE_MM.standard}cm tall`
        + (pct ? ` <span class="hb__save">${pct}% off</span>` : '');
    }
    go.disabled = !n;
  };

  const setTheme = (k: string) => {
    theme = k;
    themeBtns.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.hbTheme === k)));
  };

  const stopDemo = () => {
    if (!demo) return;
    demo = false;
    root.classList.add('is-touched');
  };

  async function runDemo() {
    let i = 0;
    while (demo) {
      const next = DEMO[i++ % DEMO.length];
      while (!visible && demo) await sleep(400);
      // Erase the old name a letter at a time, then type the next one
      while (demo && name.length) {
        name = name.slice(0, -1);
        input.value = name;
        render();
        await sleep(ERASE_MS);
      }
      if (!demo) return;
      setTheme(next.theme);
      for (const ch of next.name) {
        if (!demo) return;
        name += ch;
        input.value = name;
        render();
        await sleep(TYPE_MS);
      }
      await sleep(HOLD_MS);
    }
  }

  input.addEventListener('focus', () => {
    if (demo) {
      stopDemo();
      input.select(); // first keystroke replaces the demo name
    }
  });
  input.addEventListener('input', () => {
    stopDemo();
    const clean = previewChars(input.value).join('');
    if (input.value !== clean) input.value = clean;
    name = clean;
    render();
  });
  themeBtns.forEach((b) => b.addEventListener('click', () => {
    stopDemo();
    setTheme(b.dataset.hbTheme!);
    render();
  }));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!previewChars(name).length) return input.focus();
    location.href = '/builder' + encodeState({ name, theme, oneColour: ONE_COLOUR, letterColours: {} });
  });
  canvas.addEventListener('pointerdown', () => {
    stopDemo();
    hint.classList.add('is-gone');
  }, { once: true });

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(root);

  input.value = name;
  render();

  (async () => {
    try {
      const { BuilderPreview } = await import('../builder/BuilderPreview');
      const scene = initialScene();
      stage.classList.add('is-loading');
      preview = new BuilderPreview(canvas, {
        name: demo ? '' : name, // the demo types the first name in
        size: 'standard',
        theme,
        oneColour: ONE_COLOUR,
        letterColours: {},
        viewMode: 'showcase',
        entrance: 'drop',
        minFrameWidth: 520, // about four letters
        scene,
      }, {
        onReady: () => stage.classList.replace('is-loading', 'is-3d'),
      });
      mountSceneTrial(stage, scene, (s) => preview?.setProps({ scene: s }));
      if (demo) {
        name = '';
        input.value = '';
        stage.classList.replace('is-loading', 'is-3d');
        runDemo();
      } else {
        render();
      }
    } catch (err) {
      console.warn('3D hero unavailable, keeping the photo.', err);
      stage.classList.remove('is-loading', 'is-3d');
    }
  })();
}
