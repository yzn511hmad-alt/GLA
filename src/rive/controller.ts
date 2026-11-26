import { Rive, Layout, Fit, Alignment } from '@rive-app/canvas';

export interface RiveMountOptions {
  canvas: HTMLCanvasElement;
  src: string;
  stateMachines?: string | string[];
  artboard?: string;
  autoplay?: boolean;
}

export function mountRiveGraphic(options: RiveMountOptions): {
  rive: Rive;
  dispose: () => void;
} {
  const rive = new Rive({
    src: options.src,
    canvas: options.canvas,
    artboard: options.artboard,
    stateMachines: options.stateMachines,
    autoplay: options.autoplay ?? true,
    layout: new Layout({
      fit: Fit.Contain,
      alignment: Alignment.Center,
    }),
    onLoad: () => {
      rive.resizeDrawingSurfaceToCanvas();
    },
  });

  // Suspend Rive playback when off-screen
  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries[0]?.isIntersecting ?? false;
      if (visible) {
        rive.play();
      } else {
        rive.pause();
      }
    },
    { threshold: 0.01 }
  );
  observer.observe(options.canvas);

  const onResize = () => rive.resizeDrawingSurfaceToCanvas();
  window.addEventListener('resize', onResize, { passive: true });

  return {
    rive,
    dispose() {
      observer.disconnect();
      window.removeEventListener('resize', onResize);
      rive.cleanup();
    },
  };
}
