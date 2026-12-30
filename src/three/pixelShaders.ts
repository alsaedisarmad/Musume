import * as THREE from 'three';

/**
 * Hand-tuned subtle 2.5D relief depth masks per painting (values 0..1).
 * Max physical depth stays intentionally small so reliefs feel sculptural
 * and museum-refined rather than extruded or distorted.
 */
export interface ReliefMaskProfile {
  centerX: number;
  centerY: number;
  radiusX: number;
  radiusY: number;
  lumWeight: number;
  shape: 'portrait' | 'bloom' | 'wave' | 'swirl' | 'arch' | 'horizon';
  maxDepth: number;
}

export const RELIEF_MASKS: Record<string, ReliefMaskProfile> = {
  mona: { centerX: 0.5, centerY: 0.42, radiusX: 0.34, radiusY: 0.48, lumWeight: 0.36, shape: 'portrait', maxDepth: 0.16 },
  pearl: { centerX: 0.5, centerY: 0.44, radiusX: 0.32, radiusY: 0.42, lumWeight: 0.42, shape: 'portrait', maxDepth: 0.17 },
  sunflowers: { centerX: 0.5, centerY: 0.46, radiusX: 0.42, radiusY: 0.44, lumWeight: 0.48, shape: 'bloom', maxDepth: 0.15 },
  poppies: { centerX: 0.5, centerY: 0.62, radiusX: 0.55, radiusY: 0.38, lumWeight: 0.35, shape: 'horizon', maxDepth: 0.13 },
  annunciation: { centerX: 0.5, centerY: 0.5, radiusX: 0.48, radiusY: 0.42, lumWeight: 0.34, shape: 'arch', maxDepth: 0.14 },
  wave: { centerX: 0.36, centerY: 0.48, radiusX: 0.46, radiusY: 0.42, lumWeight: 0.44, shape: 'wave', maxDepth: 0.18 },
  milkmaid: { centerX: 0.48, centerY: 0.48, radiusX: 0.36, radiusY: 0.46, lumWeight: 0.4, shape: 'portrait', maxDepth: 0.15 },
  starry: { centerX: 0.52, centerY: 0.36, radiusX: 0.52, radiusY: 0.4, lumWeight: 0.52, shape: 'swirl', maxDepth: 0.17 },
  meninas: { centerX: 0.5, centerY: 0.58, radiusX: 0.42, radiusY: 0.4, lumWeight: 0.38, shape: 'arch', maxDepth: 0.14 },
  kiss: { centerX: 0.5, centerY: 0.44, radiusX: 0.36, radiusY: 0.48, lumWeight: 0.46, shape: 'portrait', maxDepth: 0.16 },
  paris: { centerX: 0.5, centerY: 0.66, radiusX: 0.56, radiusY: 0.42, lumWeight: 0.32, shape: 'horizon', maxDepth: 0.13 },
  irises: { centerX: 0.5, centerY: 0.5, radiusX: 0.46, radiusY: 0.42, lumWeight: 0.42, shape: 'bloom', maxDepth: 0.15 },
};

export function sampleReliefMask(
  artId: string,
  u: number,
  v: number,
  luminance: number
): number {
  const m = RELIEF_MASKS[artId] || RELIEF_MASKS.mona;
  const dx = (u - m.centerX) / Math.max(0.01, m.radiusX);
  const dy = (v - m.centerY) / Math.max(0.01, m.radiusY);
  const radial = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy));
  const softDome = radial * radial * (3 - 2 * radial);

  let shapeTerm = softDome;
  if (m.shape === 'portrait') {
    const shoulders = Math.max(0, 1 - Math.abs(u - m.centerX) * 2.1) * Math.max(0, (v - 0.45) * 1.4);
    shapeTerm = Math.max(softDome * 0.92, shoulders * 0.55);
  } else if (m.shape === 'wave') {
    const crest = Math.exp(-Math.pow((u - 0.34 - (0.5 - v) * 0.28) * 3.1, 2)) * (1 - v * 0.65);
    shapeTerm = Math.max(softDome * 0.55, crest * 0.95);
  } else if (m.shape === 'swirl') {
    const swirl = 0.5 + 0.5 * Math.sin(u * 10 + v * 6.5) * Math.cos(v * 9 - u * 4);
    shapeTerm = softDome * 0.55 + swirl * 0.45 * (1 - v * 0.4);
  } else if (m.shape === 'bloom') {
    shapeTerm = Math.max(softDome * 0.8, luminance * 0.72);
  } else if (m.shape === 'arch') {
    const centerLift = Math.max(0, 1 - Math.abs(u - 0.5) * 1.85);
    shapeTerm = centerLift * 0.55 + softDome * 0.45;
  } else if (m.shape === 'horizon') {
    const fg = Math.min(1, Math.max(0, (v - 0.32) / 0.68));
    shapeTerm = fg * 0.65 + softDome * 0.35;
  }

  const combined = shapeTerm * (1 - m.lumWeight) + luminance * m.lumWeight;
  return THREE.MathUtils.clamp(combined, 0.04, 1);
}

/**
 * Runtime HD-2D pixel-art painting ShaderMaterial.
 * - Nearest-neighbor snapped grid (192-256px target; default 224px on longest axis)
 * - Light 4x4 Bayer ordered dithering preserving original colors & recognizable faces
 * - Optional holographic gold scan line sweep on reveal
 */
export function createPixelPaintingMaterial(opts?: {
  map?: THREE.Texture | null;
  gridCols?: number;
  gridRows?: number;
  ditherStrength?: number;
  pixelMix?: number;
}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: opts?.map || null },
      uHasMap: { value: opts?.map ? 1 : 0 },
      uGrid: { value: new THREE.Vector2(opts?.gridCols ?? 224, opts?.gridRows ?? 224) },
      uDither: { value: opts?.ditherStrength ?? 0.022 },
      uPixelMix: { value: opts?.pixelMix ?? 1.0 },
      uScanPos: { value: -0.25 },
      uScanIntensity: { value: 0.0 },
      uLightTint: { value: new THREE.Color('#FFF4DE') },
      uAmbient: { value: 0.88 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform float uHasMap;
      uniform vec2 uGrid;
      uniform float uDither;
      uniform float uPixelMix;
      uniform float uScanPos;
      uniform float uScanIntensity;
      uniform vec3 uLightTint;
      uniform float uAmbient;
      varying vec2 vUv;

      float bayer4x4(vec2 p) {
        vec2 ip = floor(mod(p, 4.0));
        int idx = int(ip.x) + int(ip.y) * 4;
        if (idx == 0) return 0.0 / 16.0 - 0.5;
        if (idx == 1) return 8.0 / 16.0 - 0.5;
        if (idx == 2) return 2.0 / 16.0 - 0.5;
        if (idx == 3) return 10.0 / 16.0 - 0.5;
        if (idx == 4) return 12.0 / 16.0 - 0.5;
        if (idx == 5) return 4.0 / 16.0 - 0.5;
        if (idx == 6) return 14.0 / 16.0 - 0.5;
        if (idx == 7) return 6.0 / 16.0 - 0.5;
        if (idx == 8) return 3.0 / 16.0 - 0.5;
        if (idx == 9) return 11.0 / 16.0 - 0.5;
        if (idx == 10) return 1.0 / 16.0 - 0.5;
        if (idx == 11) return 9.0 / 16.0 - 0.5;
        if (idx == 12) return 15.0 / 16.0 - 0.5;
        if (idx == 13) return 7.0 / 16.0 - 0.5;
        if (idx == 14) return 13.0 / 16.0 - 0.5;
        return 5.0 / 16.0 - 0.5;
      }

      void main() {
        if (uHasMap < 0.5) {
          gl_FragColor = vec4(0.08, 0.13, 0.11, 1.0);
          return;
        }
        vec2 snapped = (floor(vUv * uGrid) + 0.5) / uGrid;
        vec2 uv = mix(vUv, snapped, uPixelMix);
        vec3 col = texture2D(uMap, uv).rgb;

        // Light ordered Bayer dithering keeping original colors faithful
        float d = bayer4x4(floor(vUv * uGrid)) * uDither * uPixelMix;
        vec3 quant = floor((col + d) * 42.0 + 0.5) / 42.0;
        col = mix(col, clamp(quant, 0.0, 1.0), uPixelMix * 0.72);

        // Gentle museum gallery lighting without washing out colors
        col *= mix(vec3(1.0), uLightTint, 0.22) * uAmbient;

        // Soft holographic gold scan line on reveal
        float scanDist = abs((1.0 - vUv.y) - uScanPos);
        float scanBeam = exp(-scanDist * 38.0) * uScanIntensity;
        float scanCore = smoothstep(0.018, 0.0, scanDist) * uScanIntensity;
        col += vec3(0.95, 0.80, 0.42) * scanBeam * 0.55 + vec3(1.15, 0.98, 0.65) * scanCore * 0.45;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    toneMapped: true,
  });
}

/**
 * GPU-driven ambient HD-2D particle ShaderMaterial (fireflies, gold dust, sparkles, rose petals).
 * Zero CPU Float32Array updates per frame!
 */
export function createGpuParticlesMaterial(opts: {
  mode: 'firefly' | 'dust' | 'sparkle' | 'petal';
  size: number;
  colorA: number;
  colorB: number;
  opacity?: number;
}): THREE.ShaderMaterial {
  const modeId =
    opts.mode === 'firefly' ? 0 : opts.mode === 'dust' ? 1 : opts.mode === 'sparkle' ? 2 : 3;

  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uMode: { value: modeId },
      uSize: { value: opts.size },
      uColorA: { value: new THREE.Color(opts.colorA) },
      uColorB: { value: new THREE.Color(opts.colorB) },
      uOpacity: { value: opts.opacity ?? 0.9 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
      uBounds: { value: new THREE.Vector3(10, 4.5, 6) },
    },
    vertexShader: `
      uniform float uTime;
      uniform int uMode;
      uniform float uSize;
      uniform float uPixelRatio;
      uniform vec3 uBounds;
      attribute vec4 aSeed; // x: phase, y: speed, z: sizeMul, w: colorMix
      varying float vTwinkle;
      varying float vMix;
      varying float vAngle;

      void main() {
        vec3 p = position;
        float t = uTime * aSeed.y + aSeed.x;

        if (uMode == 0) {
          // Fireflies: gentle wandering float
          p.x += sin(t * 0.85) * 0.38;
          p.y += sin(t * 1.2 + aSeed.x) * 0.22;
          p.z += cos(t * 0.7) * 0.25;
          vTwinkle = pow(max(0.0, 0.5 + 0.5 * sin(t * 2.6 + aSeed.x * 5.0)), 2.2);
          vAngle = 0.0;
        } else if (uMode == 1) {
          // Gold dust: slow vertical rise & drift
          p.x += sin(t * 0.45) * 0.28;
          p.y = mod(p.y + uTime * aSeed.y * 0.14, uBounds.y) - 0.15;
          p.z += cos(t * 0.35) * 0.18;
          vTwinkle = 0.45 + 0.55 * sin(t * 1.4);
          vAngle = 0.0;
        } else if (uMode == 2) {
          // Sparkles: crisp star glints
          vTwinkle = pow(max(0.0, sin(t * 2.4 + aSeed.x * 11.0)), 8.0);
          vAngle = t * 0.4;
        } else {
          // Rose petals: graceful diagonal fall & flutter
          p.x += sin(t * 0.9) * 0.42 - mod(uTime * aSeed.y * 0.22, 1.4) + 0.7;
          p.y = uBounds.y - mod(uTime * aSeed.y * 0.32 + aSeed.x * 1.5, uBounds.y + 0.4);
          p.z += cos(t * 0.75) * 0.22;
          vTwinkle = 0.88 + 0.12 * sin(t * 2.0);
          vAngle = t * 1.4;
        }

        vMix = aSeed.w;
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp((uSize * aSeed.z * uPixelRatio * 120.0) / max(1.0, -mvPos.z), 2.0, 26.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform int uMode;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uOpacity;
      varying float vTwinkle;
      varying float vMix;
      varying float vAngle;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        vec3 col = mix(uColorA, uColorB, vMix);
        float alpha = 0.0;

        if (uMode == 0) {
          // Soft square pixel firefly with bright HDR core
          vec2 sq = abs(floor(uv * 8.0) / 8.0 + 0.0625);
          float core = step(max(sq.x, sq.y), 0.16);
          float halo = exp(-dot(uv, uv) * 18.0);
          alpha = (core * 1.15 + halo * 0.55) * vTwinkle;
          col *= (1.0 + core * 0.65);
        } else if (uMode == 1) {
          // Crisp pixel diamond gold mote
          float manh = abs(uv.x) + abs(uv.y);
          alpha = smoothstep(0.42, 0.08, manh) * vTwinkle;
        } else if (uMode == 2) {
          // Sharp 4-point HDR pixel sparkle
          float crossShape = max(
            smoothstep(0.08, 0.0, abs(uv.x)) * smoothstep(0.48, 0.0, abs(uv.y)),
            smoothstep(0.08, 0.0, abs(uv.y)) * smoothstep(0.48, 0.0, abs(uv.x))
          );
          float center = smoothstep(0.14, 0.0, length(uv));
          alpha = (crossShape + center) * vTwinkle;
          col *= 1.55; // selective bloom trigger!
        } else {
          // Tumbling pixel rose petal
          float c = cos(vAngle);
          float s = sin(vAngle);
          vec2 r = vec2(c * uv.x - s * uv.y, s * uv.x + c * uv.y);
          vec2 pr = floor(r * 6.0) / 6.0;
          float ell = length(pr * vec2(1.0, 1.55));
          alpha = step(ell, 0.36) * vTwinkle;
        }

        if (alpha < 0.03) discard;
        gl_FragColor = vec4(col, alpha * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: opts.mode === 'petal' ? THREE.NormalBlending : THREE.AdditiveBlending,
  });
}

/**
 * Combined HD-2D Finishing ShaderPass:
 * - Soft selective bloom composite (half-res bright buffer)
 * - Subtle tilt-shift depth of field near top & bottom borders (keeps center sharp)
 * - Soft color grading per time of day (dawn, day, sunset, night)
 * - Refined vignette + optional holographic gold scan flash on reveal
 */
export function createHd2dFinishShader() {
  return {
    uniforms: {
      tDiffuse: { value: null as THREE.Texture | null },
      tBloom: { value: null as THREE.Texture | null },
      uResolution: { value: new THREE.Vector2(1280, 720) },
      uBloomStrength: { value: 0.38 },
      uTiltShift: { value: 0.32 },
      uGradeTint: { value: new THREE.Color('#FFF8EC') },
      uGradeShadow: { value: new THREE.Color('#071210') },
      uVignette: { value: 0.38 },
      uScanFlash: { value: 0.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform sampler2D tBloom;
      uniform vec2 uResolution;
      uniform float uBloomStrength;
      uniform float uTiltShift;
      uniform vec3 uGradeTint;
      uniform vec3 uGradeShadow;
      uniform float uVignette;
      uniform float uScanFlash;
      varying vec2 vUv;

      void main() {
        // Subtle tilt-shift blur strictly near top and bottom margins
        float band = smoothstep(0.28, 0.0, vUv.y) + smoothstep(0.72, 1.0, vUv.y);
        float radius = band * uTiltShift * 2.2;
        vec2 texel = vec2(1.0) / max(uResolution, vec2(1.0));

        vec3 base;
        if (radius > 0.15) {
          base = texture2D(tDiffuse, vUv).rgb * 0.36;
          base += texture2D(tDiffuse, vUv + vec2(radius * texel.x, 0.0)).rgb * 0.16;
          base += texture2D(tDiffuse, vUv - vec2(radius * texel.x, 0.0)).rgb * 0.16;
          base += texture2D(tDiffuse, vUv + vec2(0.0, radius * texel.y)).rgb * 0.16;
          base += texture2D(tDiffuse, vUv - vec2(0.0, radius * texel.y)).rgb * 0.16;
        } else {
          base = texture2D(tDiffuse, vUv).rgb;
        }

        // Elegant selective bloom (only bright gold/lamps/windows/pyramid)
        vec3 bloom = texture2D(tBloom, vUv).rgb;
        vec3 col = base + bloom * uBloomStrength;

        // Soft filmic color grading per time of day
        float lum = dot(col, vec3(0.299, 0.587, 0.114));
        col = mix(col * mix(vec3(1.0), uGradeShadow + 0.92, 0.2), col * mix(vec3(1.0), uGradeTint, 0.22), smoothstep(0.15, 0.85, lum));

        // Gentle gold reveal flash
        col += vec3(0.95, 0.82, 0.48) * uScanFlash * 0.16;

        // Subtle framing vignette
        vec2 d = (vUv - 0.5) * vec2(1.05, 1.0);
        float vig = 1.0 - smoothstep(0.45, 1.08, length(d)) * uVignette;
        col *= vig;

        // Filmic ACES-inspired tone map + linear->sRGB output encoding
        col = max(col, vec3(0.0));
        col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
        col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  };
}
