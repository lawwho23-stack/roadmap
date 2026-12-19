import * as THREE from "three";
import type { SimplexNoise } from "three/examples/jsm/math/SimplexNoise.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { createRng, foregroundHeight, ridgeHeight, type RidgeOptions } from "./aurora-geometry";
import type { DimensionState } from "./dimension-state";
import {
  LIGHTS_FRAG,
  LIGHTS_VERT,
  PINE_FRAG,
  PINE_VERT,
  SLEIGH_FRAG,
  SLEIGH_VERT,
  SNOW_FRAG,
  SNOW_VERT,
  TRAIL_FRAG,
  TRAIL_VERT,
} from "./festive-shaders";

/**
 * "Aurora Christmas" — the festive layer that sits on top of Aurora Terra:
 *   - heavier snowfall with near-camera bokeh flakes,
 *   - a low-poly pine forest on the foothills (one InstancedMesh + its fjord reflection),
 *   - one tall tree wrapped in twinkling fairy lights with a gold star,
 *   - Santa's sleigh + reindeer crossing the sky with a gold sparkle trail.
 * The aurora's crimson fringe and the planet's snow cap / fairy lights live in the
 * main shaders (driven by `mix`). Everything fades with `mix` (0..1) when the flag flips.
 */

type Pair = readonly [dark: string, light: string];
type Uniforms = Record<string, THREE.IUniform>;

const DEG = Math.PI / 180;
const TREE_HEIGHT = 3.75; // model units, star tip included

const COLORS = {
  pine: ["#14513C", "#1B4433"],
  flake: ["#EAF6FF", "#7E97AE"],
  warm: ["#FFB766", "#E0893A"],
  star: ["#FFD36B", "#E0A21E"],
  sleighBody: ["#02050B", "#13233F"],
  sleighRim: ["#FFE2A6", "#FFFFFF"],
  nose: ["#FF3B4E", "#E11D48"],
  gold: ["#FFD27A", "#C07F12"],
  goldWhite: ["#FFF6E0", "#E9B44C"],
} as const satisfies Record<string, Pair>;
type ColorKey = keyof typeof COLORS;

const BULBS = ["#FFC857", "#FF4D6D", "#5CFFB0", "#6FC3FF", "#FFE8C2", "#FF8FB1"];

export interface FestiveInit {
  scene: THREE.Scene;
  ground: THREE.Group;
  camera: THREE.PerspectiveCamera;
  simplex: SimplexNoise;
  nearRidge: RidgeOptions;
  lowTier: boolean;
  pixelRatio: number;
  aspect: number;
  /** Terrain uniforms: light + fog values are shared by reference. */
  terrain: Uniforms;
  /** Materials whose blending flips additive (dark) ↔ normal (light). */
  additive: THREE.ShaderMaterial[];
}

export interface FestiveFrame {
  dt: number;
  time: number;
  reduced: boolean;
  themeMix: number;
  warp: number;
  worldFade: number;
  aspect: number;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

export class FestiveLayer {
  /** Smoothed festive amount (0..1), read by the main scene for aurora / planet. */
  public mix = 0;

  private readonly camera: THREE.PerspectiveCamera;
  private readonly simplex: SimplexNoise;
  private readonly ridge: RidgeOptions;

  private readonly dark = {} as Record<ColorKey, THREE.Color>;
  private readonly light = {} as Record<ColorKey, THREE.Color>;
  private readonly col = {} as Record<ColorKey, THREE.Color>;
  private appliedTheme = -1;

  private readonly snow: THREE.Points;
  private readonly snowU: Uniforms;
  private readonly pines: THREE.InstancedMesh;
  private readonly pinesMirror: THREE.InstancedMesh;
  private readonly mound: THREE.InstancedMesh;
  private readonly pineU: Uniforms;
  private readonly lights: THREE.Points;
  private readonly lightsU: Uniforms;
  private readonly lightPos: THREE.BufferAttribute;
  private readonly lightBase: THREE.BufferAttribute;
  private readonly lightSize: THREE.BufferAttribute;
  private readonly bigLights: Float32Array; // local (x, y, z) per big-tree light, star last
  private readonly bigStart: number;
  private readonly bigIndex: number;
  private readonly sleigh: THREE.Mesh;
  private readonly sleighU: Uniforms;
  private readonly sleighTex: THREE.CanvasTexture;
  private readonly trail: THREE.Points;
  private readonly trailU: Uniforms;

  private readonly m4 = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly v = new THREE.Vector3();
  private readonly sv = new THREE.Vector3();

  // sleigh state
  private lastTrigger: number;
  private queued = 0;
  private flying = false;
  private sleighT = 0;
  private dir = -1;
  private autoClock = 0;
  private nextAuto = 6;
  private first = true;

  constructor(o: FestiveInit) {
    this.camera = o.camera;
    this.simplex = o.simplex;
    this.ridge = o.nearRidge;
    this.lastTrigger = 0;
    for (const key of Object.keys(COLORS) as ColorKey[]) {
      this.dark[key] = new THREE.Color(COLORS[key][0]);
      this.light[key] = new THREE.Color(COLORS[key][1]);
      this.col[key] = new THREE.Color(COLORS[key][0]);
    }
    const rng = createRng(20261225);
    const lo = o.lowTier;
    const t = o.terrain;

    /* ------------------------------------------------------------- snow */
    const box = new THREE.Vector3(62, 36, 56);
    this.snowU = {
      uTime: { value: 0 },
      uPixelRatio: { value: o.pixelRatio },
      uCenter: { value: new THREE.Vector3() },
      uBox: { value: box },
      uColor: { value: this.col.flake },
      uOpacity: { value: 0 },
      uBokehAmt: { value: 0.28 },
    };
    const snowMat = new THREE.ShaderMaterial({
      vertexShader: SNOW_VERT,
      fragmentShader: SNOW_FRAG,
      uniforms: this.snowU,
      transparent: true,
      depthWrite: false,
    });
    o.additive.push(snowMat);
    this.snow = new THREE.Points(buildSnow(lo ? 900 : 2400, box, rng), snowMat);
    this.snow.frustumCulled = false;
    this.snow.renderOrder = 6;
    this.snow.visible = false;
    o.scene.add(this.snow);

    /* ----------------------------------------------------------- forest */
    this.pineU = {
      uPine: { value: this.col.pine },
      uSnow: t.uSnow,
      uSkyLight: t.uSkyLight,
      uGroundLight: t.uGroundLight,
      uMoonDir: t.uMoonDir,
      uMoonCol: t.uMoonCol,
      uFogCol: t.uFogCol,
      uCamPos: t.uCamPos,
      uFogNear: t.uFogNear,
      uFogFar: t.uFogFar,
      uWorldFade: t.uWorldFade,
      uWarm: { value: this.col.warm },
      uWarmPos: { value: new THREE.Vector3() },
      uWarmAmt: { value: 0 },
      uGrow: { value: 0 },
      uTime: { value: 0 },
    };
    const pineMat = new THREE.ShaderMaterial({
      vertexShader: PINE_VERT,
      fragmentShader: PINE_FRAG,
      uniforms: this.pineU,
      side: THREE.DoubleSide,
    });

    const spots = this.placeTrees(rng, lo ? 70 : 150, lo ? 8 : 14);
    const count = spots.length / 4 + 1; // + the big tree
    this.bigIndex = count - 1;
    const pineGeo = buildPine(rng);
    const tint = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      tint[i * 3] = rng();
      tint[i * 3 + 1] = i === this.bigIndex ? 1 : 0.6 + rng() * 0.4;
      tint[i * 3 + 2] = rng();
    }
    pineGeo.setAttribute("aTint", new THREE.InstancedBufferAttribute(tint, 3));
    this.pines = new THREE.InstancedMesh(pineGeo, pineMat, count);
    this.pinesMirror = new THREE.InstancedMesh(pineGeo, pineMat, count);
    for (let i = 0; i < count - 1; i++) {
      const x = spots[i * 4];
      const y = spots[i * 4 + 1];
      const z = spots[i * 4 + 2];
      const s = spots[i * 4 + 3];
      this.q.setFromAxisAngle(this.v.set(0, 1, 0), rng() * Math.PI * 2);
      this.m4.compose(this.v.set(x, y, z), this.q, this.sv.set(s, s * (0.9 + rng() * 0.25), s));
      this.pines.setMatrixAt(i, this.m4);
      this.pinesMirror.setMatrixAt(i, this.m4);
    }
    this.pinesMirror.scale.y = -1;
    for (const m of [this.pines, this.pinesMirror]) {
      m.frustumCulled = false;
      m.visible = false;
      o.ground.add(m);
    }
    this.pines.renderOrder = 3;

    // little snowy islet under the big tree, used when the ground there is under water
    const moundGeo = new THREE.IcosahedronGeometry(1, 1).toNonIndexed();
    moundGeo.deleteAttribute("uv");
    moundGeo.computeVertexNormals();
    moundGeo.setAttribute("aSnow", new THREE.BufferAttribute(new Float32Array(moundGeo.attributes.position.count).fill(1), 1));
    moundGeo.setAttribute("aTint", new THREE.InstancedBufferAttribute(new Float32Array([0.5, 0.92, 0]), 3));
    this.mound = new THREE.InstancedMesh(moundGeo, pineMat, 1);
    this.mound.frustumCulled = false;
    this.mound.visible = false;
    o.ground.add(this.mound);

    /* ---------------------------------------------------- fairy lights */
    const bigN = lo ? 46 : 84;
    const smallTrees = Math.min(lo ? 8 : 16, count - 1);
    const perSmall = 4;
    const total = smallTrees * perSmall + bigN + 1;
    const pos = new Float32Array(total * 3);
    const base = new Float32Array(total);
    const size = new Float32Array(total);
    const phase = new Float32Array(total);
    const kind = new Float32Array(total);
    const color = new Float32Array(total * 3);
    const c = new THREE.Color();
    // nearest small trees get a few warm bulbs
    const order = Array.from({ length: count - 1 }, (_, i) => i).sort(
      (a, b) => spots[b * 4 + 2] - spots[a * 4 + 2],
    );
    let k = 0;
    for (let n = 0; n < smallTrees; n++) {
      const i = order[n];
      const x = spots[i * 4];
      const y = spots[i * 4 + 1];
      const z = spots[i * 4 + 2];
      const s = spots[i * 4 + 3];
      for (let j = 0; j < perSmall; j++) {
        const hy = 0.8 + rng() * 2.4;
        const r = coneRadius(hy) * 1.04;
        const a = rng() * Math.PI * 2;
        pos[k * 3] = x + Math.cos(a) * r * s;
        pos[k * 3 + 1] = y + hy * s;
        pos[k * 3 + 2] = z + Math.sin(a) * r * s;
        base[k] = y;
        size[k] = 4.2 * Math.max(0.8, s);
        c.set(BULBS[Math.floor(rng() * BULBS.length)]);
        color.set([c.r, c.g, c.b], k * 3);
        phase[k] = rng();
        k++;
      }
    }
    this.bigStart = k;
    this.bigLights = new Float32Array((bigN + 1) * 3);
    for (let j = 0; j <= bigN; j++) {
      const idx = k + j;
      if (j === bigN) {
        this.bigLights.set([0, TREE_HEIGHT + 0.05, 0], j * 3);
        kind[idx] = 1;
        c.copy(this.col.star);
      } else {
        const tt = j / bigN;
        const hy = 0.78 + tt * 2.62;
        const r = coneRadius(hy) * 1.06;
        const a = tt * Math.PI * 2 * 6.5;
        this.bigLights.set([Math.cos(a) * r, hy, Math.sin(a) * r], j * 3);
        c.set(BULBS[j % BULBS.length]);
      }
      color.set([c.r, c.g, c.b], idx * 3);
      phase[idx] = rng();
    }
    const lgeo = new THREE.BufferGeometry();
    this.lightPos = new THREE.BufferAttribute(pos, 3);
    this.lightBase = new THREE.BufferAttribute(base, 1);
    this.lightSize = new THREE.BufferAttribute(size, 1);
    lgeo.setAttribute("position", this.lightPos);
    lgeo.setAttribute("aBase", this.lightBase);
    lgeo.setAttribute("aSize", this.lightSize);
    lgeo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
    lgeo.setAttribute("aKind", new THREE.BufferAttribute(kind, 1));
    lgeo.setAttribute("aColor", new THREE.BufferAttribute(color, 3));
    this.lightsU = {
      uTime: { value: 0 },
      uPixelRatio: { value: o.pixelRatio },
      uGrow: { value: 0 },
      uCamPos: t.uCamPos,
      uFogNear: t.uFogNear,
      uFogFar: t.uFogFar,
      uWorldFade: t.uWorldFade,
      uOpacity: { value: 0 },
      uGlow: { value: 1 },
    };
    const lightsMat = new THREE.ShaderMaterial({
      vertexShader: LIGHTS_VERT,
      fragmentShader: LIGHTS_FRAG,
      uniforms: this.lightsU,
      transparent: true,
      depthWrite: false,
    });
    o.additive.push(lightsMat);
    this.lights = new THREE.Points(lgeo, lightsMat);
    this.lights.frustumCulled = false;
    this.lights.renderOrder = 7;
    this.lights.visible = false;
    o.ground.add(this.lights);

    /* ----------------------------------------------------------- sleigh */
    this.sleighTex = new THREE.CanvasTexture(drawSleigh());
    this.sleighTex.generateMipmaps = true;
    this.sleighTex.minFilter = THREE.LinearMipmapLinearFilter;
    this.sleighU = {
      uMap: { value: this.sleighTex },
      uBody: { value: this.col.sleighBody },
      uRim: { value: this.col.sleighRim },
      uNose: { value: this.col.nose },
      uAlpha: { value: 0 },
      uRimAmt: { value: 0.6 },
    };
    this.sleigh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        vertexShader: SLEIGH_VERT,
        fragmentShader: SLEIGH_FRAG,
        uniforms: this.sleighU,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    this.sleigh.renderOrder = 61;
    this.sleigh.frustumCulled = false;
    this.sleigh.visible = false;

    const trailN = lo ? 70 : 140;
    const lag = new Float32Array(trailN);
    const rnd = new Float32Array(trailN * 3);
    for (let i = 0; i < trailN; i++) {
      lag[i] = Math.pow(rng(), 1.15);
      rnd.set([rng(), rng(), rng()], i * 3);
    }
    const tgeo = new THREE.BufferGeometry();
    tgeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(trailN * 3), 3));
    tgeo.setAttribute("aLag", new THREE.BufferAttribute(lag, 1));
    tgeo.setAttribute("aRnd", new THREE.BufferAttribute(rnd, 3));
    this.trailU = {
      uHead: { value: new THREE.Vector3() },
      uBack: { value: new THREE.Vector3(-1, 0, 0) },
      uLen: { value: 30 },
      uTime: { value: 0 },
      uPixelRatio: { value: o.pixelRatio },
      uSize: { value: 7 },
      uGold: { value: this.col.gold },
      uWhite: { value: this.col.goldWhite },
      uOpacity: { value: 0 },
    };
    const trailMat = new THREE.ShaderMaterial({
      vertexShader: TRAIL_VERT,
      fragmentShader: TRAIL_FRAG,
      uniforms: this.trailU,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    o.additive.push(trailMat);
    this.trail = new THREE.Points(tgeo, trailMat);
    this.trail.renderOrder = 60;
    this.trail.frustumCulled = false;
    this.trail.visible = false;
    // the sleigh flies in camera space so it crosses the view in any act
    this.camera.add(this.sleigh, this.trail);

    this.layout(o.aspect);
  }

  /** Request state from the shared bridge at construction so stale counts don't fire. */
  public syncTrigger(value: number): void {
    this.lastTrigger = value;
  }

  public resize(aspect: number, pixelRatio: number): void {
    this.snowU.uPixelRatio.value = pixelRatio;
    this.lightsU.uPixelRatio.value = pixelRatio;
    this.trailU.uPixelRatio.value = pixelRatio;
    this.layout(aspect);
  }

  /** Is a sleigh flight playing (keeps the loop at full rate)? */
  public get busy(): boolean {
    return this.flying || (this.mix > 0.001 && this.mix < 0.999);
  }

  public update(s: DimensionState, f: FestiveFrame): void {
    const target = s.festive ? 1 : 0;
    if (f.reduced || this.first) this.mix = target;
    else if (this.mix !== target) {
      const step = f.dt / 1.4;
      this.mix = target > this.mix ? Math.min(target, this.mix + step) : Math.max(target, this.mix - step);
    }
    this.first = false;
    const m = this.mix * this.mix * (3 - 2 * this.mix);

    if (Math.abs(f.themeMix - this.appliedTheme) > 1e-4) {
      this.appliedTheme = f.themeMix;
      for (const key of Object.keys(COLORS) as ColorKey[]) {
        this.col[key].lerpColors(this.light[key], this.dark[key], f.themeMix);
      }
      const darkish = f.themeMix;
      this.lightsU.uGlow.value = 0.35 + 0.65 * darkish;
      this.sleighU.uRimAmt.value = 0.3 + 0.35 * darkish;
      this.snowU.uBokehAmt.value = 0.12 + 0.16 * darkish;
    }

    // snow: thick in the hero and through the passage, gone in orbit
    const snowAmt = m * (1 - smoothstep(0.5, 0.86, f.warp));
    this.snow.visible = snowAmt > 0.002;
    if (this.snow.visible) {
      this.snowU.uTime.value = f.time;
      this.v.set(0, 1.5, -22).applyQuaternion(this.camera.quaternion);
      (this.snowU.uCenter.value as THREE.Vector3).copy(this.camera.position).add(this.v);
      this.snowU.uOpacity.value = snowAmt * (0.8 + 0.1 * f.themeMix);
    }

    // forest grows out of the snow
    const grow = m;
    const forest = grow > 0.002 && f.worldFade > 0.001;
    this.pines.visible = forest;
    this.pinesMirror.visible = forest;
    this.mound.visible = forest && this.moundNeeded;
    this.lights.visible = forest;
    if (forest) {
      this.pineU.uGrow.value = grow;
      this.pineU.uTime.value = f.time;
      this.pineU.uWarmAmt.value = m * (0.1 + 0.2 * f.themeMix);
      this.lightsU.uGrow.value = grow;
      this.lightsU.uTime.value = f.time;
      this.lightsU.uOpacity.value = smoothstep(0.4, 1, m);
    }

    // sleigh: one flight per trigger increment, plus a periodic fly-by in the hero
    if (s.sleighTrigger !== this.lastTrigger) {
      const more = s.sleighTrigger > this.lastTrigger;
      this.lastTrigger = s.sleighTrigger;
      if (more && s.festive && !f.reduced) this.queued = Math.min(2, this.queued + 1);
    }
    if (!f.reduced && s.festive && this.mix > 0.5 && f.warp < 0.2) {
      this.autoClock += f.dt;
      if (this.autoClock >= this.nextAuto) {
        this.queued = Math.max(this.queued, 1);
        this.nextAuto = this.autoClock + 40;
      }
    }
    if (f.reduced || !s.festive) this.queued = 0;
    if (!this.flying && this.queued > 0) {
      this.queued--;
      this.flying = true;
      this.sleighT = 0;
      this.dir = -this.dir;
    }
    if (this.flying) {
      const duration = f.aspect < 0.9 ? 6.5 : 9;
      this.sleighT += f.dt / duration;
      if (this.sleighT >= 1 || f.reduced) this.flying = false;
    }
    this.sleigh.visible = this.flying;
    this.trail.visible = this.flying;
    if (this.flying) this.poseSleigh(f, m);
  }

  public dispose(): void {
    this.sleighTex.dispose();
  }

  /* ----------------------------------------------------------------------- */

  private moundNeeded = false;

  private poseSleigh(f: FestiveFrame, m: number): void {
    const D = 90;
    const halfH = D * Math.tan((this.camera.fov * DEG) / 2);
    const halfW = halfH * f.aspect;
    const width = Math.min(38, Math.max(14, 0.5 * halfW));
    const height = width / 4;
    const u = this.sleighT;
    const dir = this.dir;
    const x = (-halfW - width * 0.65 + (2 * halfW + width * 1.3) * u) * dir;
    const yBase = halfH * (f.aspect < 0.9 ? 0.7 : 0.6);
    const y = yBase + halfH * 0.08 * Math.sin(Math.PI * u) + Math.sin(f.time * 5.5) * height * 0.035;
    const rot = 0.07 * Math.cos(Math.PI * u) * dir;
    this.sleigh.position.set(x, y, -D);
    this.sleigh.scale.set(width * dir, height, 1);
    this.sleigh.rotation.set(0, 0, rot);
    const fade = smoothstep(0, 0.04, u) * (1 - smoothstep(0.96, 1, u)) * m;
    this.sleighU.uAlpha.value = fade;

    const tu = this.trailU;
    const ca = Math.cos(rot);
    const sa = Math.sin(rot);
    // rear of the sleigh, rotated with the bank
    const lx = -0.46 * width * dir;
    const ly = -0.16 * height;
    (tu.uHead.value as THREE.Vector3).set(x + lx * ca - ly * sa, y + lx * sa + ly * ca, -D + 0.1);
    (tu.uBack.value as THREE.Vector3).set(-dir * ca, -dir * sa - 0.04, 0).normalize();
    tu.uLen.value = width * 1.7;
    tu.uTime.value = f.time;
    tu.uSize.value = 18 * (width / 30);
    tu.uOpacity.value = fade;
  }

  /** Big fairy-lit tree: right of centre, low in the frame, on solid ground when possible. */
  private layout(aspect: number): void {
    const fov = aspect < 0.8 ? 60 : 50;
    const tanH = Math.tan((fov * DEG) / 2);
    const camZ = 12;
    const frac = aspect < 0.9 ? 0.84 : 0.62;
    let best = { x: 0, z: -50, h: -1, d: 62 };
    for (let d = 46; d <= 104; d += 3) {
      const z = camZ - d;
      const zl = z - this.ridge.z;
      if (zl < -22 || zl > 22) continue;
      const x = frac * tanH * aspect * d;
      const h = ridgeHeight(this.simplex, this.ridge, x, zl);
      if (h > 0.35 && h < 4.5) {
        best = { x, z, h, d };
        break;
      }
      if (h > best.h) best = { x, z, h, d };
    }
    const baseY = Math.max(best.h, 0.3);
    this.moundNeeded = best.h < 0.3;
    const viewH = 2 * tanH * best.d;
    const s = (viewH * (aspect < 0.9 ? 0.095 : 0.2)) / TREE_HEIGHT;
    this.q.identity();
    this.m4.compose(this.v.set(best.x, baseY - 0.15, best.z), this.q, this.sv.set(s, s, s));
    this.pines.setMatrixAt(this.bigIndex, this.m4);
    this.pinesMirror.setMatrixAt(this.bigIndex, this.m4);
    this.pines.instanceMatrix.needsUpdate = true;
    this.pinesMirror.instanceMatrix.needsUpdate = true;
    this.m4.compose(this.v.set(best.x, -0.35, best.z), this.q, this.sv.set(s * 1.25, 0.75, s * 1.05));
    this.mound.setMatrixAt(0, this.m4);
    this.mound.instanceMatrix.needsUpdate = true;
    (this.pineU.uWarmPos.value as THREE.Vector3).set(best.x, baseY + 1.8 * s, best.z);

    const n = this.bigLights.length / 3;
    for (let j = 0; j < n; j++) {
      const idx = this.bigStart + j;
      this.lightPos.setXYZ(
        idx,
        best.x + this.bigLights[j * 3] * s,
        baseY - 0.15 + this.bigLights[j * 3 + 1] * s,
        best.z + this.bigLights[j * 3 + 2] * s,
      );
      this.lightBase.setX(idx, baseY);
      this.lightSize.setX(idx, j === n - 1 ? 11 * s : 5 * s);
    }
    this.lightPos.needsUpdate = true;
    this.lightBase.needsUpdate = true;
    this.lightSize.needsUpdate = true;
  }

  /** Returns packed [x, y, z, scale] per tree on the foothills and shore outcrops. */
  private placeTrees(rng: () => number, ridgeCount: number, shoreCount: number): number[] {
    const out: number[] = [];
    const H = (x: number, zl: number) => ridgeHeight(this.simplex, this.ridge, x, zl);
    let tries = 0;
    let placed = 0;
    while (placed < ridgeCount && tries < 6000) {
      tries++;
      const side = rng() < 0.5 ? -1 : 1;
      const x = side * (20 + rng() * 120);
      const zl = -6 + rng() * 26;
      const h = H(x, zl);
      if (h < 0.3 || h > 7) continue;
      const slope = Math.hypot(H(x + 1, zl) - H(x - 1, zl), H(x, zl + 1) - H(x, zl - 1)) * 0.5;
      if (slope > 0.85) continue;
      const near = 1 - Math.min(1, Math.abs(x) / 140);
      out.push(x, h - 0.2, zl + this.ridge.z, (0.8 + rng() * 0.8) * (0.85 + 0.3 * near));
      placed++;
    }
    tries = 0;
    placed = 0;
    while (placed < shoreCount && tries < 3000) {
      tries++;
      const side = rng() < 0.5 ? -1 : 1;
      const x = side * (10 + rng() * 26);
      const zl = -10 + rng() * 11;
      const h = foregroundHeight(this.simplex, x, zl);
      if (h < 0.45) continue;
      out.push(x, h - 0.15, zl + 4, 0.5 + rng() * 0.35);
      placed++;
    }
    return out;
  }
}

/* ------------------------------------------------------------------------- */
/* Geometry + texture builders                                               */
/* ------------------------------------------------------------------------- */

const TIERS = [
  { y0: 0.55, h: 1.55, r: 1.0 },
  { y0: 1.35, h: 1.35, r: 0.78 },
  { y0: 2.1, h: 1.25, r: 0.54 },
];

/** Approximate outer radius of the tiered cone at height y (model units). */
function coneRadius(y: number): number {
  let r = 0.05;
  for (const t of TIERS) {
    const v = (y - t.y0) / t.h;
    if (v >= 0 && v <= 1) r = Math.max(r, t.r * (1 - v));
  }
  return r;
}

function buildPine(rng: () => number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const trunk = new THREE.CylinderGeometry(0.1, 0.14, 0.7, 5, 1).toNonIndexed();
  trunk.translate(0, 0.35, 0);
  parts.push(trunk);
  for (const t of TIERS) {
    const g = new THREE.ConeGeometry(t.r, t.h, 8, 2).toNonIndexed();
    g.rotateY(rng() * Math.PI);
    g.translate(0, t.y0 + t.h / 2, 0);
    parts.push(g);
  }
  for (const p of parts) p.deleteAttribute("uv");
  const geo = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  if (!geo) throw new Error("pine merge failed");
  geo.computeVertexNormals();

  const pos = geo.attributes.position;
  const snow = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i += 3) {
    const cy = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;
    let v = 0;
    if (cy > 0.75) {
      // which tier, and how high on it
      let rel = 0;
      for (const t of TIERS) {
        const r = (cy - t.y0) / t.h;
        if (r >= 0 && r <= 1) rel = Math.max(rel, r);
      }
      const r = rng();
      v = rel > 0.5 ? (r < 0.78 ? 1 : 0) : r < 0.14 ? 0.85 : 0;
    }
    snow[i] = v;
    snow[i + 1] = v;
    snow[i + 2] = v;
  }
  geo.setAttribute("aSnow", new THREE.BufferAttribute(snow, 1));
  return geo;
}

function buildSnow(count: number, box: THREE.Vector3, rng: () => number): THREE.BufferGeometry {
  const position = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const phase = new Float32Array(count);
  const bokeh = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    position[i * 3] = (rng() - 0.5) * box.x;
    position[i * 3 + 1] = (rng() - 0.5) * box.y;
    position[i * 3 + 2] = (rng() - 0.5) * box.z;
    const b = rng() < 0.05 ? 1 : 0;
    bokeh[i] = b;
    size[i] = b ? 1.5 + rng() * 1.2 : 0.9 + Math.pow(rng(), 2) * 1.6;
    phase[i] = rng();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  geo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
  geo.setAttribute("aBokeh", new THREE.BufferAttribute(bokeh, 1));
  return geo;
}

/**
 * Santa's sleigh + five reindeer facing right, drawn into a data canvas:
 * R = silhouette, G = soft outer glow (rim), B = Rudolph's nose.
 */
function drawSleigh(): HTMLCanvasElement {
  const W = 1024;
  const Hc = 256;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = Hc;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, Hc);
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const deer = [
    { x: 392, y: 150, s: 0.74 },
    { x: 512, y: 140, s: 0.74 },
    { x: 632, y: 128, s: 0.74 },
    { x: 752, y: 116, s: 0.74 },
    { x: 872, y: 104, s: 0.76 },
  ];

  const shapes = (style: string, extra: number) => {
    ctx.fillStyle = style;
    ctx.strokeStyle = style;

    // reins from Santa's hands through every harness
    ctx.lineWidth = 2.2 + extra;
    ctx.beginPath();
    ctx.moveTo(248, 136);
    for (const d of deer) ctx.quadraticCurveTo(d.x - 40 * d.s, d.y + 4, d.x + 30 * d.s, d.y - 6 * d.s);
    ctx.stroke();

    // sleigh runner with a front curl
    ctx.lineWidth = 6 + extra;
    ctx.beginPath();
    ctx.moveTo(34, 196);
    ctx.quadraticCurveTo(40, 214, 74, 214);
    ctx.lineTo(250, 214);
    ctx.quadraticCurveTo(306, 214, 302, 178);
    ctx.stroke();
    ctx.lineWidth = 4 + extra;
    for (const sx of [96, 170, 236]) {
      ctx.beginPath();
      ctx.moveTo(sx, 200);
      ctx.lineTo(sx + 4, 214);
      ctx.stroke();
    }

    // sleigh body: tall curled back, low scooped front
    ctx.beginPath();
    ctx.moveTo(60, 202);
    ctx.lineTo(248, 202);
    ctx.quadraticCurveTo(288, 198, 284, 152);
    ctx.quadraticCurveTo(280, 134, 262, 142);
    ctx.lineTo(238, 166);
    ctx.lineTo(126, 166);
    ctx.quadraticCurveTo(98, 118, 70, 124);
    ctx.quadraticCurveTo(46, 130, 54, 166);
    ctx.closePath();
    ctx.fill();
    if (extra) ctx.stroke();

    // gift sack
    ctx.beginPath();
    ctx.ellipse(112, 140, 36, 32, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(100, 106, 9, 7, 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Santa: body, head, drooping hat with pom-pom, arm on the reins
    ctx.beginPath();
    ctx.ellipse(192, 146, 31, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(206, 106, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(190, 101);
    ctx.lineTo(223, 97);
    ctx.quadraticCurveTo(214, 70, 176, 70);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(173, 72, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 10 + extra;
    ctx.beginPath();
    ctx.moveTo(206, 132);
    ctx.lineTo(246, 138);
    ctx.stroke();
    // beard
    ctx.beginPath();
    ctx.ellipse(214, 120, 10, 12, 0.3, 0, Math.PI * 2);
    ctx.fill();

    // reindeer in a flying gallop
    for (const d of deer) {
      const { x, y, s } = d;
      ctx.beginPath();
      ctx.ellipse(x, y, 50 * s, 17 * s, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + 32 * s, y - 10 * s);
      ctx.lineTo(x + 54 * s, y - 38 * s);
      ctx.lineTo(x + 68 * s, y - 32 * s);
      ctx.lineTo(x + 48 * s, y + 2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x + 66 * s, y - 38 * s, 13 * s, 8 * s, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x + 78 * s, y - 32 * s, 7 * s, 5 * s, 0.3, 0, Math.PI * 2);
      ctx.fill();
      // ear
      ctx.beginPath();
      ctx.moveTo(x + 58 * s, y - 44 * s);
      ctx.lineTo(x + 50 * s, y - 50 * s);
      ctx.lineTo(x + 56 * s, y - 40 * s);
      ctx.closePath();
      ctx.fill();
      // antlers
      ctx.lineWidth = 3.4 * s + extra;
      for (const off of [0, -7]) {
        ctx.beginPath();
        ctx.moveTo(x + (62 + off) * s, y - 45 * s);
        ctx.quadraticCurveTo(x + (54 + off) * s, y - 66 * s, x + (40 + off) * s, y - 74 * s);
        ctx.moveTo(x + (57 + off) * s, y - 58 * s);
        ctx.lineTo(x + (66 + off) * s, y - 70 * s);
        ctx.moveTo(x + (49 + off) * s, y - 67 * s);
        ctx.lineTo(x + (52 + off) * s, y - 80 * s);
        ctx.stroke();
      }
      // legs: front reaching forward, back stretched behind
      ctx.lineWidth = 6.5 * s + extra;
      const legs: [number, number, number, number, number, number][] = [
        [34, 8, 60, 20, 76, 14],
        [28, 10, 48, 30, 60, 34],
        [-36, 6, -62, 16, -82, 12],
        [-30, 10, -54, 28, -70, 32],
      ];
      for (const [ax, ay, bx, by, cx, cy] of legs) {
        ctx.beginPath();
        ctx.moveTo(x + ax * s, y + ay * s);
        ctx.lineTo(x + bx * s, y + by * s);
        ctx.lineTo(x + cx * s, y + cy * s);
        ctx.stroke();
      }
      // tail
      ctx.beginPath();
      ctx.ellipse(x - 50 * s, y - 8 * s, 8 * s, 5 * s, -0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  // G: soft glow (drawn wider + blurred)
  ctx.shadowColor = "rgb(0,255,0)";
  ctx.shadowBlur = 16;
  shapes("rgb(0,255,0)", 5);
  // R: crisp silhouette
  ctx.shadowBlur = 0;
  ctx.shadowColor = "transparent";
  shapes("rgb(255,0,0)", 0);
  // B: Rudolph's glowing nose
  const lead = deer[deer.length - 1];
  ctx.shadowColor = "rgb(0,0,255)";
  ctx.shadowBlur = 18;
  ctx.fillStyle = "rgb(0,0,255)";
  ctx.beginPath();
  ctx.arc(lead.x + 84 * lead.s, lead.y - 33 * lead.s, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fill();
  return canvas;
}
