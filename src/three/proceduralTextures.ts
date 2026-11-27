import * as THREE from 'three';
import type { CelestialBodyId } from '../types/solarSystem';

/* Deterministic PRNG + 2D value noise so planet textures are crisp and consistent */
function hash2d(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2d(ix, iy, seed);
  const b = hash2d(ix + 1, iy, seed);
  const c = hash2d(ix, iy + 1, seed);
  const d = hash2d(ix + 1, iy + 1, seed);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, seed: number, octaves = 4): number {
  let value = 0;
  let amplitude = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amplitude * smoothNoise(x * freq, y * freq, seed + i * 19);
    freq *= 2.02;
    amplitude *= 0.5;
  }
  return value;
}

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return { canvas, ctx };
}

function finalizeTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

export function createPlanetTexture(id: CelestialBodyId): THREE.CanvasTexture {
  const width = 256;
  const height = 128;
  const { canvas, ctx } = makeCanvas(width, height);
  const img = ctx.createImageData(width, height);
  const data = img.data;

  for (let py = 0; py < height; py++) {
    const v = py / height; // 0..1 north to south
    const lat = Math.abs(v - 0.5) * 2; // 0 equator .. 1 poles

    for (let px = 0; px < width; px++) {
      const u = px / width;
      // Seamless horizontal wrap approximation using periodic trig coords
      const angle = u * Math.PI * 2;
      const nx = Math.cos(angle) * 2.2 + 4.0;
      const ny = Math.sin(angle) * 2.2 + v * 4.4;

      let r = 128;
      let g = 128;
      let b = 128;

      if (id === 'sun') {
        const gran = fbm(nx * 2.5, ny * 2.5, 11, 4);
        const flare = fbm(nx * 1.1 + 3, ny * 1.1 + 3, 29, 3);
        const t = Math.min(1, Math.max(0, gran * 0.72 + flare * 0.35));
        r = 235 + t * 20;
        g = 118 + t * 112;
        b = 28 + Math.pow(t, 2) * 118;
      } else if (id === 'mercury') {
        const n = fbm(nx * 2.6, ny * 2.6, 3, 4);
        const craterNoise = fbm(nx * 6.5, ny * 6.5, 7, 3);
        const craterDip = craterNoise < 0.34 ? -28 : craterNoise > 0.68 ? 16 : 0;
        const base = 104 + n * 76 + craterDip;
        r = base + 6;
        g = base + 3;
        b = base;
      } else if (id === 'moon') {
        const maria = fbm(nx * 1.6, ny * 1.6, 53, 4);
        const craters = fbm(nx * 7.8, ny * 7.8, 97, 3);
        const micro = fbm(nx * 13.0, ny * 13.0, 149, 2);
        const craterContrast = craters < 0.36 ? -32 : craters > 0.66 ? 20 : 0;
        const basinShade = maria < 0.46 ? -34 : 18;
        const base = 148 + basinShade + craterContrast + (micro - 0.5) * 26;
        r = base + 4;
        g = base + 4;
        b = base + 6;
      } else if (id === 'venus') {
        const swirl = fbm(nx * 1.6, v * 7.5 + Math.sin(angle) * 0.35, 17, 4);
        const band = Math.sin(v * Math.PI * 8 + swirl * 3.2) * 0.5 + 0.5;
        const t = swirl * 0.6 + band * 0.4;
        r = 198 + t * 48;
        g = 148 + t * 56;
        b = 76 + t * 44;
      } else if (id === 'earth') {
        const continent = fbm(nx * 1.45, ny * 1.45, 42, 5);
        const detail = fbm(nx * 4.2, ny * 4.2, 88, 3);
        const clouds = fbm(nx * 2.4 + 6.0, v * 5.0, 105, 4);
        const iceThreshold = 0.84 - detail * 0.08;

        if (lat > iceThreshold) {
          r = 232;
          g = 242;
          b = 252;
        } else if (continent > 0.51) {
          // Landmasses (emerald forest to warm arid ochre)
          const arid = Math.max(0, 1 - Math.abs(lat - 0.32) * 3.4) * detail;
          r = 44 + arid * 126 + detail * 28;
          g = 108 + arid * 48 + detail * 34;
          b = 54 + arid * 22;
        } else {
          // Deep to coastal ocean blues
          const shelf = Math.max(0, (continent - 0.38) / 0.13);
          r = 12 + shelf * 26;
          g = 54 + shelf * 68;
          b = 132 + shelf * 74;
        }

        if (clouds > 0.58) {
          const cAlpha = Math.min(0.75, (clouds - 0.58) * 2.2);
          r = r * (1 - cAlpha) + 244 * cAlpha;
          g = g * (1 - cAlpha) + 249 * cAlpha;
          b = b * (1 - cAlpha) + 255 * cAlpha;
        }
      } else if (id === 'mars') {
        const terrain = fbm(nx * 2.0, ny * 2.0, 61, 4);
        const basalt = fbm(nx * 4.0, ny * 4.0, 73, 3);
        if (lat > 0.88 - basalt * 0.05) {
          r = 236;
          g = 228;
          b = 222;
        } else {
          const dark = terrain < 0.44 ? (0.44 - terrain) * 1.4 : 0;
          r = 178 + terrain * 54 - dark * 86;
          g = 86 + terrain * 42 - dark * 48;
          b = 52 + terrain * 24 - dark * 26;
        }
      } else if (id === 'jupiter') {
        const turb = fbm(nx * 2.2, v * 12.0, 121, 4);
        const bandVal = Math.sin(v * Math.PI * 16 + turb * 2.1) * 0.5 + 0.5;
        const zone = fbm(nx * 1.2, v * 20.0, 137, 3);
        const t = bandVal * 0.65 + zone * 0.35;
        r = 152 + t * 88;
        g = 112 + t * 86;
        b = 82 + t * 72;

        // Great Red Spot near southern tropical belt
        const spotDx = (u - 0.38) * 4.2;
        const spotDy = (v - 0.64) * 9.5;
        const spotDist = Math.hypot(spotDx, spotDy);
        if (spotDist < 0.45) {
          const blend = 1 - spotDist / 0.45;
          r = r * (1 - blend * 0.75) + 206 * (blend * 0.75);
          g = g * (1 - blend * 0.75) + 92 * (blend * 0.75);
          b = b * (1 - blend * 0.75) + 64 * (blend * 0.75);
        }
      } else if (id === 'saturn') {
        const turb = fbm(nx * 1.5, v * 10.0, 151, 3);
        const band = Math.sin(v * Math.PI * 18 + turb * 1.1) * 0.5 + 0.5;
        const t = band * 0.6 + turb * 0.4;
        r = 186 + t * 52;
        g = 158 + t * 48;
        b = 110 + t * 38;
      } else if (id === 'uranus') {
        const haze = fbm(nx * 1.2, v * 6.0, 181, 3);
        const band = Math.sin(v * Math.PI * 8 + haze * 0.6) * 0.5 + 0.5;
        const t = haze * 0.5 + band * 0.5;
        r = 112 + t * 48;
        g = 204 + t * 34;
        b = 218 + t * 28;
      } else if (id === 'neptune') {
        const swirl = fbm(nx * 1.8, v * 9.0, 211, 4);
        const band = Math.sin(v * Math.PI * 10 + swirl * 1.4) * 0.5 + 0.5;
        const cirrus = fbm(nx * 3.8, v * 16.0, 233, 3);
        r = 34 + band * 34;
        g = 78 + band * 58 + swirl * 18;
        b = 178 + band * 62 + swirl * 12;
        if (cirrus > 0.72) {
          const w = Math.min(0.65, (cirrus - 0.72) * 2.4);
          r = r * (1 - w) + 210 * w;
          g = g * (1 - w) + 232 * w;
          b = b * (1 - w) + 255 * w;
        }
      }

      const idx = (py * width + px) * 4;
      data[idx] = Math.min(255, Math.max(0, Math.round(r)));
      data[idx + 1] = Math.min(255, Math.max(0, Math.round(g)));
      data[idx + 2] = Math.min(255, Math.max(0, Math.round(b)));
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return finalizeTexture(canvas);
}

export function createRingTexture(variant: 'saturn' | 'uranus'): THREE.CanvasTexture {
  const width = 512;
  const height = 32;
  const { canvas, ctx } = makeCanvas(width, height);
  const img = ctx.createImageData(width, height);
  const data = img.data;

  for (let px = 0; px < width; px++) {
    const t = px / (width - 1); // 0 = inner ring, 1 = outer ring
    let r = 220;
    let g = 200;
    let b = 170;
    let alpha = 0;

    if (variant === 'saturn') {
      const ripple = Math.sin(t * 95) * 0.12 + Math.sin(t * 210) * 0.08;
      if (t > 0.04 && t < 0.22) {
        // C Ring (faint inner dusk ring)
        alpha = 0.22 + ripple * 0.4;
        r = 178;
        g = 160;
        b = 140;
      } else if (t >= 0.22 && t < 0.58) {
        // B Ring (bright dense golden-ivory ring)
        alpha = 0.78 + ripple * 0.5;
        r = 236;
        g = 216;
        b = 178;
      } else if (t >= 0.58 && t < 0.65) {
        // Cassini Division (dark gap)
        alpha = 0.05;
      } else if (t >= 0.65 && t < 0.94) {
        // A Ring + faint Encke gap
        const encke = t > 0.84 && t < 0.86 ? 0.12 : 1;
        alpha = (0.56 + ripple * 0.4) * encke;
        r = 214;
        g = 198;
        b = 172;
      }
      // Smooth edge fade
      const edgeFade = Math.min(1, t * 14) * Math.min(1, (1 - t) * 14);
      alpha *= edgeFade;
    } else {
      // Subtle translucent cyan-ice ring for Uranus
      const band = Math.sin(t * 60) * 0.5 + 0.5;
      alpha = t > 0.15 && t < 0.88 ? 0.22 * band : 0;
      r = 145;
      g = 228;
      b = 242;
    }

    const aByte = Math.min(255, Math.max(0, Math.round(alpha * 255)));
    for (let py = 0; py < height; py++) {
      const idx = (py * width + px) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = aByte;
    }
  }

  ctx.putImageData(img, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

export function createSunGlowTexture(): THREE.CanvasTexture {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size, size);
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 12, half, half, half);
  grad.addColorStop(0, 'rgba(255, 248, 220, 0.95)');
  grad.addColorStop(0.24, 'rgba(251, 191, 36, 0.55)');
  grad.addColorStop(0.55, 'rgba(245, 130, 48, 0.16)');
  grad.addColorStop(1, 'rgba(245, 130, 48, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
