import * as THREE from 'three';
import { sharedLoop } from '@/core/loop';
import { scrollState } from '@/core/scroll';
import { detectQualityProfile, getCappedDpr } from '@/core/quality';
import { createAssetLoaders, type AssetLoaders } from '@/webgl/loaders';
import vertexShader from '@/webgl/shaders/atmosphere.vert.glsl';
import fragmentShader from '@/webgl/shaders/atmosphere.frag.glsl';

export interface WebGLExperience {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
  loaders: AssetLoaders;
  setReveal: (value: number) => void;
  setSuspended: (suspended: boolean) => void;
  dispose: () => void;
}

export function initWebGL(canvas: HTMLCanvasElement): WebGLExperience {
  const quality = detectQualityProfile();

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: true,
    premultipliedAlpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(getCappedDpr(quality.maxDpr));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const loaders = createAssetLoaders(renderer);

  const targetPointer = new THREE.Vector2(0, 0);
  const currentPointer = new THREE.Vector2(0, 0);

  const uniforms = {
    uTime: { value: 0 },
    uReveal: { value: 0 },
    uScrollProgress: { value: 0 },
    uScrollVelocity: { value: 0 },
    uPointer: { value: currentPointer },
    uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
  };

  const geometry = new THREE.PlaneGeometry(2, 2);
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  });

  const mesh = new THREE.Mesh(geometry, material);
  scene.add(mesh);

  const onPointerMove = (e: PointerEvent) => {
    targetPointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    targetPointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  // Off-screen & during-video rendering suspension (keeps 100% GPU dedicated to smooth video playback)
  let isVisible = true;
  let isSuspended = true;
  const observer = new IntersectionObserver(
    (entries) => {
      isVisible = entries[0]?.isIntersecting ?? true;
    },
    { threshold: 0.02 }
  );
  observer.observe(canvas);

  const onResize = () => {
    renderer.setPixelRatio(getCappedDpr(quality.maxDpr));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
  };
  window.addEventListener('resize', onResize, { passive: true });

  const removeTick = sharedLoop.add((timeSec) => {
    if (!isVisible || isSuspended) return;
    currentPointer.lerp(targetPointer, 0.055);
    uniforms.uTime.value = quality.reducedMotion ? 0 : timeSec;
    uniforms.uScrollProgress.value = scrollState.progress;
    uniforms.uScrollVelocity.value = scrollState.velocity;
    renderer.render(scene, camera);
  });

  return {
    renderer,
    scene,
    camera,
    loaders,
    setReveal(value: number) {
      uniforms.uReveal.value = value;
    },
    setSuspended(suspended: boolean) {
      isSuspended = suspended;
      if (suspended) {
        renderer.clear();
      }
    },
    dispose() {
      removeTick();
      observer.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      geometry.dispose();
      material.dispose();
      loaders.dispose();
      renderer.dispose();
    },
  };
}
