import type { WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'meshoptimizer/decoder';

export interface AssetLoaders {
  gltf: GLTFLoader;
  draco: DRACOLoader;
  ktx2: KTX2Loader;
  dispose: () => void;
}

export function createAssetLoaders(renderer: WebGLRenderer): AssetLoaders {
  const base = import.meta.env.BASE_URL;
  const draco = new DRACOLoader();
  draco.setDecoderPath(`${base}decoders/draco/gltf/`);
  draco.preload();

  const ktx2 = new KTX2Loader();
  ktx2.setTranscoderPath(`${base}decoders/basis/`);
  ktx2.detectSupport(renderer);

  const gltf = new GLTFLoader();
  gltf.setDRACOLoader(draco);
  gltf.setKTX2Loader(ktx2);
  gltf.setMeshoptDecoder(MeshoptDecoder);

  return {
    gltf,
    draco,
    ktx2,
    dispose() {
      draco.dispose();
      ktx2.dispose();
    },
  };
}
