/**
 * GLSL for the "Aurora Terra" scene. All shaders are written GLSL1-style;
 * three r174 compiles ShaderMaterial as GLSL3 and maps gl_FragColor etc.
 * Every fragment shader ends with the tonemapping + colorspace chunks so
 * THREE.Color uniforms render the same as the CSS hex values.
 */

const OUTPUT = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;

/** Hash / value noise (Dave Hoskins style hashes: stable under mediump). */
export const NOISE_GLSL = /* glsl */ `
  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
               mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float s = 0.0;
    float a = 0.5;
    for (int i = 0; i < OCTAVES; i++) {
      s += a * vnoise(p);
      p = p * 2.03 + 17.17;
      a *= 0.5;
    }
    return s;
  }
`;

export const NOISE3_GLSL = /* glsl */ `
  float hash13(vec3 p3) {
    p3 = fract(p3 * 0.1031);
    p3 += dot(p3, p3.zyx + 31.32);
    return fract((p3.x + p3.y) * p3.z);
  }
  float vnoise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f);
    float n000 = hash13(i);
    float n100 = hash13(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash13(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash13(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash13(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash13(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash13(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash13(i + vec3(1.0, 1.0, 1.0));
    return mix(mix(mix(n000, n100, u.x), mix(n010, n110, u.x), u.y),
               mix(mix(n001, n101, u.x), mix(n011, n111, u.x), u.y), u.z);
  }
  float fbm3(vec3 p) {
    float s = 0.0;
    float a = 0.5;
    for (int i = 0; i < OCTAVES; i++) {
      s += a * vnoise3(p);
      p = p * 2.02 + 11.7;
      a *= 0.5;
    }
    return s;
  }
`;

/* -------------------------------------------------------------------------- */
/* Sky dome                                                                   */
/* -------------------------------------------------------------------------- */

export const SKY_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = (modelMatrix * vec4(position, 0.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const SKY_FRAG = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uGlow;
  uniform vec3 uHaze;
  uniform vec3 uSun;
  uniform vec3 uSpaceCol;
  uniform vec3 uNebula;
  uniform vec3 uMilkyCol;
  uniform float uSpace;
  uniform float uTime;
  uniform float uHazeAmt;
  uniform float uSunAmt;
  uniform float uNebulaAmt;
  uniform float uMilky;
  uniform float uExposure;
  uniform float uInside;
  uniform float uGroundFade;
  uniform vec3 uInLow;
  uniform vec3 uInHigh;
  varying vec3 vDir;
  ${NOISE_GLSL}
  ${NOISE3_GLSL}
  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    float up = clamp(h, 0.0, 1.0);

    vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.2, up));
    col = mix(col, uZenith, smoothstep(0.16, 0.8, up));
    col += uGlow * exp(-pow(h / 0.07, 2.0));
    col = mix(col, uSpaceCol, uGroundFade * smoothstep(0.02, -0.06, h));

    vec3 sunDir = normalize(vec3(0.32, 0.05, -1.0));
    float sd = max(dot(d, sunDir), 0.0);
    col += uSun * uSunAmt * (pow(sd, 18.0) * 0.55 + pow(sd, 4.0) * 0.3) * smoothstep(-0.1, 0.05, h);

    // Broad aurora haze behind the curtains (upper sky, sides brighter).
    float az = atan(d.x, -d.z);
    float band = smoothstep(0.06, 0.32, h) * smoothstep(0.95, 0.42, h);
    float hn = fbm(vec2(az * 2.4 + uTime * 0.012, h * 3.2 - uTime * 0.004));
    float sides = 0.55 + 0.45 * smoothstep(0.1, 0.9, abs(az));
    col += uHaze * band * hn * hn * uHazeAmt * sides;

    // Inside the aurora layer (Act II): luminous vertical rays all around the camera.
    if (uInside > 0.001) {
      float r1 = vnoise(vec2(az * 26.0, h * 1.6 - uTime * 0.06));
      float r2 = vnoise(vec2(az * 9.0 + 3.0, h * 0.8 + uTime * 0.03));
      float streak = pow(r1, 3.0) * (0.4 + 0.9 * r2);
      vec3 ic = mix(uInLow, uInHigh, smoothstep(-0.4, 0.7, h));
      float edge = 0.55 + 0.45 * smoothstep(0.0, 1.2, abs(az)); // brighter toward the screen edges
      col += ic * (streak * 0.55 + 0.1 * r2) * uInside * edge * (1.0 - smoothstep(0.75, 1.0, abs(h)));
    }

    // Faint Milky Way.
    vec3 bandN = normalize(vec3(0.42, 0.55, 0.72));
    float mw = exp(-pow(dot(d, bandN) / 0.16, 2.0));
    col += uMilkyCol * mw * (0.35 + 0.65 * fbm3(d * 5.0)) * uMilky * smoothstep(0.02, 0.25, h + uSpace);

    // Deep space + nebula (Acts II/III).
    float neb = fbm3(d * 2.2 + vec3(0.0, uTime * 0.002, 3.0));
    float neb2 = fbm3(d * 5.5 - vec3(uTime * 0.001));
    vec3 sp = uSpaceCol + uNebula * smoothstep(0.42, 0.85, neb) * (0.6 + 0.6 * neb2) * uNebulaAmt;
    col = mix(col, sp, uSpace);

    col *= uExposure;
    col += (hash12(gl_FragCoord.xy) - 0.5) / 255.0; // dither gradients
    gl_FragColor = vec4(col, 1.0);
    ${OUTPUT}
  }
`;

/* -------------------------------------------------------------------------- */
/* Stars                                                                      */
/* -------------------------------------------------------------------------- */

export const STAR_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uHorizonCut;
  uniform float uSizeBoost;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec3 dir = normalize((modelMatrix * vec4(position, 0.0)).xyz);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    float tw = 0.62 + 0.38 * sin(uTime * (0.5 + aPhase * 2.2) + aPhase * 40.0);
    gl_PointSize = aSize * 1.35 * uPixelRatio * (1.0 + uSizeBoost);
    float horizon = mix(1.0, smoothstep(0.015, 0.14, dir.y), uHorizonCut);
    vAlpha = tw * horizon;
    vColor = aColor;
  }
`;

export const STAR_FRAG = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.05, d);
    gl_FragColor = vec4(vColor, a * a * vAlpha * uOpacity);
    ${OUTPUT}
  }
`;

/* -------------------------------------------------------------------------- */
/* Aurora ribbons (hero curtains + planet oval share this, OVAL define)       */
/* -------------------------------------------------------------------------- */

const RIBBON_COORD = /* glsl */ `
  #ifdef OVAL
    vec2 rc(float u, float k) {
      float a = u * 6.2831853;
      return vec2(cos(a), sin(a)) * (k / 6.2831853);
    }
  #else
    vec2 rc(float u, float k) { return vec2(u * k, 0.0); }
  #endif
`;

export const RIBBON_VERT = /* glsl */ `
  attribute vec3 aSide;
  attribute float aSeed;
  attribute float aGain;
  uniform float uTime;
  uniform float uAmp;
  uniform float uNearBoost;
  uniform float uSpread;
  varying vec2 vUv;
  varying float vEdge;
  varying float vFade;
  varying float vSeed;
  ${NOISE_GLSL}
  ${RIBBON_COORD}
  void main() {
    vUv = uv;
    vSeed = aSeed;
    vec3 p = position;
    #ifdef OVAL
      // Celebrate: push the oval toward the equator (corona).
      float r = length(p);
      vec3 q = p / r;
      float lat = asin(clamp(q.y, -1.0, 1.0));
      float nlat = mix(lat, lat * 0.35, uSpread);
      vec2 xz = normalize(q.xz + 1e-5);
      p = vec3(xz.x * cos(nlat), sin(nlat), xz.y * cos(nlat)) * r;
    #endif
    float t = uTime * 0.035;
    float fold = fbm(rc(uv.x, 2.6) + vec2(aSeed, t)) * 2.0 - 1.0;
    float ripple = sin(uv.x * 18.0 + uTime * 0.5 + fold * 2.5 + aSeed) * 0.3;
    float wave = sin(uv.x * 7.0 - uTime * 0.48 + aSeed * 2.0) * 0.25;
    float sway = 0.35 + 0.65 * uv.y;
    p += aSide * ((fold + wave) * uAmp + ripple) * sway;
    #ifndef OVAL
      // the whole column rises and falls so the lower border is never a clean arc
      p.y += (fbm(rc(uv.x, 7.0) + vec2(t * 1.4, aSeed * 2.3)) - 0.5) * 6.0
           + (vnoise(rc(uv.x, 38.0) + vec2(t * 3.0, aSeed)) - 0.5) * 2.2;
    #endif

    #ifdef OVAL
      vEdge = aGain;
    #else
      vEdge = smoothstep(0.0, 0.12, uv.x) * smoothstep(1.0, 0.86, uv.x) * aGain;
    #endif
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float d = length(mv.xyz);
    vFade = smoothstep(1.2, 7.0, d) * (1.0 + uNearBoost * smoothstep(34.0, 8.0, d)) * smoothstep(420.0, 140.0, d);
    gl_Position = projectionMatrix * mv;
  }
`;

export const RIBBON_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform float uCenterDim;
  uniform float uCenterWidth;
  uniform vec2 uResolution;
  uniform vec3 uLow;
  uniform vec3 uMid;
  uniform vec3 uHigh;
  uniform vec3 uTop;
  uniform float uHemWhite;
  uniform float uFestive;
  uniform vec3 uFringe;
  uniform vec3 uGlint;
  varying vec2 vUv;
  varying float vEdge;
  varying float vFade;
  varying float vSeed;
  ${NOISE_GLSL}
  ${RIBBON_COORD}
  void main() {
    float v = vUv.y;
    float hem = smoothstep(0.0, 0.07, v) * pow(1.0 - v, 1.15);
    float glow = exp(-v * 9.0) * smoothstep(0.0, 0.05, v);
    float rays = vnoise(rc(vUv.x, 95.0) + vec2(uTime * 0.18 + vSeed * 7.0, v * 1.4));
    float rays2 = vnoise(rc(vUv.x, 27.0) + vec2(-uTime * 0.09, v * 0.7 + vSeed));
    rays = 1.3 * rays * rays * mix(0.45, 1.4, rays2);
    float pulse = 0.62 + 0.38 * sin(vUv.x * 9.0 - uTime * 0.55 + vSeed * 3.0);
    float breath = 0.78 + 0.22 * sin(uTime * (6.2831853 / (7.0 + mod(vSeed * 3.7, 4.0))) + vSeed * 5.0);

    vec3 col = mix(uLow, uMid, smoothstep(0.1, 0.5, v));
    col = mix(col, uHigh, smoothstep(0.42, 0.88, v));
    col = mix(col, uTop, smoothstep(0.8, 1.0, v) * 0.7);
    col = mix(col, vec3(0.85, 1.0, 0.95), (1.0 - smoothstep(0.0, 0.07, v)) * uHemWhite);

    float seg = smoothstep(0.25, 0.75, vnoise(rc(vUv.x, 6.0) + vec2(uTime * 0.03, vSeed * 3.0)));
    float line = exp(-pow((v - 0.05 - rays2 * 0.04) / 0.035, 2.0)) * (0.35 + 0.65 * rays2);
    float a = (hem * rays + glow * rays2 * rays2 * 0.25 + line * 0.55) * mix(0.3, 1.0, seg) * pulse * breath * vEdge * vFade * uIntensity;

    vec2 sc = gl_FragCoord.xy / uResolution - 0.5;
    float cm = exp(-pow(sc.x / uCenterWidth, 2.0)) * (1.0 - smoothstep(0.2, 0.5, sc.y));
    a *= 1.0 - uCenterDim * cm;

    // Festive: crimson upper fringe (oxygen-red, as in real high auroras) + gold glints
    if (uFestive > 0.001) {
      float fr = smoothstep(0.3, 0.8, v) * uFestive;
      col = mix(col, uFringe, fr * 0.85);
      a *= 1.0 + fr * 0.6;
      float g = pow(vnoise(rc(vUv.x, 260.0) + vec2(uTime * 0.5 + vSeed * 3.0, v * 9.0)), 26.0) * uFestive;
      g *= smoothstep(0.02, 0.2, v) * (1.0 - smoothstep(0.55, 0.85, v));
      col = mix(col, uGlint, clamp(g * 4.0, 0.0, 1.0));
      a += g * 1.4 * vEdge * vFade * uIntensity * (1.0 - uCenterDim * cm);
    }

    gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
    ${OUTPUT}
  }
`;

/* -------------------------------------------------------------------------- */
/* Terrain (faceted ridges, foreground ice shelf, mirrored reflection)        */
/* -------------------------------------------------------------------------- */

export const TERRAIN_VERT = /* glsl */ `
  attribute float aMat;
  varying float vMat;
  varying float vMirror;
  varying vec3 vNormalW;
  varying vec3 vWorld;
  void main() {
    vMat = aMat;
    vMirror = step(determinant(mat3(modelMatrix)), 0.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const TERRAIN_FRAG = /* glsl */ `
  uniform vec3 uRock;
  uniform vec3 uIce;
  uniform vec3 uSnow;
  uniform vec3 uSkyLight;
  uniform vec3 uGroundLight;
  uniform vec3 uMoonDir;
  uniform vec3 uMoonCol;
  uniform vec3 uRimCol;
  uniform vec3 uFogCol;
  uniform vec3 uCamPos;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform float uWorldFade;
  varying float vMat;
  varying float vMirror;
  varying vec3 vNormalW;
  varying vec3 vWorld;
  void main() {
    if (vMirror > 0.5 && vWorld.y > 0.0) discard; // reflection only below the water line
    vec3 N = normalize(vNormalW);
    vec3 base = mix(uRock, uIce, smoothstep(0.0, 0.5, vMat));
    base = mix(base, uSnow, smoothstep(0.5, 1.0, vMat));
    vec3 light = mix(uGroundLight, uSkyLight, N.y * 0.5 + 0.5);
    light += uMoonCol * max(dot(N, uMoonDir), 0.0);
    vec3 col = base * light;
    vec3 V = normalize(uCamPos - vWorld);
    float fres = pow(1.0 - clamp(abs(dot(N, V)), 0.0, 1.0), 5.0);
    col += uRimCol * fres * smoothstep(0.6, 1.0, vMat) * 0.45;
    float dist = length(vWorld - uCamPos);
    float fog = smoothstep(uFogNear, uFogFar, dist);
    fog = max(fog, 1.0 - uWorldFade);
    col = mix(col, uFogCol, fog);
    gl_FragColor = vec4(col, 1.0);
    ${OUTPUT}
  }
`;

/* -------------------------------------------------------------------------- */
/* Fjord water                                                                */
/* -------------------------------------------------------------------------- */

export const WATER_VERT = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const WATER_FRAG = /* glsl */ `
  uniform vec3 uDeep;
  uniform vec3 uFogCol;
  uniform vec3 uSheen;
  uniform vec3 uCamPos;
  uniform float uTime;
  uniform float uBaseAlpha;
  uniform float uWorldFade;
  varying vec3 vWorld;
  ${NOISE_GLSL}
  void main() {
    vec3 V = normalize(uCamPos - vWorld);
    float fres = pow(1.0 - clamp(V.y, 0.0, 1.0), 4.0);
    float dist = length(vWorld.xz - uCamPos.xz);
    float r1 = vnoise(vec2(vWorld.x * 0.06 + uTime * 0.02, vWorld.z * 0.7 + uTime * 0.25));
    float r2 = vnoise(vec2(vWorld.x * 0.22 - uTime * 0.05, vWorld.z * 2.2));
    float ripple = r1 * 0.6 + r2 * 0.4;
    float alpha = mix(uBaseAlpha, uBaseAlpha * 0.72, fres) + (ripple - 0.5) * 0.28;
    vec3 col = uDeep + uSheen * pow(ripple, 4.0) * 0.12 * (1.0 - fres * 0.5);
    float far = smoothstep(170.0, 330.0, dist);
    col = mix(col, uFogCol, far);
    alpha = mix(alpha, 1.0, far);
    float hide = 1.0 - uWorldFade;
    col = mix(col, uFogCol, hide);
    alpha = mix(alpha, 1.0, hide);
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
    ${OUTPUT}
  }
`;

/* -------------------------------------------------------------------------- */
/* Diamond dust / ascent streaks                                              */
/* -------------------------------------------------------------------------- */

export const MOTE_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uStretch;
  uniform vec3 uCamPos;
  uniform vec3 uBox;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    p.y += uTime * (0.12 + aPhase * 0.22);
    p.x += sin(uTime * 0.35 + aPhase * 6.2831) * 0.6;
    p.z += cos(uTime * 0.27 + aPhase * 4.0) * 0.5;
    p = uCamPos + mod(p - uCamPos + uBox * 0.5, uBox) - uBox * 0.5;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float z = max(-mv.z, 0.1);
    gl_PointSize = clamp(aSize * uPixelRatio * (34.0 / z) * (1.0 + uStretch * 2.5), 1.0, 44.0);
    float tw = 0.55 + 0.45 * sin(uTime * (1.0 + aPhase) + aPhase * 30.0);
    vAlpha = smoothstep(42.0, 12.0, z) * smoothstep(0.6, 2.4, z) * tw;
  }
`;

export const MOTE_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uStretch;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    c.x *= mix(1.0, 7.0, uStretch);
    float d = length(c);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(uColor, a * a * vAlpha * uOpacity);
    ${OUTPUT}
  }
`;

/* -------------------------------------------------------------------------- */
/* Planet                                                                     */
/* -------------------------------------------------------------------------- */

export const PLANET_VERT = /* glsl */ `
  varying vec3 vN;
  varying vec3 vNW;
  varying vec3 vWorld;
  void main() {
    vN = normal;
    vNW = normalize(mat3(modelMatrix) * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const PLANET_FRAG = /* glsl */ `
  uniform vec3 uSunDir;
  uniform vec3 uCamPos;
  uniform vec3 uD0;
  uniform vec3 uD1;
  uniform vec3 uD2;
  uniform vec3 uIce;
  uniform vec3 uIceCrack;
  uniform vec3 uOcean;
  uniform vec3 uForest;
  uniform vec3 uCoast;
  uniform vec3 uCrystalGround;
  uniform vec3 uCrystalGlow;
  uniform vec3 uAtmo;
  uniform vec3 uPulseCol;
  uniform vec3 uPulseDir;
  uniform float uPulse;
  uniform float uFade;
  uniform float uTime;
  uniform float uNightLift;
  uniform vec3 uFocus;
  uniform float uDim;
  uniform float uFestive;
  varying vec3 vN;
  varying vec3 vNW;
  varying vec3 vWorld;
  ${NOISE3_GLSL}
  void main() {
    vec3 n = normalize(vN);
    vec3 e = exp(vec3(dot(n, uD0), dot(n, uD1), dot(n, uD2)) * 5.5);
    vec3 w = e / (e.x + e.y + e.z);

    float c = fbm3(n * 2.3 + 3.1);
    float detail = vnoise3(n * 16.0);
    float fine = vnoise3(n * 42.0);

    vec3 ocean = mix(uOcean * 0.45, uOcean, smoothstep(0.2, 0.5, c));

    // L1 Glacier: ice sheets broken by dark leads + thin blue crevasses.
    float iceMask = smoothstep(0.37, 0.40, c + detail * 0.06);
    float crack = 1.0 - smoothstep(0.0, 0.012, abs(vnoise3(n * 7.0 + 1.0) - 0.5));
    crack = max(crack, (1.0 - smoothstep(0.0, 0.008, abs(vnoise3(n * 19.0 + 7.0) - 0.5))) * 0.5);
    vec3 ice = mix(uIce * 0.8, uIce, detail) * (0.92 + 0.08 * fine);
    ice = mix(ice, uIceCrack, crack * 0.75);
    vec3 glacier = mix(ocean * 0.8, ice, iceMask);

    // L2 Ocean & boreal forest with a bioluminescent coastline.
    float land = smoothstep(0.52, 0.535, c);
    float bands = vnoise3(n * vec3(5.0, 30.0, 5.0));
    vec3 forest = mix(uForest * 0.6, uForest * 1.5, bands * 0.7 + fine * 0.3);
    forest = mix(forest, uIce * 0.7, smoothstep(0.66, 0.72, c) * 0.8); // snowy ridges
    vec3 of = mix(ocean, forest, land);
    float coast = exp(-pow((c - 0.522) / 0.007, 2.0));

    // L3 Aurora crystal plains: dark violet ground, glowing veins.
    float cland = smoothstep(0.44, 0.46, c);
    float vein = 1.0 - smoothstep(0.0, 0.02, abs(vnoise3(n * 10.0 + 2.0) - 0.5));
    vec3 crys = mix(ocean * 0.6, mix(uCrystalGround, uCrystalGround * 1.8, detail), cland);
    float speck = pow(fine, 9.0) * 4.0;

    vec3 albedo = glacier * w.x + of * w.y + crys * w.z;
    vec3 emis = uCoast * coast * (0.7 + 0.3 * sin(uTime * 1.3 + c * 90.0)) * w.y * 1.4
              + uCrystalGlow * (speck + vein * 0.5) * cland * w.z
              + uIceCrack * crack * iceMask * w.x * 0.18;
    emis *= 0.75 + dot(w, uFocus) * 0.6;

    // Clouds drift slowly over everything.
    float cl = fbm3(n * 3.4 + vec3(uTime * 0.004, 0.0, uTime * 0.002) + 9.0);
    float cloud = smoothstep(0.52, 0.72, cl) * 0.55;

    vec3 NW = normalize(vNW);
    float ndl = dot(NW, uSunDir);
    float diff = smoothstep(-0.1, 1.0, ndl);
    vec3 V = normalize(uCamPos - vWorld);
    vec3 H = normalize(uSunDir + V);
    float nh = max(dot(NW, H), 0.0);
    float water = (1.0 - land) * w.y + (1.0 - iceMask) * w.x + (1.0 - cland) * w.z;
    float spec = pow(nh, 80.0) * water * 0.9 * (1.0 - cloud);
    float night = 1.0 - smoothstep(-0.3, 0.12, ndl);

    vec3 surf = mix(albedo, vec3(0.92, 0.96, 1.0), cloud);
    // Festive: a bigger polar snow cap
    float capEdge = mix(0.95, 0.83, uFestive) + (c - 0.5) * 0.12 + (detail - 0.5) * 0.03;
    float cap = smoothstep(capEdge, capEdge + 0.015, n.y) * smoothstep(0.0, 0.3, uFestive);
    surf = mix(surf, uIce * 1.12 + 0.04, cap);
    vec3 col = surf * (diff + uNightLift) + spec * vec3(0.85, 0.95, 1.0);
    col += emis * (0.25 + 0.75 * night) * (1.0 - cloud * 0.7);

    // Festive: warm fairy lights twinkling across the land, brightest on the night side
    if (uFestive > 0.001) {
      vec3 q = n * 34.0;
      float hsh = hash13(floor(q) + 7.0);
      float dl = smoothstep(0.3, 0.0, length(fract(q) - 0.5)) * step(0.8, hsh);
      float landish = max(land * w.y, max(iceMask * w.x, cland * w.z));
      vec3 lc = hsh > 0.95 ? vec3(1.0, 0.3, 0.36) : hsh > 0.9 ? vec3(0.4, 1.0, 0.62) : hsh > 0.85 ? vec3(0.45, 0.75, 1.0) : vec3(1.0, 0.78, 0.4);
      float tw = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * (1.5 + hsh * 3.0) + hsh * 90.0), 2.0);
      col += lc * dl * tw * (0.12 + 0.88 * night) * uFestive * 3.2 * (1.0 - cloud * 0.8) * (0.35 + 0.65 * landish);
    }

    float fres = pow(1.0 - max(dot(NW, V), 0.0), 4.0);
    col += uAtmo * fres * (0.1 + 0.6 * smoothstep(-0.35, 0.5, ndl));

    float ang = acos(clamp(dot(n, uPulseDir), -1.0, 1.0));
    float ringR = (1.0 - uPulse) * 1.25;
    col += uPulseCol * (exp(-pow((ang - ringR) * 13.0, 2.0)) * 1.6 + exp(-ang * 5.0) * 0.45) * uPulse;

    gl_FragColor = vec4(col * uDim, uFade);
    ${OUTPUT}
  }
`;

export const ATMO_VERT = /* glsl */ `
  varying vec3 vNV;
  varying vec3 vViewPos;
  varying vec3 vNW;
  void main() {
    vNV = normalize(normalMatrix * normal);
    vNW = normalize(mat3(modelMatrix) * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vViewPos = mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

export const ATMO_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uSunDir;
  uniform float uIntensity;
  varying vec3 vNV;
  varying vec3 vViewPos;
  varying vec3 vNW;
  void main() {
    float d = -dot(normalize(vNV), normalize(-vViewPos));
    float rim = smoothstep(0.08, 0.44, d);
    rim = pow(rim, 3.0);
    float lit = 0.3 + 0.7 * smoothstep(-0.45, 0.6, dot(normalize(vNW), uSunDir));
    gl_FragColor = vec4(uColor, clamp(rim * lit * uIntensity, 0.0, 1.0));
    ${OUTPUT}
  }
`;

/* Biome motes (snow / fireflies / shards) + pulse sparks share this. */
export const BIOME_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aRand;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform vec3 uW;
  uniform float uRadius;
  uniform float uPulse;
  uniform vec3 uPulseDir;
  uniform float uSparks;
  varying float vAlpha;
  varying float vShard;
  void main() {
    vec3 p;
    if (uSparks > 0.5) {
      vec3 t = normalize(aRand - uPulseDir * dot(aRand, uPulseDir));
      vec3 dir = normalize(uPulseDir + t * (0.08 + aPhase * 0.22));
      float rise = (1.0 - uPulse) * (0.25 + aPhase * 0.45);
      p = dir * uRadius * (1.01 + rise);
      vAlpha = uPulse * smoothstep(0.0, 0.15, 1.0 - uPulse + 0.02);
      vShard = 0.0;
    } else {
      vec3 base = position;
      float r = length(base);
      vec3 q = base / r;
      // L1 snow drifts slowly toward the surface, L2 fireflies wander, L3 shards orbit.
      float fall = mod(r - uTime * 0.05 * (0.5 + aPhase) - uRadius * 1.03, uRadius * 0.55) + uRadius * 1.03;
      vec3 snowP = q * fall;
      vec3 fly = base + aRand * sin(uTime * (0.6 + aPhase) + aPhase * 20.0) * 0.6;
      float ang = uTime * 0.06 * (0.5 + aPhase);
      float cs = cos(ang);
      float sn = sin(ang);
      vec3 orb = vec3(base.x * cs - base.z * sn, base.y, base.x * sn + base.z * cs);
      p = snowP * uW.x + fly * uW.y + orb * uW.z;
      float blink = mix(1.0, 0.25 + 0.75 * pow(0.5 + 0.5 * sin(uTime * (1.2 + aPhase * 2.0) + aPhase * 50.0), 3.0), uW.y);
      vAlpha = blink;
      vShard = uW.z;
    }
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float z = max(-mv.z, 0.1);
    float sz = aSize * mix(1.0, 1.6, uW.y) * (uSparks > 0.5 ? 1.8 : 1.0);
    gl_PointSize = clamp(sz * uPixelRatio * (40.0 / z), 1.0, 24.0);
    vAlpha *= smoothstep(0.5, 3.0, z);
  }
`;

export const BIOME_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vAlpha;
  varying float vShard;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float rnd = smoothstep(0.5, 0.0, length(c));
    float diamond = smoothstep(0.5, 0.15, abs(c.x) * 1.9 + abs(c.y));
    float a = mix(rnd * rnd, diamond, vShard);
    gl_FragColor = vec4(uColor, a * vAlpha * uOpacity);
    ${OUTPUT}
  }
`;
