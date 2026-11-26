uniform float uTime;
uniform float uScrollVelocity;
varying vec2 vUv;

void main() {
  float wave = 0.5 + 0.5 * sin(vUv.x * 6.2831 + uTime * 0.6 + uScrollVelocity * 0.05);
  vec3 colA = vec3(0.043, 0.047, 0.063);
  vec3 colB = vec3(0.078, 0.155, 0.165);
  vec3 color = mix(colA, colB, wave * vUv.y);
  gl_FragColor = vec4(color, 1.0);
}
