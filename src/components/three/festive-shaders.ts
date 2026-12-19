/**
 * GLSL for the festive "Aurora Christmas" layer: snowfall, a low-poly pine forest,
 * fairy lights + tree-top star, and Santa's sleigh with its gold sparkle trail.
 * Every fragment shader ends with tone mapping + colour space conversion.
 */

const OUTPUT = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;

/* -------------------------------------------------------------------------- */
/* Snowfall: soft round flakes with sway, plus a few large near-camera bokeh    */
/* -------------------------------------------------------------------------- */

export const SNOW_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aBokeh;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform vec3 uCenter;
  uniform vec3 uBox;
  varying float vAlpha;
  varying float vBokeh;
  void main() {
    vec3 p = position;
    float speed = mix(1.0, 2.1, aPhase) * (1.0 - aBokeh * 0.35);
    p.y -= uTime * speed;
    p.x += sin(uTime * 0.55 + aPhase * 12.0) * 0.9 + uTime * 0.3;
    p.z += cos(uTime * 0.42 + aPhase * 7.0) * 0.6;
    p = uCenter + mod(p - uCenter + uBox * 0.5, uBox) - uBox * 0.5;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float z = max(-mv.z, 0.1);
    float size = aSize * (1.0 + aBokeh * 3.2);
    gl_PointSize = clamp(size * uPixelRatio * (90.0 / z), 2.0, 110.0);
    vec3 q = abs(p - uCenter) / (uBox * 0.5);
    float edge = 1.0 - smoothstep(0.82, 1.0, max(max(q.x, q.y), q.z));
    float range = aBokeh > 0.5
      ? smoothstep(1.2, 4.0, z) * smoothstep(24.0, 9.0, z)
      : smoothstep(0.5, 2.0, z) * smoothstep(60.0, 28.0, z);
    vAlpha = edge * range;
    vBokeh = aBokeh;
  }
`;

export const SNOW_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uBokehAmt;
  varying float vAlpha;
  varying float vBokeh;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float core = smoothstep(0.5, 0.05, d);
    float disc = smoothstep(0.5, 0.4, d) * (0.6 + 0.4 * smoothstep(0.15, 0.46, d));
    float a = mix(core, disc * uBokehAmt, vBokeh);
    gl_FragColor = vec4(uColor, a * vAlpha * uOpacity);
    ${OUTPUT}
  }
`;

/* -------------------------------------------------------------------------- */
/* Pine forest (InstancedMesh, flat-shaded tiers with snow caps)                */
/* -------------------------------------------------------------------------- */

export const PINE_VERT = /* glsl */ `
  attribute float aSnow;
  attribute vec3 aTint; // x: green variation, y: snowiness, z: sway phase
  uniform float uGrow;
  uniform float uTime;
  varying float vSnow;
  varying float vTint;
  varying float vMirror;
  varying vec3 vNormalW;
  varying vec3 vWorld;
  void main() {
    vec3 p = position;
    float wgrow = mix(0.55, 1.0, uGrow);
    p *= vec3(wgrow, uGrow, wgrow);
    p.x += sin(uTime * 0.7 + aTint.z * 6.2831) * 0.012 * p.y * p.y;
    mat4 m = modelMatrix * instanceMatrix;
    vec4 wp = m * vec4(p, 1.0);
    vWorld = wp.xyz;
    vNormalW = normalize(mat3(m) * normal);
    vMirror = step(determinant(mat3(modelMatrix)), 0.0);
    vSnow = aSnow * aTint.y;
    vTint = aTint.x;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const PINE_FRAG = /* glsl */ `
  uniform vec3 uPine;
  uniform vec3 uSnow;
  uniform vec3 uSkyLight;
  uniform vec3 uGroundLight;
  uniform vec3 uMoonDir;
  uniform vec3 uMoonCol;
  uniform vec3 uFogCol;
  uniform vec3 uCamPos;
  uniform vec3 uWarm;
  uniform vec3 uWarmPos;
  uniform float uWarmAmt;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform float uWorldFade;
  varying float vSnow;
  varying float vTint;
  varying float vMirror;
  varying vec3 vNormalW;
  varying vec3 vWorld;
  void main() {
    if (vMirror > 0.5 && vWorld.y > 0.0) discard;
    vec3 N = normalize(vNormalW);
    if (!gl_FrontFacing) N = -N;
    vec3 base = mix(uPine * (0.7 + 0.6 * vTint), uSnow, vSnow);
    vec3 light = mix(uGroundLight, uSkyLight, N.y * 0.5 + 0.5);
    light += uMoonCol * max(dot(N, uMoonDir), 0.0) * 1.2;
    vec3 col = base * light;
    // warm spill from the fairy-lit tree
    float wd = length(vWorld - uWarmPos);
    col += uWarm * (base * 0.6 + 0.04) * uWarmAmt * exp(-wd * 0.3);
    float fog = smoothstep(uFogNear, uFogFar, length(vWorld - uCamPos));
    fog = max(fog, 1.0 - uWorldFade);
    col = mix(col, uFogCol, fog);
    gl_FragColor = vec4(col, 1.0);
    ${OUTPUT}
  }
`;

/* -------------------------------------------------------------------------- */
/* Fairy lights + tree-top star                                                 */
/* -------------------------------------------------------------------------- */

export const LIGHTS_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aKind;
  attribute float aBase;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uGrow;
  uniform vec3 uCamPos;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform float uWorldFade;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vKind;
  void main() {
    vec3 p = position;
    p.y = aBase + (p.y - aBase) * uGrow;
    vec4 wp = modelMatrix * vec4(p, 1.0);
    vec4 mv = viewMatrix * wp;
    gl_Position = projectionMatrix * mv;
    float z = max(-mv.z, 0.1);
    float tw = aKind > 0.5
      ? 0.88 + 0.12 * sin(uTime * 1.6)
      : 0.25 + 0.75 * pow(0.5 + 0.5 * sin(uTime * (1.2 + aPhase * 2.4) + aPhase * 40.0), 2.0);
    gl_PointSize = clamp(aSize * uPixelRatio * (60.0 / z) * (aKind > 0.5 ? 1.0 : 0.75 + 0.25 * tw), 1.5, 140.0);
    float fog = smoothstep(uFogNear * 1.8, uFogFar, length(wp.xyz - uCamPos));
    vAlpha = tw * (1.0 - fog) * uWorldFade * step(0.02, uGrow);
    vColor = aColor;
    vKind = aKind;
  }
`;

export const LIGHTS_FRAG = /* glsl */ `
  uniform float uOpacity;
  uniform float uGlow;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vKind;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    vec3 col;
    float a;
    if (vKind > 0.5) {
      float ang = atan(c.y, c.x);
      float star = 0.5 + 0.5 * cos(5.0 * ang + 1.5708);
      float r = mix(0.1, 0.27, pow(star, 4.0));
      float shape = smoothstep(r + 0.025, r - 0.015, d);
      float glow = exp(-d * 6.5) * 0.75 * uGlow;
      a = max(shape, glow);
      col = mix(vColor, vec3(1.0, 0.97, 0.86), shape * 0.55);
    } else {
      float core = smoothstep(0.2, 0.04, d);
      float glow = exp(-d * 7.0) * 0.8 * uGlow;
      a = core + glow * (1.0 - core);
      col = mix(vColor, vec3(1.0), core * 0.45);
    }
    gl_FragColor = vec4(col, clamp(a * vAlpha * uOpacity, 0.0, 1.0));
    ${OUTPUT}
  }
`;

/* -------------------------------------------------------------------------- */
/* Santa's sleigh: canvas silhouette (R = body, G = glow, B = Rudolph's nose)   */
/* -------------------------------------------------------------------------- */

export const SLEIGH_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const SLEIGH_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uBody;
  uniform vec3 uRim;
  uniform vec3 uNose;
  uniform float uAlpha;
  uniform float uRimAmt;
  varying vec2 vUv;
  void main() {
    vec3 t = texture2D(uMap, vUv).rgb;
    float sil = t.r;
    float glow = t.g * (1.0 - sil) * uRimAmt;
    vec3 col = mix(uRim, uBody, sil);
    float a = max(sil, glow);
    col = mix(col, uNose, t.b);
    a = max(a, t.b);
    gl_FragColor = vec4(col, a * uAlpha);
    ${OUTPUT}
  }
`;

export const TRAIL_VERT = /* glsl */ `
  attribute float aLag;
  attribute vec3 aRnd;
  uniform vec3 uHead;
  uniform vec3 uBack;
  uniform float uLen;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSize;
  varying float vAlpha;
  varying float vHue;
  void main() {
    float lag = aLag;
    vec3 p = uHead + uBack * lag * uLen;
    p += (aRnd - 0.5) * vec3(1.0, 1.0, 0.3) * uLen * (0.015 + 0.11 * lag);
    p.y -= lag * lag * uLen * 0.07;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float tw = 0.5 + 0.5 * sin(uTime * 13.0 + aRnd.x * 60.0);
    gl_PointSize = clamp(uSize * uPixelRatio * (1.0 - 0.6 * lag) * (0.55 + 0.6 * tw) * (90.0 / max(-mv.z, 1.0)), 1.0, 40.0);
    vAlpha = pow(1.0 - lag, 1.5) * (0.35 + 0.65 * tw);
    vHue = aRnd.y;
  }
`;

export const TRAIL_FRAG = /* glsl */ `
  uniform vec3 uGold;
  uniform vec3 uWhite;
  uniform float uOpacity;
  varying float vAlpha;
  varying float vHue;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    float sx = exp(-abs(c.x) * 26.0) * exp(-abs(c.y) * 5.0);
    float sy = exp(-abs(c.y) * 26.0) * exp(-abs(c.x) * 5.0);
    float a = max(exp(-d * 8.0), max(sx, sy));
    vec3 col = mix(uGold, uWhite, step(0.78, vHue));
    gl_FragColor = vec4(col, clamp(a * vAlpha * uOpacity, 0.0, 1.0));
    ${OUTPUT}
  }
`;
