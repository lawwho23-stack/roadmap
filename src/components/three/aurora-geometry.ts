import * as THREE from "three";
import { SimplexNoise } from "three/examples/jsm/math/SimplexNoise.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Deterministic PRNG so ridges / particles look identical on every load. */
export function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const smooth = THREE.MathUtils.smoothstep;

/* -------------------------------------------------------------------------- */
/* Terrain                                                                    */
/* -------------------------------------------------------------------------- */

export interface RidgeOptions {
  width: number;
  depth: number;
  segX: number;
  segZ: number;
  height: number;
  seed: number;
  /** World z of the ridge centre. */
  z: number;
  /** Half-width of the low fjord channel around x = 0 (0 = none). */
  channel: number;
  /** Base noise frequency. */
  freq: number;
}

/**
 * Ridged-fbm mountain ridge, faceted (non-indexed), with a per-vertex
 * material class `aMat` (0 rock → 0.5 ice → 1 snow) so the theme can recolour it.
 */
/** Ridge surface height at world x and ridge-local z (z - o.z), before faceting. */
export function ridgeHeight(simplex: SimplexNoise, o: RidgeOptions, x: number, z: number): number {
  let h = 0;
  let amp = 1;
  let f = o.freq;
  for (let k = 0; k < 5; k++) {
    h += amp * (1 - Math.abs(simplex.noise(x * f + o.seed, z * f - o.seed * 0.7)));
    amp *= 0.5;
    f *= 2.07;
  }
  h /= 1.9375;
  // Back edge tall, front edge sinks below the water line.
  const back = smooth(-z, -o.depth * 0.5, o.depth * 0.35);
  const front = smooth(-z, -o.depth * 0.5, -o.depth * 0.15);
  const channel = o.channel > 0 ? 0.18 + 0.82 * smooth(Math.abs(x), o.channel * 0.4, o.channel * 1.6) : 1;
  return Math.pow(h, 2.6) * o.height * (0.2 + 0.8 * back) * channel * front - 0.6;
}

export function buildRidge(simplex: SimplexNoise, o: RidgeOptions): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(o.width, o.depth, o.segX, o.segZ);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, ridgeHeight(simplex, o, pos.getX(i), pos.getZ(i)));
  }
  g.translate(0, 0, o.z);
  const geo = g.toNonIndexed();
  g.dispose();
  geo.computeVertexNormals();
  return paintTerrain(geo, o.height);
}

/** Foreground shelf height at world x and local z (world z - 4). */
export function foregroundHeight(simplex: SimplexNoise, x: number, z: number): number {
  const n = 1 - Math.abs(simplex.noise(x * 0.09 + 40, z * 0.09));
  const n2 = simplex.noise(x * 0.3, z * 0.3 + 9);
  // Rocky outcrops frame the lower corners; the centre stays open water.
  const side = smooth(Math.abs(x), 6, 34);
  const shore = smooth(z, -13, -2);
  return (side * (1.2 + n * 3.2 + Math.max(0, Math.abs(x) - 30) * 0.12) + n2 * 0.25) * shore - 0.7;
}

/** Low icy shelf the viewer stands on; rises at the sides to frame the view. */
export function buildForeground(simplex: SimplexNoise, segX: number, segZ: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(140, 26, segX, segZ);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, foregroundHeight(simplex, pos.getX(i), pos.getZ(i)));
  }
  g.translate(0, 0, 4);
  const geo = g.toNonIndexed();
  g.dispose();
  geo.computeVertexNormals();
  return paintTerrain(geo, 8);
}

function paintTerrain(geo: THREE.BufferGeometry, height: number): THREE.BufferGeometry {
  const p = geo.attributes.position;
  const n = geo.attributes.normal;
  const mat = new Float32Array(p.count);
  for (let i = 0; i < p.count; i += 3) {
    const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    const ny = n.getY(i);
    const t = y / height;
    let m = 0.5 * smooth(t, 0.05, 0.3);
    if (t > 0.42 || (t > 0.16 && ny > 0.78) || (t > 0.02 && ny > 0.93)) m = 1;
    else if (ny < 0.45) m *= 0.4; // steep faces stay rocky
    mat[i] = m;
    mat[i + 1] = m;
    mat[i + 2] = m;
  }
  geo.setAttribute("aMat", new THREE.BufferAttribute(mat, 1));
  geo.deleteAttribute("uv");
  return geo;
}

export function mergeTerrain(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  if (!merged) throw new Error("terrain merge failed");
  return merged;
}

/* -------------------------------------------------------------------------- */
/* Aurora ribbons                                                             */
/* -------------------------------------------------------------------------- */

export interface RibbonDef {
  /** Control points in the xz plane. */
  pts: [number, number][];
  y0: number;
  h: number;
  seed: number;
  gain: number;
}

/** All curtains merged into one geometry (one draw call). */
export function buildRibbons(defs: RibbonDef[], segX: number, segY: number): THREE.BufferGeometry {
  const vertsPer = (segX + 1) * (segY + 1);
  const total = vertsPer * defs.length;
  const position = new Float32Array(total * 3);
  const uv = new Float32Array(total * 2);
  const side = new Float32Array(total * 3);
  const seed = new Float32Array(total);
  const gain = new Float32Array(total);
  const index: number[] = [];
  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();

  defs.forEach((def, r) => {
    const curve = new THREE.CatmullRomCurve3(
      def.pts.map(([x, z]) => new THREE.Vector3(x, 0, z)),
      false,
      "centripetal",
    );
    const base = r * vertsPer;
    for (let i = 0; i <= segX; i++) {
      const u = i / segX;
      curve.getPointAt(u, pt);
      curve.getTangentAt(u, tan);
      const sx = -tan.z;
      const sz = tan.x;
      const sl = Math.hypot(sx, sz) || 1;
      const hs = def.h * (0.72 + 0.28 * Math.sin(u * Math.PI * 2.2 + def.seed));
      const y0 = def.y0 + Math.sin(u * Math.PI * 1.3 + def.seed * 2) * 1.2;
      for (let j = 0; j <= segY; j++) {
        const v = j / segY;
        const k = base + i * (segY + 1) + j;
        position[k * 3] = pt.x;
        position[k * 3 + 1] = y0 + v * hs;
        position[k * 3 + 2] = pt.z;
        uv[k * 2] = u;
        uv[k * 2 + 1] = v;
        side[k * 3] = sx / sl;
        side[k * 3 + 1] = 0;
        side[k * 3 + 2] = sz / sl;
        seed[k] = def.seed;
        gain[k] = def.gain;
      }
    }
    for (let i = 0; i < segX; i++) {
      for (let j = 0; j < segY; j++) {
        const a = base + i * (segY + 1) + j;
        const b = a + segY + 1;
        index.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setAttribute("aSide", new THREE.BufferAttribute(side, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aGain", new THREE.BufferAttribute(gain, 1));
  geo.setIndex(index);
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Aurora oval: a closed curtain standing on the planet around its local +Y pole.
 * `seamAngle` puts the u=0/1 seam where it is least visible.
 */
export function buildOval(radius: number, lat: number, segX: number, segY: number, seamAngle: number): THREE.BufferGeometry {
  const vertsPer = (segX + 1) * (segY + 1);
  const position = new Float32Array(vertsPer * 3);
  const uv = new Float32Array(vertsPer * 2);
  const side = new Float32Array(vertsPer * 3);
  const seed = new Float32Array(vertsPer).fill(3.7);
  const gain = new Float32Array(vertsPer).fill(1);
  const index: number[] = [];
  for (let i = 0; i <= segX; i++) {
    const u = i / segX;
    const a = seamAngle + u * Math.PI * 2;
    const l = lat + Math.sin(a * 3 + 1.2) * 0.05 + Math.sin(a * 7) * 0.02;
    const cx = Math.sin(a) * Math.cos(l);
    const cy = Math.sin(l);
    const cz = Math.cos(a) * Math.cos(l);
    // north tangent (toward the pole)
    const nx = -Math.sin(a) * Math.sin(l);
    const ny = Math.cos(l);
    const nz = -Math.cos(a) * Math.sin(l);
    for (let j = 0; j <= segY; j++) {
      const v = j / segY;
      const k = i * (segY + 1) + j;
      const r = radius * (1.012 + v * 0.2);
      position[k * 3] = cx * r;
      position[k * 3 + 1] = cy * r;
      position[k * 3 + 2] = cz * r;
      uv[k * 2] = u;
      uv[k * 2 + 1] = v;
      side[k * 3] = nx * radius * 0.012;
      side[k * 3 + 1] = ny * radius * 0.012;
      side[k * 3 + 2] = nz * radius * 0.012;
    }
  }
  for (let i = 0; i < segX; i++) {
    for (let j = 0; j < segY; j++) {
      const a = i * (segY + 1) + j;
      const b = a + segY + 1;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setAttribute("aSide", new THREE.BufferAttribute(side, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aGain", new THREE.BufferAttribute(gain, 1));
  geo.setIndex(index);
  geo.computeBoundingSphere();
  return geo;
}

/* -------------------------------------------------------------------------- */
/* Particles                                                                  */
/* -------------------------------------------------------------------------- */

export function buildStars(count: number, radius: number, rng: () => number): THREE.BufferGeometry {
  const position = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const phase = new Float32Array(count);
  const color = new Float32Array(count * 3);
  const bandN = new THREE.Vector3(0.42, 0.55, 0.72).normalize();
  const v = new THREE.Vector3();
  const c = new THREE.Color();
  const white = new THREE.Color("#DDEBFF");
  const mint = new THREE.Color("#A8F5D6");
  const pink = new THREE.Color("#FFD6E7");
  for (let i = 0; i < count; i++) {
    v.set(rng() * 2 - 1, rng() * 2 - 1, rng() * 2 - 1);
    if (v.lengthSq() < 1e-4) v.set(0, 1, 0);
    v.normalize();
    if (i % 10 < 3) {
      // pull toward the Milky Way band
      const d = v.dot(bandN);
      v.addScaledVector(bandN, -d * (0.75 + rng() * 0.2)).normalize();
    }
    position[i * 3] = v.x * radius;
    position[i * 3 + 1] = v.y * radius;
    position[i * 3 + 2] = v.z * radius;
    const r = rng();
    size[i] = 0.6 + Math.pow(r, 4) * 1.9;
    phase[i] = rng();
    const pick = rng();
    c.copy(pick < 0.8 ? white : pick < 0.92 ? mint : pink);
    color[i * 3] = c.r;
    color[i * 3 + 1] = c.g;
    color[i * 3 + 2] = c.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  geo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
  geo.setAttribute("aColor", new THREE.BufferAttribute(color, 3));
  return geo;
}

export function buildMotes(count: number, box: THREE.Vector3, rng: () => number): THREE.BufferGeometry {
  const position = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const phase = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    position[i * 3] = (rng() - 0.5) * box.x;
    position[i * 3 + 1] = (rng() - 0.5) * box.y;
    position[i * 3 + 2] = (rng() - 0.5) * box.z;
    size[i] = 0.5 + rng() * 1.1;
    phase[i] = rng();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  geo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
  return geo;
}

/** Shell of particles around the planet (biome motes) or pulse sparks. */
export function buildShellParticles(count: number, radius: number, rng: () => number, spread: number): THREE.BufferGeometry {
  const position = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const phase = new Float32Array(count);
  const rand = new Float32Array(count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    v.set(rng() * 2 - 1, rng() * 2 - 1, rng() * 2 - 1);
    if (v.lengthSq() < 1e-4) v.set(1, 0, 0);
    v.normalize();
    const r = radius * (1.04 + Math.pow(rng(), 1.6) * spread);
    position[i * 3] = v.x * r;
    position[i * 3 + 1] = v.y * r;
    position[i * 3 + 2] = v.z * r;
    size[i] = 0.5 + rng() * 1.0;
    phase[i] = rng();
    v.set(rng() * 2 - 1, rng() * 2 - 1, rng() * 2 - 1).normalize();
    rand[i * 3] = v.x;
    rand[i * 3 + 1] = v.y;
    rand[i * 3 + 2] = v.z;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  geo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
  geo.setAttribute("aRand", new THREE.BufferAttribute(rand, 3));
  return geo;
}

export interface RingDef {
  /** axis tilt away from the zone direction (+Z), radians, about X then Y */
  tx: number;
  ty: number;
  /** inner radius and band width, in planet radii */
  radius: number;
  width: number;
}

/**
 * L3 aurora rings: flowing ribbons orbiting the planet around the Aurora
 * Crystal zone. Built in a local frame where the zone centre is +Z; each ring is
 * a flat band whose axis leans a little away from +Z, so from the zone's side it
 * reads as halos circling the planet, crossing in front of and behind it.
 */
export function buildRings(planetRadius: number, defs: RingDef[], segX: number, segY: number): THREE.BufferGeometry {
  const vertsPer = (segX + 1) * (segY + 1);
  const total = vertsPer * defs.length;
  const position = new Float32Array(total * 3);
  const uv = new Float32Array(total * 2);
  const side = new Float32Array(total * 3);
  const seed = new Float32Array(total);
  const gain = new Float32Array(total);
  const index: number[] = [];
  const ax = new THREE.Vector3();
  const bx = new THREE.Vector3();
  const by = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const euler = new THREE.Euler();
  defs.forEach((def, r) => {
    euler.set(def.tx, def.ty, 0);
    ax.set(0, 0, 1).applyEuler(euler);
    bx.set(1, 0, 0).applyEuler(euler);
    by.crossVectors(ax, bx);
    const base = r * vertsPer;
    for (let i = 0; i <= segX; i++) {
      const u = i / segX;
      const a = u * Math.PI * 2;
      dir.copy(bx).multiplyScalar(Math.cos(a)).addScaledVector(by, Math.sin(a));
      const g = 0.45 + 0.55 * (0.5 + 0.5 * Math.cos(a * 2 + r * 1.9));
      for (let j = 0; j <= segY; j++) {
        const v = j / segY;
        const k = base + i * (segY + 1) + j;
        const rr = planetRadius * (def.radius + v * def.width);
        position[k * 3] = dir.x * rr;
        position[k * 3 + 1] = dir.y * rr;
        position[k * 3 + 2] = dir.z * rr;
        uv[k * 2] = u;
        uv[k * 2 + 1] = v;
        // folds ripple the band out of its plane
        side[k * 3] = ax.x * planetRadius * 0.01;
        side[k * 3 + 1] = ax.y * planetRadius * 0.01;
        side[k * 3 + 2] = ax.z * planetRadius * 0.01;
        seed[k] = 2.1 + r * 3.3;
        gain[k] = g * (1 - r * 0.12);
      }
    }
    for (let i = 0; i < segX; i++) {
      for (let j = 0; j < segY; j++) {
        const a = base + i * (segY + 1) + j;
        const b = a + segY + 1;
        index.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setAttribute("aSide", new THREE.BufferAttribute(side, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aGain", new THREE.BufferAttribute(gain, 1));
  geo.setIndex(index);
  geo.computeBoundingSphere();
  return geo;
}
