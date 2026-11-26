import { gsap } from '@/motion/gsap';

export type FrameCallback = (timeSec: number, deltaSec: number) => void;

class SharedLoop {
  private callbacks = new Set<FrameCallback>();
  private running = false;
  private suspended = false;
  private boundTick: (time: number, deltaTime: number) => void;

  constructor() {
    this.boundTick = (time: number, deltaTime: number) => {
      if (this.suspended) return;
      const deltaSec = Math.min(deltaTime / 1000, 0.1);
      for (const cb of this.callbacks) {
        cb(time, deltaSec);
      }
    };

    document.addEventListener('visibilitychange', () => {
      this.suspended = document.hidden;
    });
  }

  add(cb: FrameCallback): () => void {
    this.callbacks.add(cb);
    this.start();
    return () => this.remove(cb);
  }

  remove(cb: FrameCallback): void {
    this.callbacks.delete(cb);
    if (this.callbacks.size === 0) {
      this.stop();
    }
  }

  private start(): void {
    if (this.running) return;
    this.running = true;
    gsap.ticker.add(this.boundTick);
    gsap.ticker.lagSmoothing(0);
  }

  private stop(): void {
    if (!this.running) return;
    this.running = false;
    gsap.ticker.remove(this.boundTick);
  }
}

export const sharedLoop = new SharedLoop();
