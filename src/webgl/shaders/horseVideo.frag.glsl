precision highp float;

uniform sampler2D uVideoTex;
uniform float uVideoReady;
uniform float uTime;
uniform float uReveal;
uniform float uScrollProgress;
uniform float uScrollVelocity;
uniform vec2 uPointer;
uniform vec2 uResolution;
uniform vec2 uVideoResolution;

varying vec2 vUv;

vec2 coverUv(vec2 uv, vec2 screenRes, vec2 mediaRes) {
  float screenAspect = screenRes.x / max(screenRes.y, 1.0);
  float mediaAspect = mediaRes.x / max(mediaRes.y, 1.0);
  vec2 scale = vec2(1.0);
  if (screenAspect > mediaAspect) {
    scale.y = mediaAspect / screenAspect;
  } else {
    scale.x = screenAspect / mediaAspect;
  }
  return (uv - 0.5) * scale + 0.5;
}

void main() {
  if (uVideoReady < 0.5) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

  // Smooth scroll zoom + subtle pointer parallax, keeping full-bleed edge coverage
  float zoom = 1.03 + uScrollProgress * 0.12 + (1.0 - uReveal) * 0.05;
  vec2 shiftedUv = (vUv - 0.5) / zoom + 0.5;
  shiftedUv += vec2(uPointer.x * 0.01, -uPointer.y * 0.007 - uScrollProgress * 0.025);

  vec2 uv = clamp(coverUv(shiftedUv, uResolution, uVideoResolution), 0.0, 1.0);

  // Exact original 1080p video colours — zero keying, zero distortion
  vec3 color = texture2D(uVideoTex, uv).rgb;

  // Smooth fade-in on entrance
  color *= smoothstep(0.0, 0.45, uReveal);

  gl_FragColor = vec4(color, 1.0);
}
