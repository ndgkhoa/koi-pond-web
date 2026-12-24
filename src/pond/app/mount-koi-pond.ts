import { KoiPondApp } from '~/pond/app/koi-pond-app';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

const requireCanvas = (root: ParentNode, layer: string): HTMLCanvasElement => {
  const canvas = root.querySelector(`canvas[data-layer="${layer}"]`);
  if (!(canvas instanceof HTMLCanvasElement)) throw new Error(`Missing koi pond ${layer} canvas`);
  return canvas;
};

const requireMusicButton = (root: ParentNode): HTMLButtonElement => {
  const button = root.querySelector('button[data-music]');
  if (!(button instanceof HTMLButtonElement)) throw new Error('Missing koi pond music button');
  return button;
};

export const mountKoiPond = (root: ParentNode): KoiPondApp | null => {
  const surface = root.querySelector<HTMLElement>('[data-koi-pond]');
  if (!surface) return null;
  const app = new KoiPondApp(
    {
      surface,
      glow: requireCanvas(surface, 'glow'),
      glyphs: requireCanvas(surface, 'glyphs'),
      music: requireMusicButton(surface),
    },
    window.matchMedia(REDUCED_MOTION_QUERY).matches,
  );
  app.start();
  return app;
};
