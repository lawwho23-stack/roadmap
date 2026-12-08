import * as THREE from "three";
import { dimensionState } from "./dimension-state";

export interface DimensionSceneOptions {
  isDark?: boolean;
  reducedMotion?: boolean;
}

interface UniversePalette {
  bgLaunch: THREE.Color;
  bgUniverse1: THREE.Color;
  bgUniverse2: THREE.Color;
  bgUniverse3: THREE.Color;
  bgWarpTint: THREE.Color;
  wormholeOuter: THREE.Color;
  wormholeInner: THREE.Color;
  blueAccent: THREE.Color;
  indigoAccent: THREE.Color;
  violetAccent: THREE.Color;
  cyanGlow: THREE.Color;
  goldGlow: THREE.Color;
  fogDensity: number;
  ambientIntensity: number;
  keyIntensity: number;
  emissiveScale: number;
  splineOpacity: number;
}

const DARK_PALETTE: UniversePalette = {
  bgLaunch: new THREE.Color("#040712"),
  bgUniverse1: new THREE.Color("#04091a"),
  bgUniverse2: new THREE.Color("#07071c"),
  bgUniverse3: new THREE.Color("#0c061c"),
  bgWarpTint: new THREE.Color("#0b1838"),
  wormholeOuter: new THREE.Color("#38bdf8"),
  wormholeInner: new THREE.Color("#818cf8"),
  blueAccent: new THREE.Color("#38bdf8"),
  indigoAccent: new THREE.Color("#818cf8"),
  violetAccent: new THREE.Color("#c084fc"),
  cyanGlow: new THREE.Color("#22d3ee"),
  goldGlow: new THREE.Color("#fbbf24"),
  fogDensity: 0.0082,
  ambientIntensity: 0.8,
  keyIntensity: 1.55,
  emissiveScale: 1.0,
  splineOpacity: 0.58,
};

const LIGHT_PALETTE: UniversePalette = {
  bgLaunch: new THREE.Color("#f8fafc"),
  bgUniverse1: new THREE.Color("#eef5fc"),
  bgUniverse2: new THREE.Color("#f0f1fc"),
  bgUniverse3: new THREE.Color("#f5f0fc"),
  bgWarpTint: new THREE.Color("#e4effb"),
  wormholeOuter: new THREE.Color("#0284c7"),
  wormholeInner: new THREE.Color("#4f46e5"),
  blueAccent: new THREE.Color("#0284c7"),
  indigoAccent: new THREE.Color("#4f46e5"),
  violetAccent: new THREE.Color("#7c3aed"),
  cyanGlow: new THREE.Color("#0891b2"),
  goldGlow: new THREE.Color("#d97706"),
  fogDensity: 0.0068,
  ambientIntensity: 1.4,
  keyIntensity: 1.15,
  emissiveScale: 0.42,
  splineOpacity: 0.42,
};

interface ThrusterParticle {
  age: number;
  life: number;
  speed: number;
  spreadY: number;
  spreadZ: number;
  sizeSeed: number;
  colorType: number; // 0 = cyan, 1 = amber, 2 = white-hot
}

interface BurstParticle {
  vx: number;
  vy: number;
  vz: number;
  phase: number;
  colorType: number;
}

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function smoothstep(t: number): number {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

function createGlowTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const center = size / 2;
    const gradient = ctx.createRadialGradient(center, center, 0, center, center, center);
    gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
    gradient.addColorStop(0.25, "rgba(255, 255, 255, 0.78)");
    gradient.addColorStop(0.6, "rgba(255, 255, 255, 0.2)");
    gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function createOceanPlanetTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, "#e0f2fe");
    grad.addColorStop(0.14, "#7dd3fc");
    grad.addColorStop(0.32, "#0284c7");
    grad.addColorStop(0.52, "#0369a1");
    grad.addColorStop(0.72, "#0ea5e9");
    grad.addColorStop(0.88, "#bae6fd");
    grad.addColorStop(1.0, "#f0f9ff");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Smooth atmospheric cloud bands
    for (let i = 0; i < 24; i++) {
      const y = (i / 24) * h;
      const bandH = 4 + (i % 4) * 3.5;
      const alpha = 0.08 + (i % 3) * 0.06;
      ctx.fillStyle = i % 2 === 0 ? `rgba(224, 242, 254, ${alpha})` : `rgba(56, 189, 248, ${alpha})`;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) {
        const wave = Math.sin((x / w) * Math.PI * 4 + i * 0.9) * 5;
        ctx.lineTo(x, y + wave);
      }
      ctx.lineTo(w, y + bandH);
      ctx.lineTo(0, y + bandH);
      ctx.closePath();
      ctx.fill();
    }

    // Soft swirling cloud ovals
    for (let i = 0; i < 18; i++) {
      const cx = ((i * 89) % w);
      const cy = 34 + ((i * 53) % (h - 68));
      const rx = 22 + (i % 5) * 12;
      const ry = 5 + (i % 3) * 3;
      ctx.fillStyle = "rgba(240, 249, 255, 0.22)";
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

function createIndigoPlanetTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, "#c7d2fe");
    grad.addColorStop(0.18, "#818cf8");
    grad.addColorStop(0.38, "#4338ca");
    grad.addColorStop(0.55, "#312e81");
    grad.addColorStop(0.75, "#6366f1");
    grad.addColorStop(0.92, "#a5b4fc");
    grad.addColorStop(1.0, "#e0e7ff");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Gas-giant latitude stripes
    for (let i = 0; i < 28; i++) {
      const y = (i / 28) * h;
      const bandH = 3 + (i % 5) * 2.5;
      const isLight = i % 3 === 0;
      ctx.fillStyle = isLight ? "rgba(224, 231, 255, 0.18)" : "rgba(30, 27, 75, 0.18)";
      ctx.fillRect(0, y, w, bandH);
    }

    // Subtle storm oval
    ctx.fillStyle = "rgba(199, 210, 254, 0.28)";
    ctx.beginPath();
    ctx.ellipse(w * 0.62, h * 0.58, 34, 14, -0.06, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

function createSaturnRingTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const outerR = size / 2;
    const grad = ctx.createRadialGradient(cx, cy, outerR * 0.56, cx, cy, outerR);
    grad.addColorStop(0.0, "rgba(165, 180, 252, 0.0)");
    grad.addColorStop(0.12, "rgba(165, 180, 252, 0.55)");
    grad.addColorStop(0.28, "rgba(129, 140, 248, 0.78)");
    grad.addColorStop(0.42, "rgba(99, 102, 241, 0.22)");
    grad.addColorStop(0.5, "rgba(199, 210, 254, 0.72)");
    grad.addColorStop(0.68, "rgba(125, 211, 252, 0.52)");
    grad.addColorStop(0.84, "rgba(165, 180, 252, 0.34)");
    grad.addColorStop(1.0, "rgba(165, 180, 252, 0.0)");

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Removes solid black background connected to the image borders using a fast
 * 4-connected BFS (`max(r, g, b) <= 24`) with a 2px feathered alpha edge
 * so the subject renders with crisp transparency over both dark and light space.
 */
function stripBlackBackground(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const total = width * height;
  const bgMask = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const BLACK_THRESHOLD = 8;

  const tryEnqueue = (idx: number) => {
    if (bgMask[idx] !== 0) return;
    const p = idx * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const maxRgb = Math.max(r, g, b);
    if (maxRgb <= BLACK_THRESHOLD && r + g + b <= 20) {
      bgMask[idx] = 1;
      queue[tail++] = idx;
    }
  };

  // Seed BFS from all four border edges & corners
  for (let x = 0; x < width; x++) {
    tryEnqueue(x);
    tryEnqueue((height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y++) {
    tryEnqueue(y * width);
    tryEnqueue(y * width + (width - 1));
  }

  // 4-connected flood fill
  while (head < tail) {
    const idx = queue[head++];
    const x = idx % width;
    const y = (idx - x) / width;

    if (x > 0) tryEnqueue(idx - 1);
    if (x < width - 1) tryEnqueue(idx + 1);
    if (y > 0) tryEnqueue(idx - width);
    if (y < height - 1) tryEnqueue(idx + width);
  }

  // Identify 2px feathered edge around the removed background
  const edgeDist = new Uint8Array(total);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      const idx = row + x;
      if (bgMask[idx] === 1) continue;
      if (
        (x > 0 && bgMask[idx - 1] === 1) ||
        (x < width - 1 && bgMask[idx + 1] === 1) ||
        (y > 0 && bgMask[idx - width] === 1) ||
        (y < height - 1 && bgMask[idx + width] === 1)
      ) {
        edgeDist[idx] = 1;
      }
    }
  }

  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      const idx = row + x;
      if (bgMask[idx] === 1 || edgeDist[idx] === 1) continue;
      if (
        (x > 0 && edgeDist[idx - 1] === 1) ||
        (x < width - 1 && edgeDist[idx + 1] === 1) ||
        (y > 0 && edgeDist[idx - width] === 1) ||
        (y < height - 1 && edgeDist[idx + width] === 1)
      ) {
        edgeDist[idx] = 2;
      }
    }
  }

  // Apply transparency & gentle 2px feathered alpha ramp (only softens near-black fringe, preserves dark clothing)
  for (let idx = 0; idx < total; idx++) {
    const p = idx * 4;
    if (bgMask[idx] === 1) {
      data[p + 3] = 0;
    } else if (edgeDist[idx] === 1) {
      const maxRgb = Math.max(data[p], data[p + 1], data[p + 2]);
      if (maxRgb < 22) {
        const lumaFactor = clamp01((maxRgb - BLACK_THRESHOLD) / 14);
        data[p + 3] = Math.round(data[p + 3] * (0.25 + 0.75 * lumaFactor));
      }
    } else if (edgeDist[idx] === 2) {
      const maxRgb = Math.max(data[p], data[p + 1], data[p + 2]);
      if (maxRgb < 16) {
        const lumaFactor = clamp01((maxRgb - BLACK_THRESHOLD) / 8);
        data[p + 3] = Math.round(data[p + 3] * (0.72 + 0.28 * lumaFactor));
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
}

/**
 * Loads `/einstein-metallic.jpg` (if present) and removes its black background
 * via 4-connected border BFS with a 2px feathered alpha edge for crisp WebGL
 * transparency on both dark and light themes. Falls back to `/einstein-rocket.svg`.
 */
function loadEinsteinTexture(): Promise<THREE.CanvasTexture> {
  const loadImage = (src: string, removeBlackBg: boolean): Promise<THREE.CanvasTexture> =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.decoding = "async";

      img.onload = () => {
        const size = 768;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d", { willReadFrequently: removeBlackBg });
        if (!ctx) {
          reject(new Error("2D context unavailable for Einstein texture"));
          return;
        }

        ctx.clearRect(0, 0, size, size);

        // Preserve aspect ratio centered inside the 768x768 square plane
        const natW = img.naturalWidth || size;
        const natH = img.naturalHeight || size;
        const scale = Math.min(size / natW, size / natH);
        const drawW = Math.round(natW * scale);
        const drawH = Math.round(natH * scale);
        const offsetX = Math.floor((size - drawW) / 2);
        const offsetY = Math.floor((size - drawH) / 2);

        if (removeBlackBg) {
          ctx.fillStyle = "#000000";
          ctx.fillRect(0, 0, size, size);
        }
        ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

        if (removeBlackBg) {
          stripBlackBackground(ctx, size, size);
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.generateMipmaps = false;
        texture.needsUpdate = true;
        resolve(texture);
      };

      img.onerror = () => reject(new Error(`Failed to load ${src}`));
      img.src = src;
    });

  return loadImage("/einstein-metallic.jpg", true).catch(() => loadImage("/einstein-rocket.svg", false));
}

const STARFIELD_VERTEX_SHADER = /* glsl */ `
  attribute float aScale;
  attribute float aPhase;
  attribute vec3 aColorDark;
  attribute vec3 aColorLight;

  uniform float uTime;
  uniform float uWarpBoost;
  uniform float uPixelRatio;
  uniform float uIsDark;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 pos = position;

    // Gentle drift that accelerates into hyperspace during the first-scroll jump
    float zSpan = 185.0;
    float zMin = -165.0;
    float drift = uTime * (0.42 + uWarpBoost * 11.5) + aPhase * 14.0;
    pos.z = mod(pos.z - zMin + drift, zSpan) + zMin;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float depth = max(-mvPosition.z, 1.0);

    float twinkle = 0.68 + 0.32 * sin(uTime * (1.6 + aPhase * 1.4) + aPhase * 6.2831);
    float boostSize = 1.0 + uWarpBoost * 0.75;

    gl_PointSize = clamp((aScale * boostSize * uPixelRatio * 145.0) / depth, 1.4, 15.0);
    gl_Position = projectionMatrix * mvPosition;

    vColor = mix(aColorLight, aColorDark, uIsDark);
    float distFade = smoothstep(150.0, 20.0, depth) * smoothstep(1.5, 6.5, depth);
    float themeAlpha = mix(0.48, 0.92, uIsDark);
    vAlpha = distFade * twinkle * themeAlpha * (1.0 + uWarpBoost * 0.45);
  }
`;

const STARFIELD_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    float core = smoothstep(0.5, 0.06, d);
    float glow = pow(core, 1.7);
    gl_FragColor = vec4(vColor, glow * vAlpha);
  }
`;

const THRUSTER_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  attribute vec3 aColor;

  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float depth = max(-mvPosition.z, 1.0);
    gl_PointSize = clamp((aSize * uPixelRatio * 180.0) / depth, 1.5, 42.0);
    gl_Position = projectionMatrix * mvPosition;
    vColor = aColor;
    vAlpha = aAlpha;
  }
`;

const THRUSTER_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float soft = smoothstep(0.5, 0.02, d);
    float glow = pow(soft, 1.55);
    gl_FragColor = vec4(vColor, glow * vAlpha);
  }
`;

const ATMOSPHERE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPosition.xyz);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const ATMOSPHERE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;

  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    float fresnel = pow(1.0 - max(dot(vNormal, vViewDir), 0.0), 2.6);
    gl_FragColor = vec4(uColor, fresnel * uIntensity);
  }
`;

export class DimensionScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly fog: THREE.FogExp2;
  private readonly glowTexture: THREE.CanvasTexture;
  private readonly oceanTexture: THREE.CanvasTexture;
  private readonly indigoTexture: THREE.CanvasTexture;
  private readonly saturnRingTexture: THREE.CanvasTexture;
  private einsteinTexture: THREE.CanvasTexture | null = null;

  private readonly ambientLight: THREE.AmbientLight;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.PointLight;

  // Starfield & Hyperspace Streaks
  private starfieldMaterial!: THREE.ShaderMaterial;
  private warpStreakMaterial!: THREE.LineBasicMaterial;
  private warpStreaks!: THREE.LineSegments;

  // Einstein on his Rocket + 3D Thruster Trail + Boost Stardust
  private readonly einsteinGroup = new THREE.Group();
  private readonly einsteinRig = new THREE.Group();
  private einsteinMesh!: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private einsteinGlowSprite!: THREE.Sprite;
  private readonly thrusterCount = 104;
  private readonly thrusterParticles: ThrusterParticle[] = [];
  private thrusterPositions!: Float32Array;
  private thrusterColors!: Float32Array;
  private thrusterSizes!: Float32Array;
  private thrusterAlphas!: Float32Array;
  private thrusterGeo!: THREE.BufferGeometry;
  private thrusterMaterial!: THREE.ShaderMaterial;

  private readonly burstCount = 32;
  private readonly burstParticles: BurstParticle[] = [];
  private burstPositions!: Float32Array;
  private burstColors!: Float32Array;
  private burstSizes!: Float32Array;
  private burstAlphas!: Float32Array;
  private burstGeo!: THREE.BufferGeometry;
  private burstMaterial!: THREE.ShaderMaterial;

  // Act I/II — Cosmic Wormhole Ring
  private readonly wormholeGroup = new THREE.Group();
  private wormholeOuterRing!: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>;
  private wormholeInnerRing!: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>;
  private wormholeHalo!: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;

  // Act III — 3 Universes
  private readonly universe1Group = new THREE.Group();
  private u1Planet!: THREE.Mesh;
  private u1AtmoMat!: THREE.ShaderMaterial;
  private u1Moon!: THREE.Mesh;

  private readonly universe2Group = new THREE.Group();
  private u2Planet!: THREE.Mesh;
  private u2AtmoMat!: THREE.ShaderMaterial;
  private u2Ring!: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private u2Dust!: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;

  private readonly universe3Group = new THREE.Group();
  private u3Core!: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  private u3CoreGlow!: THREE.Sprite;
  private u3Galaxy!: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  private u3MoonA!: THREE.Mesh;
  private u3MoonB!: THREE.Mesh;

  // Delicate dotted cosmic flight trajectory spline
  private trajectoryDotsMat!: THREE.PointsMaterial;
  private trajectoryLineMat!: THREE.LineBasicMaterial;

  // Camera paths
  private readonly cameraPathCurve: THREE.CatmullRomCurve3;
  private readonly cameraLookCurve: THREE.CatmullRomCurve3;

  // Runtime state
  private isDark: boolean;
  private reducedMotion: boolean;
  private palette: UniversePalette;
  private viewportAspect = 16 / 9;
  private rafId: number | null = null;
  private disposed = false;
  private lastTimestamp = 0;
  private elapsedTime = 0;

  // Smoothed state
  private smoothWarp = 0;
  private smoothRealm = 0;
  private smoothPointerX = 0;
  private smoothPointerY = 0;
  private lastFov = 46;
  private rocketBoost = 0;
  private universePulses = [0, 0, 0];

  // Scroll velocity tracking for smooth forward Z-surge
  private prevScroll = 0;
  private smoothScrollRate = 0;
  private hasInitializedMotion = false;

  // Scratch vectors & colors (zero allocations in rAF loop)
  private readonly tmpBg = new THREE.Color();
  private readonly tmpBgA = new THREE.Color();
  private readonly tmpPos = new THREE.Vector3();
  private readonly tmpLook = new THREE.Vector3();
  private readonly tmpCurvePos = new THREE.Vector3();
  private readonly tmpCurveLook = new THREE.Vector3();
  private readonly tmpColorCyan = new THREE.Color("#22d3ee");
  private readonly tmpColorAmber = new THREE.Color("#fbbf24");
  private readonly tmpColorWhite = new THREE.Color("#ffffff");

  constructor(canvas: HTMLCanvasElement, options: DimensionSceneOptions = {}) {
    this.isDark = options.isDark ?? true;
    this.reducedMotion = options.reducedMotion ?? false;
    this.palette = this.isDark ? DARK_PALETTE : LIGHT_PALETTE;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.isDark ? 1.12 : 1.0;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    const width = canvas.clientWidth || window.innerWidth || 1;
    const height = canvas.clientHeight || window.innerHeight || 1;
    this.viewportAspect = width / height;
    this.renderer.setSize(width, height, false);

    this.scene = new THREE.Scene();
    this.scene.background = this.palette.bgLaunch.clone();
    this.fog = new THREE.FogExp2(this.palette.bgLaunch.getHex(), this.palette.fogDensity);
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(46, this.viewportAspect, 0.1, 260);
    this.camera.position.set(0, 0, 14);
    this.camera.lookAt(0, 0, -4);

    // Clean cosmic lighting rig
    this.ambientLight = new THREE.AmbientLight(0xdbeafe, this.palette.ambientIntensity);
    this.scene.add(this.ambientLight);

    this.keyLight = new THREE.DirectionalLight(0xf8fafc, this.palette.keyIntensity);
    this.keyLight.position.set(10, 14, 18);
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.PointLight(0x38bdf8, this.isDark ? 4.2 : 1.4, 90, 1.4);
    this.rimLight.position.set(0, 4, -20);
    this.scene.add(this.rimLight);

    // Procedural textures
    this.glowTexture = createGlowTexture();
    this.oceanTexture = createOceanPlanetTexture();
    this.indigoTexture = createIndigoPlanetTexture();
    this.saturnRingTexture = createSaturnRingTexture();

    // Smooth forward camera spline through Universes 01, 02, 03
    // Starts at (0, 0, -24) for seamless continuity from Act II warp
    this.cameraPathCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0, 0, -24),
        new THREE.Vector3(-0.35, 0.2, -36),
        new THREE.Vector3(-0.15, -0.12, -76),
        new THREE.Vector3(-0.3, 0.18, -116),
      ],
      false,
      "catmullrom",
      0.5,
    );

    this.cameraLookCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0, 0, -44),
        new THREE.Vector3(0.55, 0.1, -58),
        new THREE.Vector3(0.7, -0.06, -98),
        new THREE.Vector3(0.55, 0.08, -138),
      ],
      false,
      "catmullrom",
      0.5,
    );

    this.buildStarfield();
    this.buildWarpStreaks();
    this.buildWormholeRing();
    this.buildUniverses();
    this.buildFlightTrajectory();
    this.buildEinsteinRocket();

    this.applyTheme();

    // Load hand-drawn Einstein SVG texture asynchronously
    loadEinsteinTexture()
      .then((texture) => {
        if (this.disposed) {
          texture.dispose();
          return;
        }
        this.einsteinTexture = texture;
        this.einsteinMesh.material.map = texture;
        this.einsteinMesh.material.needsUpdate = true;
        this.einsteinMesh.visible = true;
        if (this.reducedMotion) {
          this.renderStaticFrame();
        }
      })
      .catch(() => {
        // Keep rocket trail & universe running gracefully if image fails
      });

    if (this.reducedMotion) {
      this.renderStaticFrame();
    } else {
      this.startLoop();
    }
  }

  private buildStarfield(): void {
    const count = 1200;
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const phases = new Float32Array(count);
    const colorsDark = new Float32Array(count * 3);
    const colorsLight = new Float32Array(count * 3);

    const darkPool = [
      new THREE.Color("#f8fafc"),
      new THREE.Color("#bae6fd"),
      new THREE.Color("#c7d2fe"),
      new THREE.Color("#e9d5ff"),
      new THREE.Color("#38bdf8"),
    ];
    const lightPool = [
      new THREE.Color("#0284c7"),
      new THREE.Color("#4f46e5"),
      new THREE.Color("#7c3aed"),
      new THREE.Color("#64748b"),
      new THREE.Color("#0891b2"),
    ];

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 3.4 + Math.pow(Math.random(), 0.72) * 28.0;
      const z = 20 - Math.random() * 185; // [20 .. -165]

      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = Math.sin(angle) * radius;
      positions[i * 3 + 2] = z;

      scales[i] = 0.65 + Math.random() * 1.95;
      phases[i] = Math.random();

      const idx = i % darkPool.length;
      const cd = darkPool[idx];
      const cl = lightPool[idx];

      colorsDark[i * 3] = cd.r;
      colorsDark[i * 3 + 1] = cd.g;
      colorsDark[i * 3 + 2] = cd.b;

      colorsLight[i * 3] = cl.r;
      colorsLight[i * 3 + 1] = cl.g;
      colorsLight[i * 3 + 2] = cl.b;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));
    geometry.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    geometry.setAttribute("aColorDark", new THREE.BufferAttribute(colorsDark, 3));
    geometry.setAttribute("aColorLight", new THREE.BufferAttribute(colorsLight, 3));

    this.starfieldMaterial = new THREE.ShaderMaterial({
      vertexShader: STARFIELD_VERTEX_SHADER,
      fragmentShader: STARFIELD_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uWarpBoost: { value: 0 },
        uPixelRatio: { value: this.renderer.getPixelRatio() },
        uIsDark: { value: this.isDark ? 1 : 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: this.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
    });

    const points = new THREE.Points(geometry, this.starfieldMaterial);
    points.frustumCulled = false;
    this.scene.add(points);
  }

  private buildWarpStreaks(): void {
    const streakCount = 110;
    const positions = new Float32Array(streakCount * 6);

    for (let i = 0; i < streakCount; i++) {
      const angle = (i / streakCount) * Math.PI * 2 + Math.random() * 0.2;
      const radius = 3.2 + Math.random() * 11.5;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      const zStart = 12 - Math.random() * 64;
      const length = 2.6 + Math.random() * 5.2;

      const base = i * 6;
      positions[base] = x;
      positions[base + 1] = y;
      positions[base + 2] = zStart;
      positions[base + 3] = x;
      positions[base + 4] = y;
      positions[base + 5] = zStart - length;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    this.warpStreakMaterial = new THREE.LineBasicMaterial({
      color: this.palette.cyanGlow,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: this.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
    });

    this.warpStreaks = new THREE.LineSegments(geo, this.warpStreakMaterial);
    this.scene.add(this.warpStreaks);
  }

  private buildWormholeRing(): void {
    this.wormholeGroup.position.set(0, 0, -12);
    this.scene.add(this.wormholeGroup);

    const outerGeo = new THREE.TorusGeometry(4.6, 0.055, 16, 96);
    const outerMat = new THREE.MeshBasicMaterial({
      color: this.palette.wormholeOuter,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: this.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.wormholeOuterRing = new THREE.Mesh(outerGeo, outerMat);
    this.wormholeGroup.add(this.wormholeOuterRing);

    const innerGeo = new THREE.TorusGeometry(3.85, 0.032, 12, 84);
    const innerMat = new THREE.MeshBasicMaterial({
      color: this.palette.wormholeInner,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      blending: this.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.wormholeInnerRing = new THREE.Mesh(innerGeo, innerMat);
    this.wormholeInnerRing.rotation.set(0.18, -0.14, 0);
    this.wormholeGroup.add(this.wormholeInnerRing);

    // Subtle cosmic stardust halo around the Wormhole Ring
    const haloCount = 120;
    const haloPos = new Float32Array(haloCount * 3);
    for (let i = 0; i < haloCount; i++) {
      const a = (i / haloCount) * Math.PI * 2 + Math.random() * 0.12;
      const r = 4.2 + Math.random() * 1.15;
      haloPos[i * 3] = Math.cos(a) * r;
      haloPos[i * 3 + 1] = Math.sin(a) * r;
      haloPos[i * 3 + 2] = (Math.random() - 0.5) * 0.9;
    }

    const haloGeo = new THREE.BufferGeometry();
    haloGeo.setAttribute("position", new THREE.BufferAttribute(haloPos, 3));

    const haloMat = new THREE.PointsMaterial({
      size: 0.24,
      map: this.glowTexture,
      color: this.palette.wormholeOuter,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      blending: this.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.wormholeHalo = new THREE.Points(haloGeo, haloMat);
    this.wormholeGroup.add(this.wormholeHalo);
  }

  private buildUniverses(): void {
    // ── Universe 01 (z = -42, Right side): Cosmic Blue Ice / Ocean Planet + Orbiting Moon
    this.universe1Group.position.set(6.2, 0.4, -42);
    this.scene.add(this.universe1Group);

    const u1PlanetGeo = new THREE.SphereGeometry(2.65, 48, 36);
    const u1PlanetMat = new THREE.MeshStandardMaterial({
      map: this.oceanTexture,
      roughness: 0.58,
      metalness: 0.08,
    });
    this.u1Planet = new THREE.Mesh(u1PlanetGeo, u1PlanetMat);
    this.u1Planet.rotation.z = 0.22;
    this.universe1Group.add(this.u1Planet);

    this.u1AtmoMat = new THREE.ShaderMaterial({
      vertexShader: ATMOSPHERE_VERTEX_SHADER,
      fragmentShader: ATMOSPHERE_FRAGMENT_SHADER,
      uniforms: {
        uColor: { value: this.palette.blueAccent.clone() },
        uIntensity: { value: 0.75 },
      },
      transparent: true,
      depthWrite: false,
      blending: this.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const u1Atmo = new THREE.Mesh(new THREE.SphereGeometry(2.96, 36, 28), this.u1AtmoMat);
    this.universe1Group.add(u1Atmo);

    const u1MoonMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      roughness: 0.72,
      metalness: 0.05,
    });
    this.u1Moon = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 18), u1MoonMat);
    this.universe1Group.add(this.u1Moon);

    // ── Universe 02 (z = -85, Right side): Nebula Indigo Ringed Saturn-Style Planet
    this.universe2Group.position.set(6.8, -0.25, -85);
    this.scene.add(this.universe2Group);

    const u2PlanetGeo = new THREE.SphereGeometry(2.45, 48, 36);
    const u2PlanetMat = new THREE.MeshStandardMaterial({
      map: this.indigoTexture,
      roughness: 0.62,
      metalness: 0.1,
    });
    this.u2Planet = new THREE.Mesh(u2PlanetGeo, u2PlanetMat);
    this.u2Planet.rotation.z = -0.28;
    this.universe2Group.add(this.u2Planet);

    this.u2AtmoMat = new THREE.ShaderMaterial({
      vertexShader: ATMOSPHERE_VERTEX_SHADER,
      fragmentShader: ATMOSPHERE_FRAGMENT_SHADER,
      uniforms: {
        uColor: { value: this.palette.indigoAccent.clone() },
        uIntensity: { value: 0.68 },
      },
      transparent: true,
      depthWrite: false,
      blending: this.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const u2Atmo = new THREE.Mesh(new THREE.SphereGeometry(2.74, 36, 28), this.u2AtmoMat);
    this.universe2Group.add(u2Atmo);

    const ringGeo = new THREE.RingGeometry(3.15, 5.15, 72);
    // Planar UVs so the radial canvas texture maps cleanly across the ring
    const ringPos = ringGeo.attributes.position;
    const ringUv = ringGeo.attributes.uv;
    for (let i = 0; i < ringPos.count; i++) {
      const x = ringPos.getX(i);
      const y = ringPos.getY(i);
      ringUv.setXY(i, x / 10.3 + 0.5, y / 10.3 + 0.5);
    }

    const ringMat = new THREE.MeshBasicMaterial({
      map: this.saturnRingTexture,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: this.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.u2Ring = new THREE.Mesh(ringGeo, ringMat);
    this.u2Ring.rotation.set(Math.PI * 0.41, 0.22, -0.24);
    this.universe2Group.add(this.u2Ring);

    // Drifting ring-plane starlight/asteroid dust
    const dustCount = 96;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 3.3 + Math.random() * 2.4;
      dustPos[i * 3] = Math.cos(a) * r;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * 0.45;
      dustPos[i * 3 + 2] = Math.sin(a) * r;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      size: 0.16,
      map: this.glowTexture,
      color: this.palette.indigoAccent,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: this.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.u2Dust = new THREE.Points(dustGeo, dustMat);
    this.u2Dust.rotation.set(0.32, 0.2, -0.24);
    this.universe2Group.add(this.u2Dust);

    // ── Universe 03 (z = -128, Right side): Starlight Violet Spiral Galaxy / Pulsar Star
    this.universe3Group.position.set(6.4, 0.35, -128);
    this.scene.add(this.universe3Group);

    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xf5f3ff,
      transparent: true,
      opacity: 0.95,
    });
    this.u3Core = new THREE.Mesh(new THREE.SphereGeometry(0.88, 32, 24), coreMat);
    this.universe3Group.add(this.u3Core);

    const coreGlowMat = new THREE.SpriteMaterial({
      map: this.glowTexture,
      color: this.palette.violetAccent,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: this.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.u3CoreGlow = new THREE.Sprite(coreGlowMat);
    this.u3CoreGlow.scale.set(5.4, 5.4, 1);
    this.universe3Group.add(this.u3CoreGlow);

    // Logarithmic 3-arm spiral galaxy
    const galaxyCount = 720;
    const gPos = new Float32Array(galaxyCount * 3);
    const gCol = new Float32Array(galaxyCount * 3);
    const cInner = new THREE.Color("#fde68a");
    const cMid = new THREE.Color("#c084fc");
    const cOuter = new THREE.Color("#38bdf8");
    const tmpC = new THREE.Color();

    for (let i = 0; i < galaxyCount; i++) {
      const arm = i % 3;
      const frac = Math.pow(Math.random(), 0.78);
      const radius = 0.85 + frac * 4.9;
      const spinAngle = radius * 0.95 + (arm / 3) * Math.PI * 2;
      const scatter = (1 - frac * 0.35) * 0.55;

      gPos[i * 3] = Math.cos(spinAngle) * radius + (Math.random() - 0.5) * scatter;
      gPos[i * 3 + 1] = (Math.random() - 0.5) * (0.42 * (1 - frac * 0.5));
      gPos[i * 3 + 2] = Math.sin(spinAngle) * radius + (Math.random() - 0.5) * scatter;

      if (frac < 0.45) {
        tmpC.lerpColors(cInner, cMid, frac / 0.45);
      } else {
        tmpC.lerpColors(cMid, cOuter, (frac - 0.45) / 0.55);
      }
      gCol[i * 3] = tmpC.r;
      gCol[i * 3 + 1] = tmpC.g;
      gCol[i * 3 + 2] = tmpC.b;
    }

    const galaxyGeo = new THREE.BufferGeometry();
    galaxyGeo.setAttribute("position", new THREE.BufferAttribute(gPos, 3));
    galaxyGeo.setAttribute("color", new THREE.BufferAttribute(gCol, 3));

    const galaxyMat = new THREE.PointsMaterial({
      size: 0.22,
      map: this.glowTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: this.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.u3Galaxy = new THREE.Points(galaxyGeo, galaxyMat);
    this.u3Galaxy.rotation.set(0.58, 0.15, -0.35);
    this.universe3Group.add(this.u3Galaxy);

    // Twin orbiting moons
    const moonAMat = new THREE.MeshStandardMaterial({
      color: 0xe9d5ff,
      emissive: 0x9333ea,
      emissiveIntensity: 0.35,
      roughness: 0.45,
    });
    const moonBMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.45,
    });
    this.u3MoonA = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 16), moonAMat);
    this.u3MoonB = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), moonBMat);
    this.universe3Group.add(this.u3MoonA, this.u3MoonB);
  }

  private buildFlightTrajectory(): void {
    const curve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-3.9, -0.35, 4),
        new THREE.Vector3(-2.8, -0.45, -12),
        new THREE.Vector3(-3.6, -0.4, -42),
        new THREE.Vector3(-3.3, -0.48, -64),
        new THREE.Vector3(-3.7, -0.42, -85),
        new THREE.Vector3(-3.3, -0.46, -106),
        new THREE.Vector3(-3.6, -0.38, -128),
        new THREE.Vector3(-3.4, -0.32, -148),
      ],
      false,
      "catmullrom",
      0.5,
    );

    const dotCount = 210;
    const points = curve.getPoints(dotCount);
    const dotGeo = new THREE.BufferGeometry().setFromPoints(points);

    this.trajectoryDotsMat = new THREE.PointsMaterial({
      size: 0.18,
      map: this.glowTexture,
      color: this.palette.cyanGlow,
      transparent: true,
      opacity: this.palette.splineOpacity,
      depthWrite: false,
      blending: this.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.scene.add(new THREE.Points(dotGeo, this.trajectoryDotsMat));

    const lineGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(120));
    this.trajectoryLineMat = new THREE.LineBasicMaterial({
      color: this.palette.indigoAccent,
      transparent: true,
      opacity: this.palette.splineOpacity * 0.34,
      depthWrite: false,
      blending: this.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.scene.add(new THREE.Line(lineGeo, this.trajectoryLineMat));
  }

  private buildEinsteinRocket(): void {
    this.scene.add(this.einsteinGroup);
    // YXZ order: local Z spin/pitch happens in rocket's own plane, then Y heading turns nose right (0) or left (PI)
    this.einsteinRig.rotation.order = "YXZ";
    this.einsteinGroup.add(this.einsteinRig);

    // Subtle cosmic aura behind Einstein's rocket
    const glowMat = new THREE.SpriteMaterial({
      map: this.glowTexture,
      color: this.palette.cyanGlow,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      blending: this.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.einsteinGlowSprite = new THREE.Sprite(glowMat);
    this.einsteinGlowSprite.scale.set(4.6, 4.6, 1);
    this.einsteinGlowSprite.position.set(-0.2, -0.25, -0.2);
    this.einsteinRig.add(this.einsteinGlowSprite);

    // Einstein on his Rocket billboard plane
    const planeGeo = new THREE.PlaneGeometry(4.1, 4.1);
    const planeMat = new THREE.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.einsteinMesh = new THREE.Mesh(planeGeo, planeMat);
    this.einsteinMesh.visible = false; // Shown once SVG canvas texture is ready
    this.einsteinMesh.renderOrder = 4;
    this.einsteinRig.add(this.einsteinMesh);

    // Dynamic 3D Rocket Thruster Particle Trail (104 particles emitting from rear nozzle)
    this.thrusterPositions = new Float32Array(this.thrusterCount * 3);
    this.thrusterColors = new Float32Array(this.thrusterCount * 3);
    this.thrusterSizes = new Float32Array(this.thrusterCount);
    this.thrusterAlphas = new Float32Array(this.thrusterCount);

    for (let i = 0; i < this.thrusterCount; i++) {
      const life = 0.32 + Math.random() * 0.45;
      this.thrusterParticles.push({
        age: Math.random() * life,
        life,
        speed: 3.4 + Math.random() * 2.8,
        spreadY: (Math.random() - 0.5) * 0.42,
        spreadZ: (Math.random() - 0.5) * 0.42,
        sizeSeed: 0.16 + Math.random() * 0.24,
        colorType: i % 5 === 0 ? 2 : i % 3 === 0 ? 1 : 0,
      });
    }

    this.thrusterGeo = new THREE.BufferGeometry();
    this.thrusterGeo.setAttribute("position", new THREE.BufferAttribute(this.thrusterPositions, 3));
    this.thrusterGeo.setAttribute("aColor", new THREE.BufferAttribute(this.thrusterColors, 3));
    this.thrusterGeo.setAttribute("aSize", new THREE.BufferAttribute(this.thrusterSizes, 1));
    this.thrusterGeo.setAttribute("aAlpha", new THREE.BufferAttribute(this.thrusterAlphas, 1));

    this.thrusterMaterial = new THREE.ShaderMaterial({
      vertexShader: THRUSTER_VERTEX_SHADER,
      fragmentShader: THRUSTER_FRAGMENT_SHADER,
      uniforms: {
        uPixelRatio: { value: this.renderer.getPixelRatio() },
      },
      transparent: true,
      depthWrite: false,
      blending: this.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
    });

    const thrusterPoints = new THREE.Points(this.thrusterGeo, this.thrusterMaterial);
    thrusterPoints.frustumCulled = false;
    thrusterPoints.renderOrder = 3;
    this.einsteinRig.add(thrusterPoints);

    // Step-completion golden-cyan stardust burst around Einstein
    this.burstPositions = new Float32Array(this.burstCount * 3);
    this.burstColors = new Float32Array(this.burstCount * 3);
    this.burstSizes = new Float32Array(this.burstCount);
    this.burstAlphas = new Float32Array(this.burstCount);

    for (let i = 0; i < this.burstCount; i++) {
      const theta = (i / this.burstCount) * Math.PI * 2 + Math.random() * 0.2;
      const phi = (Math.random() - 0.5) * 0.9;
      const speed = 1.6 + Math.random() * 1.9;
      this.burstParticles.push({
        vx: Math.cos(theta) * Math.cos(phi) * speed,
        vy: Math.sin(theta) * Math.cos(phi) * speed,
        vz: Math.sin(phi) * speed * 0.6,
        phase: Math.random(),
        colorType: i % 2,
      });
    }

    this.burstGeo = new THREE.BufferGeometry();
    this.burstGeo.setAttribute("position", new THREE.BufferAttribute(this.burstPositions, 3));
    this.burstGeo.setAttribute("aColor", new THREE.BufferAttribute(this.burstColors, 3));
    this.burstGeo.setAttribute("aSize", new THREE.BufferAttribute(this.burstSizes, 1));
    this.burstGeo.setAttribute("aAlpha", new THREE.BufferAttribute(this.burstAlphas, 1));

    this.burstMaterial = new THREE.ShaderMaterial({
      vertexShader: THRUSTER_VERTEX_SHADER,
      fragmentShader: THRUSTER_FRAGMENT_SHADER,
      uniforms: {
        uPixelRatio: { value: this.renderer.getPixelRatio() },
      },
      transparent: true,
      depthWrite: false,
      blending: this.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
    });

    const burstPoints = new THREE.Points(this.burstGeo, this.burstMaterial);
    burstPoints.frustumCulled = false;
    burstPoints.renderOrder = 5;
    this.einsteinGroup.add(burstPoints);
  }

  private applyTheme(): void {
    this.palette = this.isDark ? DARK_PALETTE : LIGHT_PALETTE;
    const blending = this.isDark ? THREE.AdditiveBlending : THREE.NormalBlending;

    this.renderer.toneMappingExposure = this.isDark ? 1.12 : 1.0;
    this.fog.density = this.palette.fogDensity;
    this.ambientLight.intensity = this.palette.ambientIntensity;
    this.keyLight.intensity = this.palette.keyIntensity;
    this.rimLight.intensity = this.isDark ? 4.2 : 1.4;

    // Starfield & Warp Streaks
    this.starfieldMaterial.uniforms.uIsDark.value = this.isDark ? 1 : 0;
    this.starfieldMaterial.blending = blending;
    this.starfieldMaterial.needsUpdate = true;

    this.warpStreakMaterial.color.copy(this.palette.cyanGlow);
    this.warpStreakMaterial.blending = blending;
    this.warpStreakMaterial.needsUpdate = true;

    // Wormhole Ring
    this.wormholeOuterRing.material.color.copy(this.palette.wormholeOuter);
    this.wormholeOuterRing.material.blending = blending;
    this.wormholeOuterRing.material.needsUpdate = true;

    this.wormholeInnerRing.material.color.copy(this.palette.wormholeInner);
    this.wormholeInnerRing.material.blending = blending;
    this.wormholeInnerRing.material.needsUpdate = true;

    this.wormholeHalo.material.color.copy(this.palette.wormholeOuter);
    this.wormholeHalo.material.blending = blending;
    this.wormholeHalo.material.needsUpdate = true;

    // Universes
    this.u1AtmoMat.uniforms.uColor.value.copy(this.palette.blueAccent);
    this.u1AtmoMat.uniforms.uIntensity.value = this.isDark ? 0.78 : 0.45;
    this.u1AtmoMat.blending = blending;
    this.u1AtmoMat.needsUpdate = true;

    this.u2AtmoMat.uniforms.uColor.value.copy(this.palette.indigoAccent);
    this.u2AtmoMat.uniforms.uIntensity.value = this.isDark ? 0.7 : 0.4;
    this.u2AtmoMat.blending = blending;
    this.u2AtmoMat.needsUpdate = true;

    this.u2Ring.material.blending = blending;
    this.u2Ring.material.opacity = this.isDark ? 0.85 : 0.68;
    this.u2Ring.material.needsUpdate = true;

    this.u2Dust.material.color.copy(this.palette.indigoAccent);
    this.u2Dust.material.blending = blending;
    this.u2Dust.material.needsUpdate = true;

    this.u3CoreGlow.material.color.copy(this.palette.violetAccent);
    this.u3CoreGlow.material.blending = blending;
    this.u3CoreGlow.material.opacity = this.isDark ? 0.88 : 0.56;
    this.u3CoreGlow.material.needsUpdate = true;

    this.u3Galaxy.material.blending = blending;
    this.u3Galaxy.material.opacity = this.isDark ? 0.9 : 0.76;
    this.u3Galaxy.material.needsUpdate = true;

    // Trajectory
    this.trajectoryDotsMat.color.copy(this.palette.cyanGlow);
    this.trajectoryDotsMat.opacity = this.palette.splineOpacity;
    this.trajectoryDotsMat.blending = blending;
    this.trajectoryDotsMat.needsUpdate = true;

    this.trajectoryLineMat.color.copy(this.palette.indigoAccent);
    this.trajectoryLineMat.opacity = this.palette.splineOpacity * 0.34;
    this.trajectoryLineMat.blending = blending;
    this.trajectoryLineMat.needsUpdate = true;

    // Einstein aura & thruster
    this.einsteinGlowSprite.material.color.copy(this.palette.cyanGlow);
    this.einsteinGlowSprite.material.blending = blending;
    this.einsteinGlowSprite.material.opacity = this.isDark ? 0.24 : 0.14;
    this.einsteinGlowSprite.material.needsUpdate = true;

    this.thrusterMaterial.blending = blending;
    this.thrusterMaterial.needsUpdate = true;

    this.burstMaterial.blending = blending;
    this.burstMaterial.needsUpdate = true;
  }

  public setTheme(isDark: boolean): void {
    if (this.disposed || this.isDark === isDark) return;
    this.isDark = isDark;
    this.applyTheme();
    if (this.reducedMotion) {
      this.renderStaticFrame();
    }
  }

  public setReducedMotion(reduced: boolean): void {
    if (this.disposed || this.reducedMotion === reduced) return;
    this.reducedMotion = reduced;
    if (reduced) {
      this.stopLoop();
      this.renderStaticFrame();
    } else {
      this.startLoop();
    }
  }

  public resize(width: number, height: number): void {
    if (this.disposed || width <= 0 || height <= 0) return;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    this.viewportAspect = width / height;
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = this.viewportAspect;
    this.camera.updateProjectionMatrix();

    this.starfieldMaterial.uniforms.uPixelRatio.value = pixelRatio;
    this.thrusterMaterial.uniforms.uPixelRatio.value = pixelRatio;
    this.burstMaterial.uniforms.uPixelRatio.value = pixelRatio;

    if (this.reducedMotion) {
      this.renderStaticFrame();
    }
  }

  private renderStaticFrame(): void {
    this.smoothWarp = clamp01(dimensionState.warpProgress);
    this.smoothRealm = clamp01(dimensionState.realmProgress);
    this.smoothPointerX = 0;
    this.smoothPointerY = 0;
    this.updateScene(0, 0);
    this.renderer.render(this.scene, this.camera);
  }

  private startLoop(): void {
    if (this.rafId !== null || this.disposed) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      if (this.disposed) return;
      const dt = Math.min((now - this.lastTimestamp) / 1000, 0.05);
      this.lastTimestamp = now;
      this.elapsedTime += dt;

      this.updateScene(dt, this.elapsedTime);
      this.renderer.render(this.scene, this.camera);
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private updateThrusterParticles(dt: number, flare: number): void {
    // Nozzle local position matching `/einstein-metallic.jpg` rear thruster origin on the 4.1x4.1 plane
    const nozzleX = -1.28;
    const nozzleY = -0.56;
    const nozzleZ = -0.06;

    // Rocket exhaust shoots behind the rear nozzle along (-0.98, -0.18)
    const dirX = -0.98;
    const dirY = -0.18;
    const speedScale = 1 + flare * 1.9;
    const sizeBoost = 1 + flare * 0.72;
    const themeAlpha = this.isDark ? 0.92 : 0.72;

    for (let i = 0; i < this.thrusterCount; i++) {
      const p = this.thrusterParticles[i];
      if (dt > 0) {
        p.age += dt * (1 + flare * 0.85);
        if (p.age >= p.life) {
          p.age -= p.life;
        }
      }

      const norm = clamp01(p.age / p.life);
      const dist = norm * p.speed * p.life * speedScale;

      const idx3 = i * 3;
      this.thrusterPositions[idx3] = nozzleX + dirX * dist;
      this.thrusterPositions[idx3 + 1] = nozzleY + dirY * dist + p.spreadY * norm * (1 + flare * 0.35);
      this.thrusterPositions[idx3 + 2] = nozzleZ + p.spreadZ * norm;

      const col =
        p.colorType === 2
          ? this.tmpColorWhite
          : p.colorType === 1
            ? this.tmpColorAmber
            : this.tmpColorCyan;

      this.thrusterColors[idx3] = col.r;
      this.thrusterColors[idx3 + 1] = col.g;
      this.thrusterColors[idx3 + 2] = col.b;

      this.thrusterSizes[i] = p.sizeSeed * (1 - norm * 0.65) * sizeBoost;
      this.thrusterAlphas[i] = Math.sin(Math.min(1, norm * 4) * Math.PI * 0.5) * (1 - norm) * themeAlpha;
    }

    (this.thrusterGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.thrusterGeo.attributes.aColor as THREE.BufferAttribute).needsUpdate = true;
    (this.thrusterGeo.attributes.aSize as THREE.BufferAttribute).needsUpdate = true;
    (this.thrusterGeo.attributes.aAlpha as THREE.BufferAttribute).needsUpdate = true;
  }

  private updateBoostBurst(): void {
    const b = this.rocketBoost;
    const progress = 1 - b; // 0 at trigger -> 1 as it fades
    const visibleAlpha = b > 0.01 ? b * (this.isDark ? 0.95 : 0.78) : 0;

    for (let i = 0; i < this.burstCount; i++) {
      const p = this.burstParticles[i];
      const travel = progress * (1.2 + p.phase * 1.1);
      const idx3 = i * 3;
      this.burstPositions[idx3] = p.vx * travel;
      this.burstPositions[idx3 + 1] = p.vy * travel;
      this.burstPositions[idx3 + 2] = p.vz * travel;

      const col = p.colorType === 0 ? this.tmpColorGold() : this.tmpColorCyan;
      this.burstColors[idx3] = col.r;
      this.burstColors[idx3 + 1] = col.g;
      this.burstColors[idx3 + 2] = col.b;

      this.burstSizes[i] = (0.14 + p.phase * 0.18) * (0.6 + b * 0.8);
      this.burstAlphas[i] = visibleAlpha;
    }

    (this.burstGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.burstGeo.attributes.aColor as THREE.BufferAttribute).needsUpdate = true;
    (this.burstGeo.attributes.aSize as THREE.BufferAttribute).needsUpdate = true;
    (this.burstGeo.attributes.aAlpha as THREE.BufferAttribute).needsUpdate = true;
  }

  private tmpColorGold(): THREE.Color {
    return this.tmpColorAmber;
  }

  private updateScene(dt: number, t: number): void {
    const damp = dt > 0 ? 1 - Math.exp(-8.5 * dt) : 1;
    const pointerDamp = dt > 0 ? 1 - Math.exp(-5.0 * dt) : 1;

    const targetWarp = clamp01(dimensionState.warpProgress);
    const targetRealm = clamp01(dimensionState.realmProgress);

    this.smoothWarp += (targetWarp - this.smoothWarp) * damp;
    this.smoothRealm += (targetRealm - this.smoothRealm) * damp;
    this.smoothPointerX += (dimensionState.pointerX - this.smoothPointerX) * pointerDamp;
    this.smoothPointerY += (dimensionState.pointerY - this.smoothPointerY) * pointerDamp;

    const w = this.smoothWarp;
    const r = this.smoothRealm;
    const wEase = smoothstep(w);
    const warpBell = Math.sin(w * Math.PI);

    // Handle step-completion rocket boost & universe pulse
    if (dimensionState.pulseIntensity > 0.001) {
      const idx = Math.max(0, Math.min(2, dimensionState.pulseLevelIndex));
      this.rocketBoost = Math.max(this.rocketBoost, dimensionState.pulseIntensity);
      this.universePulses[idx] = Math.max(this.universePulses[idx], dimensionState.pulseIntensity);
      if (dt > 0) {
        dimensionState.pulseIntensity *= Math.exp(-2.8 * dt);
        if (dimensionState.pulseIntensity < 0.002) {
          dimensionState.pulseIntensity = 0;
        }
      }
    }
    if (dt > 0) {
      if (this.rocketBoost > 0.001) {
        this.rocketBoost *= Math.exp(-2.6 * dt);
        if (this.rocketBoost < 0.002) this.rocketBoost = 0;
      }
      for (let i = 0; i < 3; i++) {
        if (this.universePulses[i] > 0.001) {
          this.universePulses[i] *= Math.exp(-2.8 * dt);
          if (this.universePulses[i] < 0.002) this.universePulses[i] = 0;
        }
      }
    }

    // 1. Atmosphere & Fog smooth transition: Launch -> Universe 01 -> Universe 02 -> Universe 03
    if (r <= 0.5) {
      this.tmpBgA.lerpColors(this.palette.bgUniverse1, this.palette.bgUniverse2, smoothstep(r / 0.5));
    } else {
      this.tmpBgA.lerpColors(this.palette.bgUniverse2, this.palette.bgUniverse3, smoothstep((r - 0.5) / 0.5));
    }
    this.tmpBg.lerpColors(this.palette.bgLaunch, this.tmpBgA, wEase);
    if (warpBell > 0.001) {
      this.tmpBg.lerp(this.palette.bgWarpTint, warpBell * 0.42);
    }

    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.copy(this.tmpBg);
    }
    this.fog.color.copy(this.tmpBg);

    // 2. Camera choreography (Act I -> Act II -> Act III)
    const warpPosZ = 14 - 38 * wEase; // 14 -> -24
    const warpLookZ = -4 - 40 * wEase; // -4 -> -44

    if (r > 0.0005 && w > 0.9) {
      const realmBlend = smoothstep((w - 0.9) / 0.1);
      this.cameraPathCurve.getPoint(r, this.tmpCurvePos);
      this.cameraLookCurve.getPoint(r, this.tmpCurveLook);
      this.tmpPos.set(0, 0, warpPosZ).lerp(this.tmpCurvePos, realmBlend);
      this.tmpLook.set(0, 0, warpLookZ).lerp(this.tmpCurveLook, realmBlend);
    } else {
      this.tmpPos.set(0, 0, warpPosZ);
      this.tmpLook.set(0, 0, warpLookZ);
    }

    const parallaxScale = (1 - warpBell * 0.55) * (this.reducedMotion ? 0 : 1);
    const px = this.smoothPointerX * 0.85 * parallaxScale;
    const py = -this.smoothPointerY * 0.55 * parallaxScale;

    this.camera.position.set(this.tmpPos.x + px, this.tmpPos.y + py, this.tmpPos.z);
    this.camera.lookAt(this.tmpLook.x + px * 0.35, this.tmpLook.y + py * 0.35, this.tmpLook.z);

    if (!this.reducedMotion) {
      this.camera.rotation.z += warpBell * 0.11 - this.smoothPointerX * 0.022;
    }

    // Dynamic FOV widening during first-scroll hyperspace jump: 46 -> 76 -> 50
    const targetFov = 46 + 4 * wEase + 28 * warpBell + this.rocketBoost * 2.5;
    if (Math.abs(targetFov - this.lastFov) > 0.02) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
      this.lastFov = targetFov;
    }

    // Rim light glides gently with the camera
    this.rimLight.position.set(this.camera.position.x * 0.6, 4.0, this.camera.position.z - 18);

    // 3. Einstein on his Rocket: SMOOTH, PURELY FORWARD FLIGHT (never spins or flips)
    const isNarrow = this.viewportAspect < 0.85;
    const narrowFactor = isNarrow ? clamp01((0.85 - this.viewportAspect) / 0.4) : 0;

    // Track real scroll velocity (frame-rate independent) for smooth forward Z-surge
    const rawScroll = clamp01(dimensionState.scrollProgress);
    if (!this.hasInitializedMotion) {
      this.prevScroll = rawScroll;
      this.hasInitializedMotion = true;
    } else if (dt > 0) {
      const scrollVel = rawScroll - this.prevScroll;
      this.prevScroll = rawScroll;
      const instScrollRate = scrollVel / Math.max(dt, 0.004);
      const rateDamp = 1 - Math.exp(-9.0 * dt);
      this.smoothScrollRate += (instScrollRate - this.smoothScrollRate) * rateDamp;
    }

    // Responsive scale & clean left-margin forward flight lane (clear of hero headline & intro box):
    const wideBonus = Math.max(0, Math.min(0.85, (this.viewportAspect - 1.35) * 1.4));
    const baseScale = 0.82 - narrowFactor * 0.26;
    const baseHeroX = -4.95 - wideBonus + narrowFactor * 3.55;
    const baseHeroY = 0.25 + narrowFactor * 1.65;
    const warpGlideX = warpBell * (0.85 - narrowFactor * 0.55);
    const realmLaneX =
      (-4.55 - wideBonus * 0.6 + Math.sin(r * Math.PI * 2) * 0.25) * (1 - narrowFactor * 0.65) -
      narrowFactor * 0.02;

    const targetOffsetX = THREE.MathUtils.lerp(baseHeroX, realmLaneX, wEase) + warpGlideX;

    const bobY = this.reducedMotion ? 0 : Math.sin(t * 1.9) * 0.18;
    const boostSurgeY = this.rocketBoost * 0.24;
    const boostSurgeZ = -this.rocketBoost * 1.1;

    const targetOffsetY =
      THREE.MathUtils.lerp(baseHeroY, 0.22 + Math.sin(r * Math.PI * 2) * 0.28 + narrowFactor * 1.1, wEase) +
      bobY +
      boostSurgeY;

    // Forward Z-surge: surges smoothly forward in -Z during warp, scroll, and step completion
    const scrollSurgeZ = this.reducedMotion ? 0 : -Math.min(2.4, Math.abs(this.smoothScrollRate) * 0.9);
    const warpSurgeZ = -warpBell * 3.2;
    const targetOffsetZ = -9.5 + warpSurgeZ + scrollSurgeZ + boostSurgeZ;

    const einsteinX = this.camera.position.x + targetOffsetX - this.smoothPointerX * 0.4 * parallaxScale;
    const einsteinY = this.camera.position.y + targetOffsetY + this.smoothPointerY * 0.25 * parallaxScale;
    const einsteinZ = this.camera.position.z + targetOffsetZ;

    this.einsteinGroup.position.set(einsteinX, einsteinY, einsteinZ);

    const dynamicScale = baseScale * (1 + this.rocketBoost * 0.08 - warpBell * 0.04);
    this.einsteinGroup.scale.setScalar(dynamicScale);

    // Subtle, upright forward flight attitude — strictly clamped, ZERO spinning or flipping
    const scrollActivity = Math.min(1.0, Math.abs(this.smoothScrollRate) * 0.75);
    const rawPitchZ =
      0.015 +
      warpBell * 0.055 +
      scrollActivity * 0.025 +
      this.rocketBoost * 0.03 +
      (this.reducedMotion ? 0 : Math.sin(t * 1.35) * 0.014) -
      this.smoothPointerX * 0.025 * parallaxScale;
    const pitchZ = THREE.MathUtils.clamp(rawPitchZ, -0.08, 0.08);
    const yawY = THREE.MathUtils.clamp(this.smoothPointerX * 0.06 * parallaxScale, -0.06, 0.06);
    const tiltX = THREE.MathUtils.clamp(-this.smoothPointerY * 0.04 * parallaxScale, -0.04, 0.04);

    this.einsteinGroup.rotation.set(0, 0, 0);
    this.einsteinRig.rotation.set(tiltX, yawY, pitchZ);

    // Aura & thruster flare during warp, fast scrolling & step-completion boosts
    const flare = Math.min(1.6, warpBell * 1.15 + scrollActivity * 0.75 + this.rocketBoost * 1.3);
    this.einsteinGlowSprite.scale.setScalar(4.4 + flare * 1.8);
    this.einsteinGlowSprite.material.opacity = (this.isDark ? 0.22 : 0.12) + flare * (this.isDark ? 0.28 : 0.14);

    // Update 3D Rocket Thruster Particles & Boost Stardust
    this.updateThrusterParticles(dt, flare);
    this.updateBoostBurst();

    // 4. Starfield & Hyperspace Streaks
    this.starfieldMaterial.uniforms.uTime.value = t;
    this.starfieldMaterial.uniforms.uWarpBoost.value = warpBell + this.rocketBoost * 0.35;

    this.warpStreaks.position.z = this.camera.position.z - 14;
    this.warpStreakMaterial.opacity = warpBell * (this.isDark ? 0.58 : 0.35);

    // 5. Act I/II — Cosmic Wormhole Ring animation
    const wormholeExpand = 1 + smoothstep((w - 0.12) / 0.72) * 0.65;
    const wormholeFade = 1 - smoothstep((w - 0.65) / 0.35);
    this.wormholeGroup.scale.setScalar(wormholeExpand);
    this.wormholeOuterRing.rotation.z = t * 0.22;
    this.wormholeInnerRing.rotation.z = -t * 0.32;
    this.wormholeHalo.rotation.z = t * 0.14;
    this.wormholeOuterRing.material.opacity = (0.68 + warpBell * 0.25) * wormholeFade;
    this.wormholeInnerRing.material.opacity = (0.52 + warpBell * 0.3) * wormholeFade;
    this.wormholeHalo.material.opacity = (0.72 + warpBell * 0.2) * wormholeFade;

    // 6. Act III — 3 Universes gentle motion & step-completion pulse
    // Universe 01: Ice / Ocean Planet
    const p1 = this.universePulses[0];
    this.universe1Group.position.y = 0.4 + Math.sin(t * 0.7) * 0.25;
    this.universe1Group.scale.setScalar(1 + p1 * 0.12);
    this.u1Planet.rotation.y = t * 0.14;
    const m1Angle = t * 0.48;
    this.u1Moon.position.set(Math.cos(m1Angle) * 4.1, Math.sin(m1Angle) * 1.15, Math.sin(m1Angle) * 3.8);

    // Universe 02: Ringed Saturn-Style Planet
    const p2 = this.universePulses[1];
    this.universe2Group.position.y = -0.25 + Math.sin(t * 0.65 + 1.8) * 0.25;
    this.universe2Group.scale.setScalar(1 + p2 * 0.12);
    this.u2Planet.rotation.y = t * 0.12;
    this.u2Ring.rotation.z = -0.24 + t * 0.08;
    this.u2Dust.rotation.y = t * 0.16;

    // Universe 03: Spiral Galaxy / Pulsar Star
    const p3 = this.universePulses[2];
    this.universe3Group.position.y = 0.35 + Math.sin(t * 0.75 + 3.4) * 0.25;
    this.universe3Group.scale.setScalar(1 + p3 * 0.14);
    this.u3Galaxy.rotation.y = t * 0.2;
    const pulsarBreath = 1 + Math.sin(t * 2.6) * 0.06 + p3 * 0.25;
    this.u3Core.scale.setScalar(pulsarBreath);
    this.u3CoreGlow.scale.setScalar(5.4 * pulsarBreath);

    const m3a = t * 0.55;
    const m3b = -t * 0.42 + 2.1;
    this.u3MoonA.position.set(Math.cos(m3a) * 3.6, Math.sin(m3a) * 1.6, Math.sin(m3a) * 3.2);
    this.u3MoonB.position.set(Math.cos(m3b) * 4.5, -Math.sin(m3b) * 1.4, Math.sin(m3b) * 4.0);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.stopLoop();

    const disposedGeometries = new Set<THREE.BufferGeometry>();
    const disposedMaterials = new Set<THREE.Material>();

    this.scene.traverse((obj) => {
      if (
        obj instanceof THREE.Mesh ||
        obj instanceof THREE.Points ||
        obj instanceof THREE.Line ||
        obj instanceof THREE.LineSegments ||
        obj instanceof THREE.Sprite
      ) {
        if ("geometry" in obj && obj.geometry && !disposedGeometries.has(obj.geometry)) {
          obj.geometry.dispose();
          disposedGeometries.add(obj.geometry);
        }

        const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of materials) {
          if (mat && !disposedMaterials.has(mat)) {
            mat.dispose();
            disposedMaterials.add(mat);
          }
        }
      }
    });

    this.glowTexture.dispose();
    this.oceanTexture.dispose();
    this.indigoTexture.dispose();
    this.saturnRingTexture.dispose();
    this.einsteinTexture?.dispose();
    this.renderer.dispose();
  }
}
