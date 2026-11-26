import { defineConfig } from 'vite';
import glsl from 'vite-plugin-glsl';
import { resolve } from 'node:path';

export default defineConfig({
  base: './',
  plugins: [
    glsl({
      include: [
        '**/*.glsl',
        '**/*.wgsl',
        '**/*.vert',
        '**/*.frag',
        '**/*.vs',
        '**/*.fs',
      ],
      defaultExtension: 'glsl',
      warnDuplicatedImports: true,
      compress: false,
    }),
  ],
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, 'src'),
    },
  },
  assetsInclude: ['**/*.glb', '**/*.gltf', '**/*.ktx2', '**/*.riv'],
  build: {
    target: 'es2022',
    sourcemap: false,
  },
});
