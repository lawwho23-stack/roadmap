import * as THREE from "three";
import { SimplexNoise } from "three/examples/jsm/math/SimplexNoise.js";
import {
  buildForeground,
  buildMotes,
  buildOval,
  buildRibbons,
  buildRidge,
  buildShellParticles,
  buildStars,
  createRng,
  mergeTerrain,
  buildRings,
  type RibbonDef,
  type RidgeOptions,
} from "./aurora-geometry";
import { FestiveLayer } from "./festive-layer";
import {
  ATMO_FRAG,
  ATMO_VERT,
  BIOME_FRAG,
  BIOME_VERT,
  MOTE_FRAG,
  MOTE_VERT,
  PLANET_FRAG,
  PLANET_VERT,
  RIBBON_FRAG,
  RIBBON_VERT,
  SKY_FRAG,
  SKY_VERT,
  STAR_FRAG,
  STAR_VERT,
  TERRAIN_FRAG,
  TERRAIN_VERT,
  WATER_FRAG,
  WATER_VERT,
} from "./aurora-shaders";
import { dimensionState } from "./dimension-state";

/**
 * "Aurora Terra" background scene.
 *
 * Act I (hero)   — polar night over an icy fjord: aurora curtains, faceted ridges,
 *                  mirror-like water, stars and drifting diamond dust.
 * Act II (warp)  — the camera rises off the ridge, through the curtains, into orbit.
 * Act III (realm)— a living planet; the biome of the active level (Glacier, Ocean &
 *                  Boreal Forest, Aurora Crystal) turns to face the camera.
 * Festive        — optional "Aurora Christmas" layer (snow, pines, fairy lights, sleigh,
 *                  crimson aurora fringe, planet snow cap) — see festive-layer.ts.
 */
export interface DimensionSceneOptions {
  isDark?: boolean;
  reducedMotion?: boolean;
}

type Pair = readonly [dark: string, light: string];
type Triple = readonly [string, string, string];

const DEG = Math.PI / 180;
const PLANET_RADIUS = 10;
const HERO_POS = new THREE.Vector3(0, 1.6, 12);
const HERO_PITCH = Math.atan2(5.4, 52);
const END_POS = new THREE.Vector3(0, 34, -20);
const END_PITCH = -28 * DEG;
/** Biome longitudes: 63° apart so the overview can show all three at once (L2 in the middle). */
const LEVEL_LON = [0, 1.1, 2.2] as const;
/** Lat offsets from the camera-facing latitude: Glacier north, Ocean mid, Aurora Crystal south. */
const LEVEL_LAT = [0.42, 0, -0.36] as const;
const FROZEN_TIME = 18.5;
const UP = new THREE.Vector3(0, 1, 0);
const FWD = new THREE.Vector3(0, 0, 1);

interface Frame {
  nx: number;
  ny: number;
  d: number;
  dim: number;
}

/** Colour uniforms lerped between the "Aurora Night" and "Arctic Day" themes. */
const THEME_COLORS = {
  skyZenith: ["#03060F", "#C9DEF1"],
  skyMid: ["#071327", "#E6F0F8"],
  skyHorizon: ["#0B2232", "#FBEFF4"],
  skyGlow: ["#0A2E30", "#FFE6EF"],
  skyHaze: ["#1B7A68", "#9ED9CB"],
  skySun: ["#000000", "#FFE3EE"],
  space: ["#02040A", "#DCE8F4"],
  milky: ["#3A4C6A", "#000000"],
  auroraLow: ["#4BF0A8", "#059669"],
  auroraMid: ["#3FE0D0", "#0891B2"],
  auroraHigh: ["#8B8CFF", "#6D5DF0"],
  auroraTop: ["#FF9EC4", "#BE3A6E"],
  rock: ["#050B16", "#8FAEC4"],
  ice: ["#0E1D33", "#C3D9E8"],
  snow: ["#9FC2D6", "#FFFFFF"],
  skyLight: ["#1C3646", "#F2F8FC"],
  groundLight: ["#04080F", "#AFC6D6"],
  moonCol: ["#2A4468", "#FFF2E8"],
  rim: ["#127A63", "#5FB7D0"],
  waterDeep: ["#030913", "#DCE9F2"],
  waterSheen: ["#3FE0D0", "#FFFFFF"],
  mote: ["#DFF6FF", "#7FA9C4"],
  ice2: ["#A9CFDD", "#F4FBFF"],
  iceCrack: ["#5FC8E8", "#7FB4D0"],
  ocean: ["#06324A", "#7CC4E0"],
  forest: ["#13493A", "#3F7A5E"],
  coast: ["#6FE3FF", "#0891B2"],
  crystalGround: ["#1A1236", "#9C8FD6"],
  crystalGlow: ["#A99BFF", "#6D5DF0"],
  ringLow: ["#A99BFF", "#4F35C9"],
  ringMid: ["#8B8CFF", "#5B45D6"],
  ringHigh: ["#6FE3FF", "#0E7490"],
  atmo: ["#6FE3FF", "#8FD3F0"],
  fringe: ["#FF3D6E", "#BE123C"],
  glint: ["#FFD27A", "#B7791F"],
} as const satisfies Record<string, Pair>;

/** Colours that also depend on the active level (L1 / L2 / L3). */
const LEVEL_COLORS = {
  accent: [
    ["#4BF0A8", "#6FE3FF", "#A99BFF"],
    ["#047857", "#0369A1", "#5B45D6"],
  ],
  nebula: [
    ["#0E3B33", "#0B2E45", "#2A1B4D"],
    ["#CDE9DF", "#CBE1F1", "#DCD3F5"],
  ],
  ovalLow: [
    ["#4BF0A8", "#6FE3FF", "#A99BFF"],
    ["#059669", "#0369A1", "#5B45D6"],
  ],
  ovalMid: [
    ["#3FE0D0", "#3FE0D0", "#8B8CFF"],
    ["#0891B2", "#0891B2", "#6D5DF0"],
  ],
  ovalHigh: [
    ["#8B8CFF", "#8B8CFF", "#FF9EC4"],
    ["#6D5DF0", "#6D5DF0", "#BE3A6E"],
  ],
  biomeMote: [
    ["#E6F7FF", "#6FE3FF", "#B9A8FF"],
    ["#7FA9C4", "#0891B2", "#6D5DF0"],
  ],
} as const satisfies Record<string, readonly [Triple, Triple]>;

/** Scalar settings per theme: [dark, light]. */
const THEME_SCALARS = {
  auroraIntensity: [2.4, 0.6],
  hazeAmt: [0.16, 0.08],
  sunAmt: [0, 1],
  milky: [1, 0],
  starOpacity: [1, 0],
  waterAlpha: [0.64, 0.8],
  moteOpacity: [0.5, 0.35],
  nightLift: [0.03, 0.3],
  atmoIntensity: [0.9, 0.55],
  nebulaAmt: [0.9, 0.5],
  centerDim: [0.5, 0.3],
  exposure: [1.0, 0.98],
  ovalIntensity: [1.0, 0.55],
  ringIntensity: [2.8, 2.0],
  biomeOpacity: [0.85, 0.5],
} as const satisfies Record<string, readonly [number, number]>;

type ThemeColorKey = keyof typeof THEME_COLORS;
type LevelColorKey = keyof typeof LEVEL_COLORS;
type ScalarKey = keyof typeof THEME_SCALARS;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

function wrapAngle(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

function detectLowTier(): boolean {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const coarse = typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
  return (
    window.innerWidth < 768 ||
    coarse ||
    (nav.hardwareConcurrency ?? 8) <= 4 ||
    (nav.deviceMemory ?? 8) <= 4
  );
}

type Uniforms = Record<string, THREE.IUniform>;

export class DimensionScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly lowTier: boolean;
  private readonly dprCap: number;

  private isDark: boolean;
  private reducedMotion: boolean;
  private disposed = false;
  private rafId: number | null = null;
  private width = 1;
  private height = 1;
  private aspect = 1;
  private baseFov = 50;
  private pixelRatio = 1;

  // time / loop bookkeeping
  private lastFrame = 0;
  private lastRender = 0;
  private lastInput = 0;
  private elapsed = 0;
  private introT = 0;
  private staticSignature = "";
  private needsStatic = true;
  private lastScroll = -1;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // smoothed state
  private themeMix: number;
  private appliedThemeMix = -1;
  private blendingDark: boolean | null = null;
  private smoothWarp = 0;
  private smoothRealm = 0;
  private planetDim = 1;
  private smoothPX = 0;
  private smoothPY = 0;
  private levelW = new THREE.Vector3(1, 0, 0);
  private spin = 0;
  private prevCamY = HERO_POS.y;
  private stretch = 0;
  private firstFrame = true;

  // colours (uniform values are these exact Color instances)
  private readonly darkColors = {} as Record<ThemeColorKey, THREE.Color>;
  private readonly lightColors = {} as Record<ThemeColorKey, THREE.Color>;
  private readonly col = {} as Record<ThemeColorKey, THREE.Color>;
  private readonly levelSrc = {} as Record<LevelColorKey, THREE.Color[][]>;
  private readonly lvl = {} as Record<LevelColorKey, THREE.Color>;
  private readonly scalar = {} as Record<ScalarKey, number>;
  private readonly tmpColor = new THREE.Color();
  private readonly tmpColor2 = new THREE.Color();

  // scene objects
  private readonly sky: THREE.Mesh;
  private readonly skyU: Uniforms;
  private readonly stars: THREE.Points;
  private readonly starU: Uniforms;
  private readonly world = new THREE.Group();
  private readonly ground = new THREE.Group();
  private readonly terrainU: Uniforms;
  private readonly waterU: Uniforms;
  private readonly ribbons: THREE.Mesh;
  private readonly ribbonMirror: THREE.Mesh;
  private readonly ribbonU: Uniforms;
  private readonly motes: THREE.Points;
  private readonly moteU: Uniforms;

  private readonly planetAnchor = new THREE.Group();
  private readonly planetSpin = new THREE.Group();
  private readonly planetU: Uniforms;
  private readonly atmoU: Uniforms;
  private readonly rings: THREE.Mesh;
  private readonly ringU: Uniforms;
  private readonly oval: THREE.Mesh;
  private readonly ovalU: Uniforms;
  private readonly biomeU: Uniforms;
  private readonly sparks: THREE.Points;
  private readonly sparkU: Uniforms;
  private readonly additiveMaterials: THREE.ShaderMaterial[] = [];
  private readonly festive: FestiveLayer;

  // planet layout (recomputed on resize)
  private readonly planetPos = new THREE.Vector3();
  private readonly planetInvQ = new THREE.Quaternion();
  private readonly endQuat = new THREE.Quaternion();
  private readonly sunDir = new THREE.Vector3();
  private readonly biomeDirs = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  private tanH = Math.tan(24 * DEG);
  private readonly frames: Record<"arrival" | "chapter" | "overview", Frame> = {
    arrival: { nx: 0, ny: 0, d: 34, dim: 1 },
    chapter: { nx: 0, ny: 0, d: 34, dim: 1 },
    overview: { nx: 0, ny: 0, d: 34, dim: 1 },
  };
  private smoothOverview = 0;
  private smoothSettle = 0;

  // scratch (zero allocations in the loop)
  private readonly euler = new THREE.Euler(0, 0, 0, "YXZ");
  private readonly qYaw = new THREE.Quaternion();
  private readonly v1 = new THREE.Vector3();
  private readonly v2 = new THREE.Vector3();
  private readonly levelTarget = new THREE.Vector3();

  constructor(canvas: HTMLCanvasElement, options: DimensionSceneOptions = {}) {
    this.isDark = options.isDark ?? true;
    this.reducedMotion = options.reducedMotion ?? false;
    this.themeMix = this.isDark ? 1 : 0;
    this.lowTier = detectLowTier();
    this.dprCap = this.lowTier ? 1.25 : 1.75;

    const dpr = Math.min(window.devicePixelRatio || 1, this.dprCap);
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: dpr < 1.5,
      alpha: false,
      powerPreference: "high-performance",
      precision: this.lowTier ? "mediump" : "highp",
    });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.pixelRatio = dpr;
    this.renderer.setPixelRatio(dpr);

    this.width = canvas.clientWidth || window.innerWidth || 1;
    this.height = canvas.clientHeight || window.innerHeight || 1;
    this.aspect = this.width / this.height;
    this.baseFov = this.aspect < 0.8 ? 60 : 50;
    this.renderer.setSize(this.width, this.height, false);

    this.camera = new THREE.PerspectiveCamera(this.baseFov, this.aspect, 0.1, 2400);
    this.camera.position.copy(HERO_POS);
    this.endQuat.setFromEuler(this.euler.set(END_PITCH, 0, 0, "YXZ"));

    this.initColors();
    const octaves = this.lowTier ? 3 : 4;
    const rng = createRng(20261212);
    const simplex = new SimplexNoise({ random: createRng(1337) });
    const resolution = new THREE.Vector2(this.width * dpr, this.height * dpr);

    /* ---------------------------------------------------------------- sky */
    this.skyU = {
      uZenith: { value: this.col.skyZenith },
      uMid: { value: this.col.skyMid },
      uHorizon: { value: this.col.skyHorizon },
      uGlow: { value: this.col.skyGlow },
      uHaze: { value: this.col.skyHaze },
      uSun: { value: this.col.skySun },
      uSpaceCol: { value: this.col.space },
      uNebula: { value: this.lvl.nebula },
      uMilkyCol: { value: this.col.milky },
      uSpace: { value: 0 },
      uTime: { value: 0 },
      uHazeAmt: { value: 1 },
      uSunAmt: { value: 0 },
      uNebulaAmt: { value: 0 },
      uMilky: { value: 1 },
      uExposure: { value: 1 },
      uInside: { value: 0 },
      uGroundFade: { value: 0 },
      uInLow: { value: this.col.auroraLow },
      uInHigh: { value: this.col.auroraHigh },
    };
    this.sky = new THREE.Mesh(
      new THREE.SphereGeometry(1000, 48, 24),
      new THREE.ShaderMaterial({
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
        uniforms: this.skyU,
        defines: { OCTAVES: octaves },
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: false,
      }),
    );
    this.sky.renderOrder = -100;
    this.sky.frustumCulled = false;
    this.scene.add(this.sky);

    /* -------------------------------------------------------------- stars */
    this.starU = {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr },
      uHorizonCut: { value: 1 },
      uSizeBoost: { value: 0 },
      uOpacity: { value: 1 },
    };
    const starMat = new THREE.ShaderMaterial({
      vertexShader: STAR_VERT,
      fragmentShader: STAR_FRAG,
      uniforms: this.starU,
      transparent: true,
      depthWrite: false,
    });
    this.additiveMaterials.push(starMat);
    this.stars = new THREE.Points(buildStars(this.lowTier ? 600 : 1500, 900, rng), starMat);
    this.stars.frustumCulled = false;
    this.stars.renderOrder = 3;
    this.scene.add(this.stars);

    /* ------------------------------------------------------------ terrain */
    this.terrainU = {
      uRock: { value: this.col.rock },
      uIce: { value: this.col.ice },
      uSnow: { value: this.col.snow },
      uSkyLight: { value: this.col.skyLight },
      uGroundLight: { value: this.col.groundLight },
      uMoonDir: { value: new THREE.Vector3(0.55, 0.6, 0.35).normalize() },
      uMoonCol: { value: this.col.moonCol },
      uRimCol: { value: this.col.rim },
      uFogCol: { value: new THREE.Color() },
      uCamPos: { value: this.camera.position },
      uFogNear: { value: 40 },
      uFogFar: { value: 300 },
      uWorldFade: { value: 1 },
    };
    const terrainMat = new THREE.ShaderMaterial({
      vertexShader: TERRAIN_VERT,
      fragmentShader: TERRAIN_FRAG,
      uniforms: this.terrainU,
      side: THREE.DoubleSide,
    });
    const lo = this.lowTier;
    const nearRidge: RidgeOptions = {
      width: 300, depth: 50, segX: lo ? 70 : 150, segZ: lo ? 12 : 26,
      height: 13, seed: 3.1, z: -62, channel: 22, freq: 0.018,
    };
    const nearGeo = mergeTerrain([
      buildRidge(simplex, nearRidge),
      buildForeground(simplex, lo ? 50 : 110, lo ? 8 : 16),
    ]);
    const midGeo = buildRidge(simplex, {
      width: 440, depth: 70, segX: lo ? 64 : 140, segZ: lo ? 10 : 22,
      height: 24, seed: 8.4, z: -120, channel: 15, freq: 0.016,
    });
    const farGeo = buildRidge(simplex, {
      width: 640, depth: 90, segX: lo ? 56 : 120, segZ: lo ? 8 : 16,
      height: 38, seed: 15.2, z: -190, channel: 0, freq: 0.011,
    });
    for (const geo of [nearGeo, midGeo, farGeo]) {
      this.ground.add(new THREE.Mesh(geo, terrainMat));
    }
    for (const geo of [nearGeo, midGeo]) {
      const mirror = new THREE.Mesh(geo, terrainMat);
      mirror.scale.y = -1;
      this.ground.add(mirror);
    }
    this.world.add(this.ground);

    /* -------------------------------------------------------------- water */
    this.waterU = {
      uDeep: { value: this.col.waterDeep },
      uFogCol: { value: this.terrainU.uFogCol.value },
      uSheen: { value: this.col.waterSheen },
      uCamPos: { value: this.camera.position },
      uTime: { value: 0 },
      uBaseAlpha: { value: 0.64 },
      uWorldFade: { value: 1 },
    };
    const waterGeo = new THREE.PlaneGeometry(1000, 420, 1, 1);
    waterGeo.rotateX(-Math.PI / 2);
    const water = new THREE.Mesh(
      waterGeo,
      new THREE.ShaderMaterial({
        vertexShader: WATER_VERT,
        fragmentShader: WATER_FRAG,
        uniforms: this.waterU,
        defines: { OCTAVES: 1 },
        transparent: true,
        depthWrite: false,
      }),
    );
    water.position.set(0, 0, -190);
    water.renderOrder = 2;
    this.ground.add(water);

    /* ------------------------------------------------------------ aurora */
    this.ribbonU = {
      uTime: { value: 0 },
      uAmp: { value: 3.6 },
      uNearBoost: { value: 0.6 },
      uSpread: { value: 0 },
      uIntensity: { value: 1 },
      uCenterDim: { value: 0.5 },
      uHemWhite: { value: 0.35 },
      uFestive: { value: 0 },
      uFringe: { value: this.col.fringe },
      uGlint: { value: this.col.glint },
      uCenterWidth: { value: 0.24 },
      uResolution: { value: resolution },
      uLow: { value: this.col.auroraLow },
      uMid: { value: this.col.auroraMid },
      uHigh: { value: this.col.auroraHigh },
      uTop: { value: this.col.auroraTop },
    };
    const ribbonMat = new THREE.ShaderMaterial({
      vertexShader: RIBBON_VERT,
      fragmentShader: RIBBON_FRAG,
      uniforms: this.ribbonU,
      defines: { OCTAVES: octaves },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.additiveMaterials.push(ribbonMat);
    const ribbonGeo = buildRibbons(this.ribbonDefs(), lo ? 90 : 160, lo ? 10 : 22);
    this.ribbons = new THREE.Mesh(ribbonGeo, ribbonMat);
    this.ribbons.renderOrder = 4;
    this.ribbons.frustumCulled = false;
    this.ribbonMirror = new THREE.Mesh(ribbonGeo, ribbonMat);
    this.ribbonMirror.scale.y = -1;
    this.ribbonMirror.renderOrder = 1;
    this.ribbonMirror.frustumCulled = false;
    this.world.add(this.ribbons, this.ribbonMirror);
    this.scene.add(this.world);

    /* ------------------------------------------------------------- motes */
    const box = new THREE.Vector3(52, 34, 52);
    this.moteU = {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr },
      uStretch: { value: 0 },
      uCamPos: { value: this.camera.position },
      uBox: { value: box },
      uColor: { value: this.col.mote },
      uOpacity: { value: 0.5 },
    };
    const moteMat = new THREE.ShaderMaterial({
      vertexShader: MOTE_VERT,
      fragmentShader: MOTE_FRAG,
      uniforms: this.moteU,
      transparent: true,
      depthWrite: false,
    });
    this.additiveMaterials.push(moteMat);
    this.motes = new THREE.Points(buildMotes(lo ? 120 : 350, box, rng), moteMat);
    this.motes.frustumCulled = false;
    this.motes.renderOrder = 5;
    this.scene.add(this.motes);

    /* ----------------------------------------------------------- festive */
    this.scene.add(this.camera); // the sleigh flies in camera space
    this.festive = new FestiveLayer({
      scene: this.scene,
      ground: this.ground,
      camera: this.camera,
      simplex,
      nearRidge,
      lowTier: lo,
      pixelRatio: dpr,
      aspect: this.aspect,
      terrain: this.terrainU,
      additive: this.additiveMaterials,
    });
    this.festive.syncTrigger(dimensionState.sleighTrigger ?? 0);

    /* ------------------------------------------------------------ planet */
    this.planetU = {
      uSunDir: { value: this.sunDir },
      uCamPos: { value: this.camera.position },
      uD0: { value: this.biomeDirs[0] },
      uD1: { value: this.biomeDirs[1] },
      uD2: { value: this.biomeDirs[2] },
      uIce: { value: this.col.ice2 },
      uIceCrack: { value: this.col.iceCrack },
      uOcean: { value: this.col.ocean },
      uForest: { value: this.col.forest },
      uCoast: { value: this.col.coast },
      uCrystalGround: { value: this.col.crystalGround },
      uCrystalGlow: { value: this.col.crystalGlow },
      uAtmo: { value: this.col.atmo },
      uPulseCol: { value: new THREE.Color() },
      uPulseDir: { value: new THREE.Vector3(0, 1, 0) },
      uPulse: { value: 0 },
      uFade: { value: 0 },
      uTime: { value: 0 },
      uNightLift: { value: 0.03 },
      uFocus: { value: this.levelW },
      uDim: { value: 1 },
      uFestive: { value: 0 },
    };
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(PLANET_RADIUS, lo ? 64 : 112, lo ? 48 : 80),
      new THREE.ShaderMaterial({
        vertexShader: PLANET_VERT,
        fragmentShader: PLANET_FRAG,
        uniforms: this.planetU,
        defines: { OCTAVES: lo ? 3 : 5 },
        transparent: true,
      }),
    );
    planet.renderOrder = 10;
    this.planetSpin.add(planet);

    this.sparkU = {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr },
      uW: { value: new THREE.Vector3(1, 0, 0) },
      uRadius: { value: PLANET_RADIUS },
      uPulse: { value: 0 },
      uPulseDir: { value: this.planetU.uPulseDir.value },
      uSparks: { value: 1 },
      uColor: { value: this.planetU.uPulseCol.value },
      uOpacity: { value: 1 },
    };
    const sparkMat = new THREE.ShaderMaterial({
      vertexShader: BIOME_VERT,
      fragmentShader: BIOME_FRAG,
      uniforms: this.sparkU,
      transparent: true,
      depthWrite: false,
    });
    this.additiveMaterials.push(sparkMat);
    this.sparks = new THREE.Points(buildShellParticles(lo ? 16 : 30, PLANET_RADIUS, rng, 0), sparkMat);
    this.sparks.frustumCulled = false;
    this.sparks.renderOrder = 15;
    this.planetSpin.add(this.sparks);

    this.atmoU = {
      uColor: { value: this.col.atmo },
      uSunDir: { value: this.sunDir },
      uIntensity: { value: 1 },
    };
    const atmoMat = new THREE.ShaderMaterial({
      vertexShader: ATMO_VERT,
      fragmentShader: ATMO_FRAG,
      uniforms: this.atmoU,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
    });
    this.additiveMaterials.push(atmoMat);
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(PLANET_RADIUS * 1.12, lo ? 48 : 72, lo ? 32 : 48), atmoMat);
    atmo.renderOrder = 12;

    this.ovalU = {
      uTime: { value: 0 },
      uAmp: { value: 1.6 },
      uNearBoost: { value: 0 },
      uSpread: { value: 0 },
      uIntensity: { value: 1 },
      uCenterDim: { value: 0 },
      uHemWhite: { value: 0.35 },
      uFestive: { value: 0 },
      uFringe: { value: this.col.fringe },
      uGlint: { value: this.col.glint },
      uCenterWidth: { value: 0.24 },
      uResolution: { value: resolution },
      uLow: { value: this.lvl.ovalLow },
      uMid: { value: this.lvl.ovalMid },
      uHigh: { value: this.lvl.ovalHigh },
      uTop: { value: this.col.auroraTop },
    };
    const ovalMat = new THREE.ShaderMaterial({
      vertexShader: RIBBON_VERT,
      fragmentShader: RIBBON_FRAG,
      uniforms: this.ovalU,
      defines: { OCTAVES: octaves, OVAL: 1 },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.additiveMaterials.push(ovalMat);

    this.ringU = {
      uTime: { value: 0 },
      uAmp: { value: 1.4 },
      uNearBoost: { value: 0 },
      uSpread: { value: 0 },
      uIntensity: { value: 0 },
      uCenterDim: { value: 0 },
      uHemWhite: { value: 0.35 },
      uFestive: { value: 0 },
      uFringe: { value: this.col.fringe },
      uGlint: { value: this.col.glint },
      uCenterWidth: { value: 0.24 },
      uResolution: { value: resolution },
      uLow: { value: this.col.ringLow },
      uMid: { value: this.col.ringMid },
      uHigh: { value: this.col.ringHigh },
      uTop: { value: this.col.ringHigh },
    };
    const ringMat = new THREE.ShaderMaterial({
      vertexShader: RIBBON_VERT,
      fragmentShader: RIBBON_FRAG,
      uniforms: this.ringU,
      defines: { OCTAVES: octaves, OVAL: 1 },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.additiveMaterials.push(ringMat);
    this.rings = new THREE.Mesh(
      buildRings(
        PLANET_RADIUS,
        [
          { tx: 0.42, ty: 0.1, radius: 1.15, width: 0.14 },
          { tx: -0.25, ty: 0.5, radius: 1.26, width: 0.12 },
          { tx: 0.12, ty: -0.62, radius: 1.37, width: 0.09 },
        ],
        lo ? 140 : 220,
        lo ? 4 : 6,
      ),
      ringMat,
    );
    this.rings.renderOrder = 11;
    this.rings.frustumCulled = false;
    this.planetSpin.add(this.rings);

    this.biomeU = {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr },
      uW: { value: this.levelW },
      uRadius: { value: PLANET_RADIUS },
      uPulse: { value: 0 },
      uPulseDir: { value: this.planetU.uPulseDir.value },
      uSparks: { value: 0 },
      uColor: { value: this.lvl.biomeMote },
      uOpacity: { value: 0.8 },
    };
    const biomeMat = new THREE.ShaderMaterial({
      vertexShader: BIOME_VERT,
      fragmentShader: BIOME_FRAG,
      uniforms: this.biomeU,
      transparent: true,
      depthWrite: false,
    });
    this.additiveMaterials.push(biomeMat);
    const biome = new THREE.Points(buildShellParticles(lo ? 100 : 300, PLANET_RADIUS, rng, 0.55), biomeMat);
    biome.frustumCulled = false;
    biome.renderOrder = 14;

    this.layoutPlanet();
    const seam = this.facingLonAtEnd() + Math.PI;
    this.oval = new THREE.Mesh(buildOval(PLANET_RADIUS, 1.12, lo ? 120 : 200, lo ? 6 : 12, seam), ovalMat);
    this.oval.renderOrder = 13;
    this.oval.frustumCulled = false;

    this.planetAnchor.add(this.planetSpin, atmo, this.oval, biome);
    this.planetAnchor.visible = false;
    this.scene.add(this.planetAnchor);

    this.applyTheme(true);
    this.updateLevelColors();

    document.addEventListener("visibilitychange", this.handleVisibility);
    if (this.reducedMotion) this.introT = 1;
    this.lastInput = performance.now();
    this.renderFrame(0, performance.now());
    this.startLoop();
  }

  /* ======================================================================= */
  /* Public API                                                              */
  /* ======================================================================= */

  public setTheme(isDark: boolean): void {
    if (this.disposed || this.isDark === isDark) return;
    this.isDark = isDark;
    this.lastInput = performance.now();
    this.needsStatic = true;
    if (this.reducedMotion) this.themeMix = isDark ? 1 : 0;
  }

  public setReducedMotion(reduced: boolean): void {
    if (this.disposed || this.reducedMotion === reduced) return;
    this.reducedMotion = reduced;
    this.needsStatic = true;
    this.staticSignature = "";
    if (reduced) this.introT = 1;
  }

  public resize(width: number, height: number): void {
    if (this.disposed || width <= 0 || height <= 0) return;
    this.width = width;
    this.height = height;
    this.aspect = width / height;
    this.baseFov = this.aspect < 0.8 ? 60 : 50;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, this.dprCap);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = this.aspect;
    this.camera.updateProjectionMatrix();
    (this.ribbonU.uResolution.value as THREE.Vector2).set(width * this.pixelRatio, height * this.pixelRatio);
    for (const u of [this.starU, this.moteU, this.sparkU, this.biomeU]) u.uPixelRatio.value = this.pixelRatio;
    this.layoutPlanet();
    this.festive.resize(this.aspect, this.pixelRatio);
    this.needsStatic = true;
    this.lastInput = performance.now();
    if (this.reducedMotion || this.rafId === null) this.renderFrame(0, performance.now());
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.stopLoop();
    document.removeEventListener("visibilitychange", this.handleVisibility);
    this.festive.dispose();

    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
        geometries.add(obj.geometry);
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) materials.add(m);
      }
      if (obj instanceof THREE.InstancedMesh) obj.dispose();
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    this.scene.clear();
    this.renderer.dispose();
  }

  /* ======================================================================= */
  /* Setup helpers                                                           */
  /* ======================================================================= */

  private initColors(): void {
    for (const key of Object.keys(THEME_COLORS) as ThemeColorKey[]) {
      const [d, l] = THEME_COLORS[key];
      this.darkColors[key] = new THREE.Color(d);
      this.lightColors[key] = new THREE.Color(l);
      this.col[key] = new THREE.Color(this.isDark ? d : l);
    }
    for (const key of Object.keys(LEVEL_COLORS) as LevelColorKey[]) {
      const [dark, light] = LEVEL_COLORS[key];
      this.levelSrc[key] = [0, 1, 2].map((i) => [new THREE.Color(dark[i]), new THREE.Color(light[i])]);
      this.lvl[key] = new THREE.Color();
    }
    for (const key of Object.keys(THEME_SCALARS) as ScalarKey[]) {
      this.scalar[key] = THEME_SCALARS[key][this.isDark ? 0 : 1];
    }
  }

  /** Curtain layout; x is compressed on narrow screens so the sweeps stay in frame. */
  private ribbonDefs(): RibbonDef[] {
    const kx = Math.min(1, Math.max(0.38, this.aspect / 1.6));
    const sx = (pts: [number, number][]): [number, number][] => pts.map(([x, z]) => [x * kx, z]);
    const defs: RibbonDef[] = [
      // left + right sweeps: enter from the upper corners, converge toward the far fjord
      { pts: sx([[-30, -12], [-38, -45], [-41, -95], [-31, -178]]), y0: 25, h: 30, seed: 1.3, gain: 1 },
      { pts: sx([[33, -16], [43, -52], [45, -104], [33, -188]]), y0: 26, h: 28, seed: 4.1, gain: 0.92 },
      // overhead curtain the camera flies through in Act II (out of frame in the hero)
      { pts: [[-130, 6], [-45, -6], [35, -4], [130, -14]], y0: 16, h: 20, seed: 7.7, gain: 0.85 },
      // high crown along the top edge
      { pts: [[-120, -58], [-40, -70], [40, -64], [120, -54]], y0: 41, h: 30, seed: 6.2, gain: 0.55 },
    ];
    if (!this.lowTier) {
      defs.push({ pts: [[-120, -230], [-35, -252], [50, -244], [140, -224]], y0: 15, h: 30, seed: 9.2, gain: 0.4 });
    }
    return defs;
  }

  /**
   * Places the planet relative to the end-of-ascent camera ("arrival": lower right on
   * desktop, bottom centre on portrait), derives biome directions, and precomputes the
   * chapter / overview framings the camera blends between in Act III.
   */
  private layoutPlanet(): void {
    const portrait = this.aspect < 0.9;
    const wide = this.width >= 1024;
    const fov = (this.baseFov - 2) * DEG;
    this.tanH = Math.tan(fov / 2);
    const fr = this.frames;

    // arrival (continuity with the end of Act II)
    const arrD = portrait ? 58 : 34;
    this.setFrame(fr.arrival, portrait ? 0.05 : this.aspect > 1.5 ? 0.6 : 0.52, portrait ? -0.6 : -0.5, 0, 1, arrD);
    // chapters: whole planet in the right ~40% (desktop) — dim and low behind content otherwise
    if (wide) this.setFrame(fr.chapter, 0.58, -0.02, Math.min(0.46, 0.26 * this.aspect), 1);
    else this.setFrame(fr.chapter, 0, -0.68, THREE.MathUtils.clamp(1.25 * this.aspect, 0.34, 0.72), 0.42);
    // overview: full planet, all three zones visible
    if (wide) this.setFrame(fr.overview, 0.02, -0.04, 0.46, 0.7);
    else this.setFrame(fr.overview, 0, -0.4, THREE.MathUtils.clamp(0.8 * this.aspect, 0.3, 0.56), 0.55);

    const a = fr.arrival;
    this.v1.set(a.nx * a.d * this.tanH * this.aspect, a.ny * a.d * this.tanH, -a.d).applyQuaternion(this.endQuat);
    this.planetPos.copy(END_POS).add(this.v1);
    this.planetAnchor.position.copy(this.planetPos);

    this.v1.set(-0.35, 0.8, 0.5).normalize().applyQuaternion(this.endQuat);
    this.planetAnchor.quaternion.setFromUnitVectors(UP, this.v1);
    this.planetInvQ.copy(this.planetAnchor.quaternion).invert();
    this.sunDir.set(-0.85, 0.42, 0.05).normalize().applyQuaternion(this.endQuat);

    // Biome latitudes straddle the latitude that faces the camera.
    this.facingDir(END_POS, this.endQuat, this.v2);
    const facingLat = Math.asin(THREE.MathUtils.clamp(this.v2.y, -1, 1));
    for (let i = 0; i < 3; i++) {
      const lat = facingLat + LEVEL_LAT[i];
      const lon = LEVEL_LON[i];
      this.biomeDirs[i].set(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon));
    }
    if (this.rings) this.rings.quaternion.setFromUnitVectors(FWD, this.biomeDirs[2]);
  }

  /** Framing = planet centre at NDC (nx, ny) with NDC radius r (or explicit distance d). */
  private setFrame(f: Frame, nx: number, ny: number, r: number, dim: number, d?: number): void {
    f.nx = nx;
    f.ny = ny;
    f.dim = dim;
    f.d = d ?? PLANET_RADIUS / Math.sin(Math.atan(r * this.tanH));
  }

  /** Direction (planet-anchor space) of the surface point we want facing the viewer. */
  private facingDir(camPos: THREE.Vector3, camQuat: THREE.Quaternion, out: THREE.Vector3): THREE.Vector3 {
    out.copy(camPos).sub(this.planetPos).normalize();
    this.v1.set(-0.3, 0.26, 0).applyQuaternion(camQuat);
    out.add(this.v1).normalize().applyQuaternion(this.planetInvQ);
    return out;
  }

  private facingLonAtEnd(): number {
    this.facingDir(END_POS, this.endQuat, this.v2);
    return Math.atan2(this.v2.x, this.v2.z);
  }

  /* ======================================================================= */
  /* Theme + level colours                                                   */
  /* ======================================================================= */

  private applyTheme(force = false): void {
    const t = this.themeMix;
    if (!force && Math.abs(t - this.appliedThemeMix) < 1e-4) return;
    this.appliedThemeMix = t;
    for (const key of Object.keys(THEME_COLORS) as ThemeColorKey[]) {
      this.col[key].lerpColors(this.lightColors[key], this.darkColors[key], t);
    }
    for (const key of Object.keys(THEME_SCALARS) as ScalarKey[]) {
      const [d, l] = THEME_SCALARS[key];
      this.scalar[key] = l + (d - l) * t;
    }
    const dark = t >= 0.5;
    if (this.blendingDark !== dark) {
      this.blendingDark = dark;
      const blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
      for (const m of this.additiveMaterials) m.blending = blending;
    }
    this.stars.visible = this.scalar.starOpacity > 0.01;
  }

  private updateLevelColors(): void {
    const t = this.themeMix;
    const w = this.levelW;
    for (const key of Object.keys(LEVEL_COLORS) as LevelColorKey[]) {
      const src = this.levelSrc[key];
      const out = this.lvl[key].setRGB(0, 0, 0);
      for (let i = 0; i < 3; i++) {
        const wi = i === 0 ? w.x : i === 1 ? w.y : w.z;
        if (wi < 1e-4) continue;
        this.tmpColor.lerpColors(src[i][1], src[i][0], t);
        out.r += this.tmpColor.r * wi;
        out.g += this.tmpColor.g * wi;
        out.b += this.tmpColor.b * wi;
      }
    }
  }

  /* ======================================================================= */
  /* Loop                                                                    */
  /* ======================================================================= */

  private readonly handleVisibility = (): void => {
    if (document.hidden) {
      this.stopLoop();
    } else {
      this.lastInput = performance.now();
      this.needsStatic = true;
      this.startLoop();
    }
  };

  private startLoop(): void {
    if (this.rafId !== null || this.disposed) return;
    if (typeof document !== "undefined" && document.hidden) return;
    this.lastFrame = performance.now();
    this.rafId = window.requestAnimationFrame(this.tick);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private readonly tick = (now: number): void => {
    if (this.disposed) return;
    this.rafId = window.requestAnimationFrame(this.tick);
    const s = dimensionState;

    // Input activity (scroll / pointer) keeps the loop at full rate.
    if (
      Math.abs(s.scrollProgress - this.lastScroll) > 1e-5 ||
      Math.abs(s.pointerX - this.lastPointerX) > 1e-4 ||
      Math.abs(s.pointerY - this.lastPointerY) > 1e-4 ||
      s.pulseIntensity > 0
    ) {
      this.lastInput = now;
      this.lastScroll = s.scrollProgress;
      this.lastPointerX = s.pointerX;
      this.lastPointerY = s.pointerY;
    }

    if (this.reducedMotion) {
      // Static frame per act / level / theme, re-rendered at most ~4 fps.
      const sig = `${s.warpProgress < 0.5 ? 0 : 1}|${s.activeLevelIndex}|${(s.overviewFocus ?? 0) > 0.5 ? 1 : 0}|${s.realmProgress > 0.01 ? 1 : 0}|${this.isDark ? 1 : 0}|${s.festive ? 1 : 0}|${this.width}x${this.height}`;
      if ((sig !== this.staticSignature || this.needsStatic) && now - this.lastRender > 250) {
        this.staticSignature = sig;
        this.needsStatic = false;
        this.renderFrame(0, now);
      }
      s.pulseIntensity = 0;
      if (s.celebrateIntensity) s.celebrateIntensity = 0;
      return;
    }

    // Drop to ~30 fps after 5 s without input.
    const idle = now - this.lastInput > 5000 && !this.festive.busy;
    if (idle && now - this.lastRender < 31) return;

    const dt = Math.min((now - this.lastFrame) / 1000, 0.05);
    this.lastFrame = now;
    this.renderFrame(dt, now);
  };

  private renderFrame(dt: number, now: number): void {
    this.lastRender = now;
    this.update(dt);
    this.firstFrame = false;
    this.renderer.render(this.scene, this.camera);
  }

  /* ======================================================================= */
  /* Per-frame update                                                        */
  /* ======================================================================= */

  private update(dt: number): void {
    const s = dimensionState;
    const reduced = this.reducedMotion;
    const level = Math.max(0, Math.min(2, Math.round(s.activeLevelIndex) || 0));

    // --- time, intro, theme ------------------------------------------------
    if (!reduced) this.elapsed += dt;
    const time = reduced ? FROZEN_TIME : this.elapsed + FROZEN_TIME;
    this.introT = reduced ? 1 : Math.min(1, this.introT + dt / 2.2);
    const intro = Math.min(1 - (1 - this.introT) * (1 - this.introT), clamp01(s.introProgress ?? 1));

    const themeTarget = this.isDark ? 1 : 0;
    if (reduced || dt === 0) {
      if (reduced) this.themeMix = themeTarget;
    } else if (this.themeMix !== themeTarget) {
      const step = dt / 0.6;
      this.themeMix = themeTarget > this.themeMix ? Math.min(themeTarget, this.themeMix + step) : Math.max(themeTarget, this.themeMix - step);
    }
    this.applyTheme();

    // --- scroll inputs -----------------------------------------------------
    const realmIn = clamp01(s.realmProgress);
    const ovIn = clamp01(s.overviewFocus ?? 0);
    // The journey overview can come into focus before the ascent finishes: finish the
    // arrival early so the whole planet is framed while it is in view.
    const warpRaw = clamp01(s.warpProgress);
    const warpIn = warpRaw + (1 - warpRaw) * Math.max(ovIn, smoothstep(0, 0.04, realmIn));
    if (reduced) {
      this.smoothWarp = warpIn < 0.5 ? 0 : 1;
      this.smoothRealm = 0;
      this.smoothOverview = ovIn > 0.5 ? 1 : 0;
      this.smoothSettle = this.smoothOverview || realmIn > 0.01 ? 1 : 0;
      this.smoothPX = 0;
      this.smoothPY = 0;
    } else {
      this.smoothWarp = damp(this.smoothWarp, warpIn, 7, dt);
      this.smoothRealm = damp(this.smoothRealm, realmIn, 4, dt);
      this.smoothOverview = damp(this.smoothOverview, ovIn, 3, dt);
      const settleIn = Math.max(ovIn, smoothstep(0, 0.04, realmIn));
      this.smoothSettle = damp(this.smoothSettle, settleIn, 2.5, dt);
      this.smoothPX = damp(this.smoothPX, THREE.MathUtils.clamp(s.pointerX, -1, 1), 3.6, dt);
      this.smoothPY = damp(this.smoothPY, THREE.MathUtils.clamp(s.pointerY, -1, 1), 3.6, dt);
    }

    this.levelTarget.set(level === 0 ? 1 : 0, level === 1 ? 1 : 0, level === 2 ? 1 : 0);
    if (reduced || dt === 0) {
      if (reduced || this.firstFrame) this.levelW.copy(this.levelTarget);
    } else {
      const k = 1 - Math.exp(-3 * dt);
      this.levelW.lerp(this.levelTarget, k);
    }
    this.updateLevelColors();

    // --- pulses ------------------------------------------------------------
    if (s.pulseIntensity > 0) s.pulseIntensity = Math.max(0, s.pulseIntensity - dt / 1.2);
    const celebrate = clamp01(s.celebrateIntensity ?? 0);
    if (celebrate > 0) s.celebrateIntensity = Math.max(0, celebrate - dt / 2.5);
    const pulse = reduced ? 0 : s.pulseIntensity;
    const pulseLevel = Math.max(0, Math.min(2, Math.round(s.pulseLevelIndex) || 0));

    // --- act factors -------------------------------------------------------
    const w = this.smoothWarp;
    const worldFade = 1 - smoothstep(0.44, 0.72, w);
    const space = smoothstep(0.4, 0.9, w);
    const horizonCut = 1 - smoothstep(0.72, 0.86, w);
    const ribbonFade = 1 - smoothstep(0.7, 0.86, w);
    const planetFade = smoothstep(0.74, 0.97, w);

    // --- camera ------------------------------------------------------------
    const cam = this.camera;
    const sPos = w * w * (3 - 2 * w);
    cam.position.set(0, HERO_POS.y + (END_POS.y - HERO_POS.y) * sPos, HERO_POS.z + (END_POS.z - HERO_POS.z) * sPos);
    const lookUp = smoothstep(0, 0.3, w) * (1 - smoothstep(0.3, 0.62, w));
    const pitch = HERO_PITCH + 8 * DEG * lookUp - (HERO_PITCH - END_PITCH) * smoothstep(0.42, 1, w);
    const roll = reduced ? 0 : 2 * DEG * Math.sin(w * Math.PI) * Math.sin(w * Math.PI * 2.5);
    const par = 1 - 0.6 * w;
    cam.position.x += this.smoothPX * 0.6 * par;
    cam.position.y += this.smoothPY * 0.3 * par;
    cam.quaternion.setFromEuler(this.euler.set(pitch, 0, roll, "YXZ"));

    // Act III framing: arrival → chapter (right 40% on desktop) ⇄ overview (whole planet).
    const ov = this.smoothOverview;
    const settle = this.smoothSettle;
    const fr = this.frames;
    const mix2 = (a: number, b: number, c: number) => a + (b - a) * c;
    const tx = mix2(fr.chapter.nx, fr.overview.nx, ov);
    const ty = mix2(fr.chapter.ny, fr.overview.ny, ov);
    const td = mix2(fr.chapter.d, fr.overview.d, ov);
    const fx = mix2(fr.arrival.nx, tx, settle);
    const fy = mix2(fr.arrival.ny, ty, settle);
    const fd = mix2(fr.arrival.d, td, settle);
    this.planetDim = mix2(fr.arrival.dim, mix2(fr.chapter.dim, fr.overview.dim, ov), settle);
    const arrive = smoothstep(0.85, 1, w);
    if (arrive > 0) {
      // camera position that puts the planet at (fx, fy) with distance fd, minus the arrival pose
      this.v1.set(fx * fd * this.tanH * this.aspect, fy * fd * this.tanH, -fd).applyQuaternion(this.endQuat);
      this.v2.copy(this.planetPos).sub(this.v1).sub(END_POS);
      cam.position.addScaledVector(this.v2, arrive);
    }
    const yaw = reduced ? 0 : (-6 * this.smoothRealm * (1 - ov) + 4 * Math.sin(this.elapsed * 0.06) * ov) * DEG * arrive;
    if (yaw !== 0) {
      this.qYaw.setFromAxisAngle(UP, yaw);
      this.v1.copy(cam.position).sub(this.planetPos).applyQuaternion(this.qYaw);
      cam.position.copy(this.planetPos).add(this.v1);
      cam.quaternion.premultiply(this.qYaw);
    }

    const bell = reduced ? 0 : 10 * Math.exp(-Math.pow((w - 0.55) / 0.17, 2));
    const fov = this.baseFov + bell - 2 * smoothstep(0.8, 1, w);
    if (Math.abs(cam.fov - fov) > 1e-3) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }

    // vertical speed → diamond dust streaks
    const vy = dt > 0 ? (cam.position.y - this.prevCamY) / dt : 0;
    this.prevCamY = cam.position.y;
    this.stretch = reduced ? 0 : damp(this.stretch, clamp01(Math.abs(vy) / 14), 6, dt);

    // --- sky + stars -------------------------------------------------------
    this.sky.position.copy(cam.position);
    this.stars.position.copy(cam.position);
    if (!reduced) this.stars.rotation.y = this.elapsed * 0.002 * space;
    const sky = this.skyU;
    sky.uTime.value = time;
    sky.uSpace.value = space;
    sky.uHazeAmt.value = this.scalar.hazeAmt * (1 - space) * intro * (1 + pulse * 0.5);
    sky.uSunAmt.value = this.scalar.sunAmt * (1 - space * 0.7);
    sky.uNebulaAmt.value = this.scalar.nebulaAmt * space;
    sky.uMilky.value = this.scalar.milky;
    sky.uGroundFade.value = smoothstep(0.25, 0.68, w);
    // passing through the curtains: bell over the aurora zone (≈100–300 km)
    sky.uInside.value = (reduced ? 0 : Math.exp(-Math.pow((w - 0.58) / 0.12, 2))) * this.scalar.auroraIntensity * 0.32;

    this.starU.uTime.value = time;
    this.starU.uHorizonCut.value = horizonCut;
    this.starU.uSizeBoost.value = space * 0.3;
    this.starU.uOpacity.value = this.scalar.starOpacity * (0.35 + 0.65 * intro);

    // --- world (terrain, water, curtains) -----------------------------------
    this.world.visible = worldFade > 0.001 || ribbonFade > 0.001;
    this.ground.visible = worldFade > 0.001;
    const fogCol = this.terrainU.uFogCol.value as THREE.Color;
    fogCol.copy(this.col.skyHorizon).add(this.tmpColor2.copy(this.col.skyGlow).multiplyScalar(0.6));
    fogCol.lerp(this.col.space, smoothstep(0.25, 0.68, w));
    this.terrainU.uWorldFade.value = worldFade;
    this.waterU.uWorldFade.value = worldFade;
    this.waterU.uTime.value = time;
    this.waterU.uBaseAlpha.value = this.scalar.waterAlpha;

    const ribbon = this.ribbonU;
    ribbon.uTime.value = time;
    ribbon.uIntensity.value = this.scalar.auroraIntensity * intro * ribbonFade * (1 + pulse * 0.8 + celebrate * 0.6);
    // keep the curtains calm behind the centred hero copy (wider + stronger on narrow screens)
    const narrow = this.aspect < 0.9;
    ribbon.uCenterWidth.value = narrow ? 0.42 : 0.24;
    ribbon.uCenterDim.value = Math.min(0.9, this.scalar.centerDim * (narrow ? 1.6 : 1)) * (1 - smoothstep(0.2, 0.5, w));
    ribbon.uNearBoost.value = 0.6;
    this.ribbons.visible = ribbonFade > 0.001;
    this.ribbonMirror.visible = worldFade > 0.001 && this.ribbons.visible;

    // --- motes ---------------------------------------------------------------
    this.moteU.uTime.value = time;
    this.moteU.uStretch.value = this.stretch;
    this.moteU.uOpacity.value = this.scalar.moteOpacity * (1 - 0.7 * planetFade) * (0.4 + 0.6 * intro);

    // --- festive layer ------------------------------------------------------------
    this.festive.update(s, {
      dt,
      time,
      reduced,
      themeMix: this.themeMix,
      warp: w,
      worldFade,
      aspect: this.aspect,
    });
    const fm = this.festive.mix;
    const fms = fm * fm * (3 - 2 * fm);
    ribbon.uFestive.value = fms;
    this.planetU.uFestive.value = fms;
    this.moteU.uOpacity.value *= 1 - 0.6 * fms;

    // --- planet --------------------------------------------------------------
    this.planetAnchor.visible = planetFade > 0.001;
    if (this.planetAnchor.visible) {
      const sc = 0.9 + 0.1 * planetFade;
      this.planetAnchor.scale.setScalar(sc);

      this.facingDir(cam.position, cam.quaternion, this.v2);
      const facingLon = Math.atan2(this.v2.x, this.v2.z);
      const drift = reduced ? 0 : 0.1 * Math.sin(this.elapsed * 0.05);
      const chapterT = facingLon - LEVEL_LON[level];
      const overviewT = facingLon - LEVEL_LON[1];
      const target = chapterT + wrapAngle(overviewT - chapterT) * this.smoothOverview + drift;
      if (reduced || dt === 0 || planetFade < 0.05) {
        this.spin = target;
      } else {
        this.spin += wrapAngle(target - this.spin) * (1 - Math.exp(-2.5 * dt));
      }
      this.planetSpin.rotation.y = this.spin;

      const pu = this.planetU;
      pu.uTime.value = time;
      pu.uFade.value = planetFade;
      pu.uDim.value = this.planetDim;
      pu.uPulse.value = pulse;
      pu.uNightLift.value = this.scalar.nightLift;
      (pu.uPulseDir.value as THREE.Vector3).copy(this.biomeDirs[pulseLevel]);
      const pulseCol = pu.uPulseCol.value as THREE.Color;
      const accent = this.levelSrc.accent[pulseLevel];
      pulseCol.lerpColors(accent[1], accent[0], this.themeMix);

      // L3 aurora rings: always faintly present, bright while Aurora Crystal is in focus
      const ringFocus = Math.max(this.levelW.z * (1 - this.smoothOverview), 0.35 * this.smoothOverview);
      const ru = this.ringU;
      ru.uTime.value = time;
      ru.uHemWhite.value = 0.35 * this.themeMix;
      ru.uIntensity.value =
        this.scalar.ringIntensity * planetFade * this.planetDim * (0.25 + 0.75 * ringFocus) *
        (1 + (pulseLevel === 2 ? pulse * 1.6 : 0) + celebrate * 0.8);
      this.atmoU.uIntensity.value = this.scalar.atmoIntensity * planetFade * this.planetDim * (1 + celebrate * 1.2);
      const ou = this.ovalU;
      ou.uTime.value = time;
      ou.uIntensity.value = this.scalar.ovalIntensity * planetFade * this.planetDim * (1 + pulse * 0.6 + celebrate);
      ou.uSpread.value = celebrate;

      this.biomeU.uTime.value = time;
      this.biomeU.uOpacity.value = this.scalar.biomeOpacity * planetFade * this.planetDim;
      this.sparks.visible = pulse > 0.005;
      this.sparkU.uPulse.value = pulse;
      this.sparkU.uTime.value = time;
    }

    // --- exposure (intro dawn-up) ---------------------------------------------
    this.renderer.toneMappingExposure = this.scalar.exposure * (0.55 + 0.45 * intro);
  }
}
