precision highp float;

uniform float uTime;
uniform float uReveal;
uniform float uScrollProgress;
uniform float uScrollVelocity;
uniform vec2 uPointer;
uniform vec2 uResolution;

varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 centered = (uv - 0.5) * vec2(aspect, 1.0);

  // Subtle upper-right warm-golden atmospheric light veil reacting softly to pointer & scroll
  vec2 sunOrigin = vec2(0.55 * aspect + uPointer.x * 0.12, 0.42 + uPointer.y * 0.08);
  float dist = length(centered - sunOrigin);
  float glow = exp(-dist * dist * 1.45) * 0.14;

  // Gentle diagonal light beam shimmer synced with time & Lenis scroll velocity
  float vel = clamp(abs(uScrollVelocity) * 0.012, 0.0, 0.25);
  float beamAxis = centered.x * 0.62 - centered.y * 0.78;
  float shimmer = noise(vec2(beamAxis * 3.0 - uTime * 0.06, uv.y * 2.2 + uTime * 0.03));
  float ray = smoothstep(0.65, -0.3, abs(beamAxis - 0.22 + uPointer.x * 0.06)) * shimmer * (0.09 + vel * 0.06);

  vec3 warmGold = vec3(1.0, 0.90, 0.72);
  vec3 color = warmGold * (glow + ray) * smoothstep(0.0, 0.6, uReveal);
  float alpha = clamp((glow + ray) * 0.85, 0.0, 0.28);

  gl_FragColor = vec4(color, alpha);
}
