import * as THREE from 'three';
import { createGpuParticlesMaterial } from './pixelShaders';
import { createCafeSignTexture, ProceduralTextureSet } from './textures';

export interface LouvreMoodTargets {
  skyTop: THREE.Color;
  skyMid: THREE.Color;
  skyHorizon: THREE.Color;
  sunPos: THREE.Vector3;
  sunColor: THREE.Color;
  windowGlow: THREE.Color;
  windowIntensity: number;
  pyramidGlow: number;
  stoneTint: THREE.Color;
  waterColor: THREE.Color;
  lampIntensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  keyColor: THREE.Color;
  keyIntensity: number;
  cloudOpacity: number;
  cloudColor: THREE.Color;
  isNight: number;
  gradeTint: THREE.Color;
  gradeShadow: THREE.Color;
}

export const LOUVRE_MOODS: Record<'dawn' | 'day' | 'sunset' | 'night', LouvreMoodTargets> = {
  dawn: {
    skyTop: new THREE.Color('#5A5377'),
    skyMid: new THREE.Color('#A98091'),
    skyHorizon: new THREE.Color('#F0BCA4'),
    sunPos: new THREE.Vector3(3.6, 2.5, -5.8),
    sunColor: new THREE.Color('#FFE0B2'),
    windowGlow: new THREE.Color('#F9C982'),
    windowIntensity: 1.05,
    pyramidGlow: 0.72,
    stoneTint: new THREE.Color('#C8A494'),
    waterColor: new THREE.Color('#5D7B91'),
    lampIntensity: 1.15,
    hemiSky: new THREE.Color('#F0C8BA'),
    hemiGround: new THREE.Color('#5C4948'),
    hemiIntensity: 1.25,
    keyColor: new THREE.Color('#FFE0C2'),
    keyIntensity: 2.25,
    cloudOpacity: 0.75,
    cloudColor: new THREE.Color('#F7D9CB'),
    isNight: 0,
    gradeTint: new THREE.Color('#FFE6D6'),
    gradeShadow: new THREE.Color('#281B24'),
  },
  day: {
    skyTop: new THREE.Color('#477C9D'),
    skyMid: new THREE.Color('#7FAEC0'),
    skyHorizon: new THREE.Color('#DCE6DC'),
    sunPos: new THREE.Vector3(3.8, 3.1, -5.8),
    sunColor: new THREE.Color('#FFF4C8'),
    windowGlow: new THREE.Color('#A8C4C2'),
    windowIntensity: 0.3,
    pyramidGlow: 0.32,
    stoneTint: new THREE.Color('#D4C6AE'),
    waterColor: new THREE.Color('#5A96A0'),
    lampIntensity: 0.25,
    hemiSky: new THREE.Color('#E8F1EE'),
    hemiGround: new THREE.Color('#7A7362'),
    hemiIntensity: 1.5,
    keyColor: new THREE.Color('#FFF4D6'),
    keyIntensity: 2.65,
    cloudOpacity: 0.85,
    cloudColor: new THREE.Color('#F4F5E8'),
    isNight: 0,
    gradeTint: new THREE.Color('#FFFBF0'),
    gradeShadow: new THREE.Color('#142220'),
  },
  sunset: {
    skyTop: new THREE.Color('#3B3154'),
    skyMid: new THREE.Color('#9E6378'),
    skyHorizon: new THREE.Color('#F2B184'),
    sunPos: new THREE.Vector3(2.8, 1.55, -5.8),
    sunColor: new THREE.Color('#FFD996'),
    windowGlow: new THREE.Color('#FFD17F'),
    windowIntensity: 1.45,
    pyramidGlow: 1.15,
    stoneTint: new THREE.Color('#C48F78'),
    waterColor: new THREE.Color('#666280'),
    lampIntensity: 1.55,
    hemiSky: new THREE.Color('#EFA68B'),
    hemiGround: new THREE.Color('#4D3B3F'),
    hemiIntensity: 1.18,
    keyColor: new THREE.Color('#FFC68A'),
    keyIntensity: 2.4,
    cloudOpacity: 0.78,
    cloudColor: new THREE.Color('#F2BBA2'),
    isNight: 0.28,
    gradeTint: new THREE.Color('#FFD5B0'),
    gradeShadow: new THREE.Color('#231622'),
  },
  night: {
    skyTop: new THREE.Color('#0E1E34'),
    skyMid: new THREE.Color('#1C3A56'),
    skyHorizon: new THREE.Color('#36586D'),
    sunPos: new THREE.Vector3(3.4, 2.75, -5.8),
    sunColor: new THREE.Color('#FCE6B8'),
    windowGlow: new THREE.Color('#FFCF74'),
    windowIntensity: 1.65,
    pyramidGlow: 1.35,
    stoneTint: new THREE.Color('#8A8076'),
    waterColor: new THREE.Color('#25465D'),
    lampIntensity: 1.85,
    hemiSky: new THREE.Color('#6389A3'),
    hemiGround: new THREE.Color('#282E34'),
    hemiIntensity: 1.08,
    keyColor: new THREE.Color('#EBD59A'),
    keyIntensity: 1.95,
    cloudOpacity: 0.24,
    cloudColor: new THREE.Color('#4A667E'),
    isNight: 1,
    gradeTint: new THREE.Color('#FFE8B8'),
    gradeShadow: new THREE.Color('#061116'),
  },
};

export interface LouvreCourtyardHandle {
  group: THREE.Group;
  updateMood: (mood: LouvreMoodTargets, lerpFactor: number) => void;
  updateTime: (elapsed: number) => void;
  dispose: () => void;
}

/**
 * Helper to create a GPU-animated pixel particle cloud.
 */
function buildParticleCloud(opts: {
  count: number;
  spread: [number, number, number];
  offset: [number, number, number];
  mode: 'firefly' | 'dust' | 'sparkle' | 'petal';
  size: number;
  colorA: number;
  colorB: number;
  opacity?: number;
}): { points: THREE.Points; material: THREE.ShaderMaterial; geometry: THREE.BufferGeometry } {
  const geometry = new THREE.BufferGeometry();
  const pos = new Float32Array(opts.count * 3);
  const seeds = new Float32Array(opts.count * 4);
  for (let i = 0; i < opts.count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * opts.spread[0] + opts.offset[0];
    pos[i * 3 + 1] = Math.random() * opts.spread[1] + opts.offset[1];
    pos[i * 3 + 2] = (Math.random() - 0.5) * opts.spread[2] + opts.offset[2];
    seeds[i * 4] = Math.random() * Math.PI * 2;
    seeds[i * 4 + 1] = 0.55 + Math.random() * 0.9;
    seeds[i * 4 + 2] = 0.7 + Math.random() * 0.85;
    seeds[i * 4 + 3] = Math.random();
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
  const material = createGpuParticlesMaterial({
    mode: opts.mode,
    size: opts.size,
    colorA: opts.colorA,
    colorB: opts.colorB,
    opacity: opts.opacity,
  });
  material.uniforms.uBounds.value.set(opts.spread[0], opts.spread[1] + opts.offset[1], opts.spread[2]);
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return { points, material, geometry };
}

/**
 * Builds the HD-2D 3D Voxel Louvre Courtyard:
 * - Stepped pixel sky dome with dithered clouds, crescent moon/sun & square pixel stars
 * - Rain-kissed wet voxel cobblestone floor reflecting the glowing pyramid & lamps
 * - Voxel Richelieu/Sully palace wings with mansard roofs & HDR emissive windows (selective bloom!)
 * - Iconic stepped voxel glass Louvre Pyramid with glowing gold steel diagrid & core
 * - Voxel fountain basin with shimmering pixel-ripple surface & splash cubes
 * - Voxel Café du Louvre facade, burgundy/ivory striped awning, glowing sign & windows
 * - Voxel bistro table, espresso cup, brass vase with voxel roses, wrought-iron chairs
 * - InstancedMesh voxel rose garden planter, voxel trees, streetlamps, and visitor silhouettes
 * - GPU fireflies, pyramid sparkles, and tumbling pixel rose petals!
 */
export function buildLouvreCourtyard(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
  isLowPower: boolean
): LouvreCourtyardHandle {
  const group = new THREE.Group();

  // 1. Stepped Pixel Sky Dome Backdrop
  const skyUniforms = {
    uTop: { value: LOUVRE_MOODS.night.skyTop.clone() },
    uMid: { value: LOUVRE_MOODS.night.skyMid.clone() },
    uHorizon: { value: LOUVRE_MOODS.night.skyHorizon.clone() },
    uSunPos: { value: LOUVRE_MOODS.night.sunPos.clone() },
    uSunColor: { value: LOUVRE_MOODS.night.sunColor.clone() },
    uCloudColor: { value: LOUVRE_MOODS.night.cloudColor.clone() },
    uCloudOpacity: { value: LOUVRE_MOODS.night.cloudOpacity },
    uTime: { value: 0 },
    uNightFactor: { value: 1 },
  };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uSunPos;
      uniform vec3 uSunColor;
      uniform vec3 uCloudColor;
      uniform float uCloudOpacity;
      uniform float uTime;
      uniform float uNightFactor;
      varying vec2 vUv;
      varying vec3 vWorldPos;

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
        // Quantized HD-2D pixel sky bands with subtle ordered dither
        vec2 pUv = (floor(vUv * vec2(192.0, 96.0)) + 0.5) / vec2(192.0, 96.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.08, 0.56, pUv.y));
        col = mix(col, uTop, smoothstep(0.5, 1.0, pUv.y));

        // Subtle pixel sun / crescent moon
        vec2 wGrid = (floor(vWorldPos.xy * 18.0) + 0.5) / 18.0;
        vec2 dVec = wGrid - uSunPos.xy;
        float dSun = length(dVec);
        float halo = exp(-dSun * 0.9) * 0.44;
        float disk = smoothstep(0.46, 0.36, dSun);
        if (uNightFactor > 0.55) {
          float cut = smoothstep(0.32, 0.4, length(dVec - vec2(0.18, 0.1)));
          col += uSunColor * (halo * 0.65 + disk * cut * 1.15);
        } else {
          col += uSunColor * (halo + disk * 1.05);
        }

        // Crisp HD-2D pixel clouds
        float c1 = noise(vec2(pUv.x * 5.2 + floor(uTime * 2.0) * 0.004, pUv.y * 5.8));
        float c2 = noise(vec2(pUv.x * 11.0 - floor(uTime * 1.5) * 0.003, pUv.y * 12.0));
        float cloud = step(0.62, c1 * 0.68 + c2 * 0.32) * smoothstep(0.22, 0.48, pUv.y) * smoothstep(0.96, 0.72, pUv.y);
        col = mix(col, uCloudColor, cloud * uCloudOpacity * 0.52);

        // Twinkling square pixel stars
        vec2 cell = floor(vUv * vec2(104.0, 48.0));
        float rnd = hash(cell);
        if (rnd > 0.982 && vUv.y > 0.44) {
          float tw = 0.55 + 0.45 * sin(uTime * 2.2 + rnd * 90.0);
          col += vec3(1.15, 1.05, 0.82) * tw * uNightFactor;
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    depthWrite: false,
  });
  const skyPlane = new THREE.Mesh(new THREE.PlaneGeometry(22, 8.6), skyMat);
  skyPlane.position.set(0, 2.2, -5.9);
  skyPlane.renderOrder = -10;
  group.add(skyPlane);

  // 2. Wet Reflective Voxel Cobblestone Courtyard Floor
  const floorMat = new THREE.MeshStandardMaterial({
    map: textures.courtyardTileMap,
    roughnessMap: textures.courtyardRough,
    color: 0xb2a696,
    roughness: 0.42,
    metalness: 0.28,
    envMapIntensity: 1.25,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(22, 8.2), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -2.0);
  group.add(floor);

  // Subtle wet-floor golden shimmer puddle reflection beneath the pyramid & lamps
  const wetReflMat = new THREE.MeshBasicMaterial({
    color: 0xffd078,
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const wetRefl = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.25), wetReflMat);
  wetRefl.rotation.x = -Math.PI / 2;
  wetRefl.position.set(0, 0.012, -0.75);
  group.add(wetRefl);

  // 3. Voxel Louvre Palace Architecture
  const palaceGroup = new THREE.Group();
  palaceGroup.position.set(0, 0, -4.45);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: LOUVRE_MOODS.night.stoneTint.clone(),
    roughness: 0.78,
    metalness: 0.04,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x354454,
    roughness: 0.62,
    metalness: 0.25,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xe3cf9f,
    roughness: 0.58,
    metalness: 0.22,
  });
  // HDR emissive glowing palace windows (triggers selective bloom!)
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0x26353c,
    emissive: LOUVRE_MOODS.night.windowGlow.clone(),
    emissiveIntensity: LOUVRE_MOODS.night.windowIntensity,
    roughness: 0.2,
    metalness: 0.5,
  });

  const buildWing = (x: number, w: number, h: number, zOff = 0) => {
    const wg = new THREE.Group();
    wg.position.set(x, 0, zOff);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.7), stoneMat);
    body.position.y = h / 2;
    wg.add(body);

    const midBelt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.07, 0.78), trimMat);
    midBelt.position.y = h * 0.48;
    wg.add(midBelt);

    const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.11, 0.82), trimMat);
    cornice.position.y = h;
    wg.add(cornice);

    // Stepped voxel mansard roof tiers
    const roof1 = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, 0.28, 0.68), roofMat);
    roof1.position.y = h + 0.19;
    const roof2 = new THREE.Mesh(new THREE.BoxGeometry(w - 0.26, 0.24, 0.54), roofMat);
    roof2.position.y = h + 0.45;
    wg.add(roof1, roof2);

    const cols = Math.max(2, Math.floor(w / 0.52));
    const stepX = (w - 0.42) / cols;
    const winGeo = new THREE.BoxGeometry(0.18, 0.36, 0.06);
    const pilasterGeo = new THREE.BoxGeometry(0.07, h - 0.08, 0.09);
    for (let c = 0; c < cols; c++) {
      const wx = -(w - 0.42) / 2 + stepX * (c + 0.5);
      for (const wy of [0.54, 1.24]) {
        const win = new THREE.Mesh(winGeo, windowMat);
        win.position.set(wx, wy, 0.35);
        wg.add(win);
      }
      const dormer = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.22, 0.08), windowMat);
      dormer.position.set(wx, h + 0.26, 0.34);
      wg.add(dormer);
      if (c < cols - 1) {
        const pil = new THREE.Mesh(pilasterGeo, trimMat);
        pil.position.set(wx + stepX * 0.5, h / 2, 0.35);
        wg.add(pil);
      }
    }
    return wg;
  };

  palaceGroup.add(buildWing(-4.4, 5.2, 1.9, 0.18));
  palaceGroup.add(buildWing(4.4, 5.2, 1.9, 0.18));
  palaceGroup.add(buildWing(0, 3.6, 2.25, -0.14));

  for (const px of [-1.72, 1.72]) {
    const pav = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.6, 0.85), stoneMat);
    pav.position.set(px, 1.3, 0.1);
    palaceGroup.add(pav);
    const pavCornice = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.1, 0.94), trimMat);
    pavCornice.position.set(px, 2.6, 0.1);
    palaceGroup.add(pavCornice);
    // Voxel stepped pavilion roof
    for (let t = 0; t < 4; t++) {
      const s = 0.84 - t * 0.16;
      const tier = new THREE.Mesh(new THREE.BoxGeometry(s, 0.18, s), roofMat);
      tier.position.set(px, 2.74 + t * 0.18, 0.1);
      palaceGroup.add(tier);
    }
    const finial = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.24), trimMat);
    finial.position.set(px, 3.42, 0.1);
    palaceGroup.add(finial);
    for (const wy of [0.68, 1.48, 2.15]) {
      const pw = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.38, 0.07), windowMat);
      pw.position.set(px, wy, 0.53);
      palaceGroup.add(pw);
    }
  }

  // Stepped voxel pediment
  for (let i = 0; i < 4; i++) {
    const pw = 2.2 - i * 0.52;
    const step = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.16, 0.22), trimMat);
    step.position.set(0, 2.34 + i * 0.15, 0.22);
    palaceGroup.add(step);
  }
  group.add(palaceGroup);

  // 4. Voxel Reflecting Fountain Basin + Animated Pixel Ripples & Splash Cubes
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0, 0, -2.35);

  const basinStone = new THREE.MeshStandardMaterial({ color: 0x8d8375, roughness: 0.72, metalness: 0.06 });
  const basinOuter = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.22, 2.1), basinStone);
  basinOuter.position.y = 0.11;
  const basinTrim = new THREE.Mesh(new THREE.BoxGeometry(4.78, 0.06, 2.22), trimMat);
  basinTrim.position.y = 0.22;
  fountainGroup.add(basinOuter, basinTrim);

  const waterMat = new THREE.MeshStandardMaterial({
    color: LOUVRE_MOODS.night.waterColor.clone(),
    roughness: 0.1,
    metalness: 0.48,
    transparent: true,
    opacity: 0.94,
    envMapIntensity: 1.4,
  });
  const waterPlane = new THREE.Mesh(new THREE.PlaneGeometry(4.28, 1.72), waterMat);
  waterPlane.rotation.x = -Math.PI / 2;
  waterPlane.position.y = 0.26;
  fountainGroup.add(waterPlane);

  const rippleMat = new THREE.MeshBasicMaterial({
    color: 0xf8e2a8,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });
  const ripples: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.22, 4), rippleMat.clone());
    ring.rotation.x = -Math.PI / 2;
    ring.rotation.z = Math.PI / 4;
    ring.position.set(i === 0 ? -1.35 : i === 1 ? 1.35 : 0, 0.275, i === 2 ? 0.44 : 0.26);
    fountainGroup.add(ring);
    ripples.push(ring);
  }
  // Tiny animated voxel fountain water droplets
  const splashMat = new THREE.MeshBasicMaterial({ color: 0xe6f7fa, transparent: true, opacity: 0.85 });
  const splashes: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const drop = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), splashMat);
    const side = i < 3 ? -1.35 : 1.35;
    drop.position.set(side, 0.36, 0.26);
    drop.userData = { side, phase: (i % 3) * 0.33, spread: ((i % 3) - 1) * 0.08 };
    fountainGroup.add(drop);
    splashes.push(drop);
  }
  group.add(fountainGroup);

  // 5. Iconic Voxel Louvre Glass Pyramid (stepped translucent glass + HDR glowing gold frame!)
  const pyramidGroup = new THREE.Group();
  pyramidGroup.position.set(0, 0.25, -2.35);

  const pyrGlassMat = new THREE.MeshStandardMaterial({
    color: 0xaad8e6,
    roughness: 0.1,
    metalness: 0.28,
    transparent: true,
    opacity: 0.56,
    envMapIntensity: 1.45,
    depthWrite: false,
  });
  const pyrDiagMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.25, 1.05, 0.6), // subtle HDR gold edge glow for selective bloom
  });
  const pyrCoreMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.35, 1.08, 0.55),
    transparent: true,
    opacity: LOUVRE_MOODS.night.pyramidGlow * 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Stepped HD-2D voxel pyramid tiers
  const tiers = 10;
  const baseSpan = 2.24;
  const totalH = 1.92;
  const tierH = totalH / tiers;
  for (let t = 0; t < tiers; t++) {
    const frac = t / tiers;
    const span = baseSpan * (1 - frac * 0.92);
    const gBox = new THREE.Mesh(new THREE.BoxGeometry(span, tierH * 0.96, span), pyrGlassMat);
    gBox.position.y = t * tierH + tierH * 0.5;
    gBox.renderOrder = 3;
    pyramidGroup.add(gBox);

    // Glowing gold voxel trim frame at each step
    const trimRing = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(span + 0.015, tierH, span + 0.015)),
      new THREE.LineBasicMaterial({ color: 0xf4d88c, transparent: true, opacity: 0.85 })
    );
    trimRing.position.y = t * tierH + tierH * 0.5;
    pyramidGroup.add(trimRing);
  }
  const apex = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), pyrDiagMat);
  apex.position.y = totalH + 0.06;
  pyramidGroup.add(apex);

  const pyrCore = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.92, 0.84), pyrCoreMat);
  pyrCore.position.y = 0.48;
  pyramidGroup.add(pyrCore);
  group.add(pyramidGroup);

  // Voxel visitor silhouettes for lively courtyard scale
  const visColors = [0x3d5960, 0x9c4e52, 0xc9aa7a, 0x456358, 0x5c7288];
  const visPositions: Array<[number, number]> = [
    [-1.6, -1.2],
    [1.85, -1.18],
    [2.12, -1.35],
    [1.3, -1.05],
    [-0.95, -1.15],
  ];
  visPositions.forEach(([vx, vz], idx) => {
    const vg = new THREE.Group();
    vg.position.set(vx, 0, vz);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.34, 0.09),
      new THREE.MeshStandardMaterial({ color: visColors[idx], roughness: 0.82 })
    );
    body.position.y = 0.25;
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.1, 0.1),
      new THREE.MeshStandardMaterial({ color: 0xd9bfa0, roughness: 0.8 })
    );
    head.position.y = 0.48;
    const legs = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.12, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x1b1e22, roughness: 0.9 })
    );
    legs.position.y = 0.06;
    vg.add(legs, body, head);
    group.add(vg);
  });

  // 6. Voxel Courtyard Trees
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x56463b, roughness: 0.9 });
  const treeMat = new THREE.MeshStandardMaterial({ color: 0x2f5a42, roughness: 0.86 });
  const treeHiMat = new THREE.MeshStandardMaterial({ color: 0x3f7053, roughness: 0.84 });
  for (const [tx, tz] of [
    [-2.95, -3.5],
    [2.95, -3.5],
    [4.85, -2.5],
  ]) {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.14), trunkMat);
    trunk.position.y = 0.36;
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.56, 0.72), treeMat);
    c1.position.y = 0.92;
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.54), treeHiMat);
    c2.position.set(0.08, 1.32, 0.05);
    tg.add(trunk, c1, c2);
    group.add(tg);
  }

  // 7. Voxel Parisian Lamp Posts (HDR lantern cores trigger selective bloom!)
  const lampMaterials: THREE.MeshBasicMaterial[] = [];
  const lampLights: THREE.PointLight[] = [];
  const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x202927, metalness: 0.8, roughness: 0.38 });
  for (const lx of [-2.45, 2.45]) {
    const lg = new THREE.Group();
    lg.position.set(lx, 0, -1.9);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.32, 0.2), lampPoleMat);
    base.position.y = 0.16;
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.56, 0.08), lampPoleMat);
    pole.position.y = 1.08;
    const bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.65, 1.38, 0.82) });
    lampMaterials.push(bulbMat);
    const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.2), bulbMat);
    lantern.position.y = 1.98;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.26), lampPoleMat);
    cap.position.y = 2.13;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.14), lampPoleMat);
    tip.position.y = 2.21;
    lg.add(base, pole, lantern, cap, tip);

    if (!isSoftwareGl && !isLowPower) {
      const pt = new THREE.PointLight(0xffcb78, LOUVRE_MOODS.night.lampIntensity, 6.5, 2);
      pt.position.set(0, 1.98, 0.2);
      lg.add(pt);
      lampLights.push(pt);
    }
    group.add(lg);
  }

  // 8. Voxel Café du Louvre Facade
  const cafeGroup = new THREE.Group();
  cafeGroup.position.set(-2.95, 0, -0.55);
  cafeGroup.rotation.y = 0.34;

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x223b32, roughness: 0.68, metalness: 0.1 });
  const facade = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.2, 0.5), woodMat);
  facade.position.y = 1.1;
  cafeGroup.add(facade);

  const signTex = createCafeSignTexture();
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.4,
    metalness: 0.2,
    emissive: 0x423012,
    emissiveIntensity: 0.35,
  });
  const signMesh = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.34, 0.08), signMat);
  signMesh.position.set(0, 1.85, 0.28);
  cafeGroup.add(signMesh);

  for (const wx of [-0.6, 0.6]) {
    const cWin = new THREE.Mesh(new THREE.BoxGeometry(0.74, 1.04, 0.06), windowMat);
    cWin.position.set(wx, 0.82, 0.24);
    cafeGroup.add(cWin);
  }

  const awningGroup = new THREE.Group();
  awningGroup.position.set(0, 1.54, 0.48);
  awningGroup.rotation.x = 0.36;
  const burgundyMat = new THREE.MeshStandardMaterial({ color: 0x6b1d2e, roughness: 0.84 });
  const ivoryAwningMat = new THREE.MeshStandardMaterial({ color: 0xf0e2c6, roughness: 0.84 });
  for (let i = 0; i < 9; i++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.06, 0.56),
      i % 2 === 0 ? burgundyMat : ivoryAwningMat
    );
    stripe.position.x = -0.96 + i * 0.24;
    awningGroup.add(stripe);
  }
  cafeGroup.add(awningGroup);
  group.add(cafeGroup);

  // 9. Voxel Bistro Table, Iron Chairs, Espresso Cup & Brass Rose Vase
  const bistroGroup = new THREE.Group();
  bistroGroup.position.set(-1.35, 0, 0.45);
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x201d1c, metalness: 0.78, roughness: 0.36 });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe3bf72,
    metalness: 0.9,
    roughness: 0.22,
    emissive: 0x3b2a0c,
    emissiveIntensity: 0.2,
  });
  const marbleTopMat = new THREE.MeshStandardMaterial({ color: 0xf2e8d4, roughness: 0.28 });

  const tBase = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 0.38), ironMat);
  tBase.position.y = 0.025;
  const tLeg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.68, 0.07), ironMat);
  tLeg.position.y = 0.37;
  const tTop = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 0.76), marbleTopMat);
  tTop.position.y = 0.73;
  const tRim = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.03, 0.8), brassMat);
  tRim.position.y = 0.715;
  bistroGroup.add(tBase, tLeg, tTop, tRim);

  const cupMat = new THREE.MeshStandardMaterial({ color: 0xf8f2e4, roughness: 0.22 });
  const saucer = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.16), cupMat);
  saucer.position.set(-0.14, 0.76, 0.08);
  const cup = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), cupMat);
  cup.position.set(-0.14, 0.805, 0.08);
  bistroGroup.add(saucer, cup);

  const vase = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.08), brassMat);
  vase.position.set(0.12, 0.83, -0.04);
  const roseRedMat = new THREE.MeshStandardMaterial({ color: 0xb83549, roughness: 0.76 });
  const roseBlushMat = new THREE.MeshStandardMaterial({ color: 0xebaeb2, roughness: 0.76 });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x356149, roughness: 0.86 });
  for (let i = 0; i < 3; i++) {
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.14, 0.018), stemMat);
    stem.position.set(0.12 + (i - 1) * 0.026, 0.94, -0.04 + (i % 2) * 0.015);
    const bloom = new THREE.Mesh(
      new THREE.BoxGeometry(0.068, 0.068, 0.068),
      i === 1 ? roseBlushMat : roseRedMat
    );
    bloom.position.set(0.12 + (i - 1) * 0.046, 1.02 + (i === 1 ? 0.025 : 0), -0.04 + (i % 2) * 0.02);
    bistroGroup.add(stem, bloom);
  }
  bistroGroup.add(vase);

  const buildChair = (x: number, z: number, rotY: number) => {
    const cg = new THREE.Group();
    cg.position.set(x, 0, z);
    cg.rotation.y = rotY;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.38), burgundyMat);
    seat.position.y = 0.45;
    cg.add(seat);
    for (const [lx, lz] of [
      [-0.14, -0.14],
      [0.14, -0.14],
      [-0.14, 0.14],
      [0.14, 0.14],
    ]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.45, 0.04), ironMat);
      leg.position.set(lx, 0.225, lz);
      cg.add(leg);
    }
    const backPostL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.44, 0.04), ironMat);
    backPostL.position.set(-0.14, 0.67, -0.16);
    const backPostR = backPostL.clone();
    backPostR.position.x = 0.14;
    const backRail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.04), brassMat);
    backRail.position.set(0, 0.88, -0.16);
    const backMid = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.03), brassMat);
    backMid.position.set(0, 0.72, -0.16);
    cg.add(backPostL, backPostR, backRail, backMid);
    return cg;
  };
  bistroGroup.add(buildChair(-0.62, 0.05, 1.15));
  bistroGroup.add(buildChair(0.6, 0.12, -1.25));
  group.add(bistroGroup);

  // 10. Right Foreground Voxel Stone Planter with InstancedMesh Roses
  const planterGroup = new THREE.Group();
  planterGroup.position.set(2.25, 0, 0.42);
  planterGroup.rotation.y = -0.26;

  const boxStone = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 0.56, 0.68),
    new THREE.MeshStandardMaterial({ color: 0x5c5347, roughness: 0.82 })
  );
  boxStone.position.y = 0.28;
  const boxCap = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.08, 0.78), trimMat);
  boxCap.position.y = 0.58;
  planterGroup.add(boxStone, boxCap);

  const leafCount = isLowPower ? 28 : 44;
  const roseCount = isLowPower ? 22 : 34;
  const leafGeo = new THREE.BoxGeometry(0.18, 0.16, 0.18);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f6446, roughness: 0.86 });
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);
  const roseGeo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
  const roseMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 });
  const roses = new THREE.InstancedMesh(roseGeo, roseMat, roseCount);

  const dummy = new THREE.Object3D();
  const palette = [
    new THREE.Color('#BA3B4D'),
    new THREE.Color('#E8ACA0'),
    new THREE.Color('#F2D99A'),
    new THREE.Color('#992B3C'),
  ];
  let seed = 81;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < leafCount; i++) {
    dummy.position.set(-0.92 + rand() * 1.84, 0.66 + rand() * 0.26, -0.22 + rand() * 0.44);
    const s = 0.75 + rand() * 0.55;
    dummy.scale.set(s, s * 0.85, s);
    dummy.rotation.set(0, rand() * 0.4, 0);
    dummy.updateMatrix();
    leaves.setMatrixAt(i, dummy.matrix);
  }
  leaves.instanceMatrix.needsUpdate = true;
  leaves.computeBoundingSphere();

  for (let i = 0; i < roseCount; i++) {
    dummy.position.set(-0.88 + rand() * 1.76, 0.78 + rand() * 0.28, -0.18 + rand() * 0.36);
    const s = 0.8 + rand() * 0.55;
    dummy.scale.set(s, s, s);
    dummy.rotation.set(0, rand() * 0.6, 0);
    dummy.updateMatrix();
    roses.setMatrixAt(i, dummy.matrix);
    roses.setColorAt(i, palette[i % palette.length]);
  }
  roses.instanceMatrix.needsUpdate = true;
  if (roses.instanceColor) roses.instanceColor.needsUpdate = true;
  roses.computeBoundingSphere();
  planterGroup.add(leaves, roses);
  group.add(planterGroup);

  // 11. GPU Ambient FX: Fireflies, Pyramid Sparkles, & Tumbling Rose Petals
  const fireflies = buildParticleCloud({
    count: isLowPower ? 18 : 34,
    spread: [7.6, 2.2, 3.6],
    offset: [0, 0.45, -1.6],
    mode: 'firefly',
    size: 0.38,
    colorA: 0xffe49a,
    colorB: 0xf4b956,
    opacity: 0.92,
  });
  const sparkles = buildParticleCloud({
    count: isLowPower ? 16 : 28,
    spread: [3.8, 2.2, 2.2],
    offset: [0, 0.55, -2.2],
    mode: 'sparkle',
    size: 0.44,
    colorA: 0xfff5cc,
    colorB: 0xebd59a,
    opacity: 0.88,
  });
  const petals = buildParticleCloud({
    count: isLowPower ? 14 : 26,
    spread: [7.2, 3.2, 3.0],
    offset: [0.3, 0.2, -0.2],
    mode: 'petal',
    size: 0.26,
    colorA: 0xc9425a,
    colorB: 0xf0b5aa,
    opacity: 0.88,
  });
  group.add(fireflies.points, sparkles.points, petals.points);

  const updateMood = (target: LouvreMoodTargets, lerpFactor: number) => {
    skyUniforms.uTop.value.lerp(target.skyTop, lerpFactor);
    skyUniforms.uMid.value.lerp(target.skyMid, lerpFactor);
    skyUniforms.uHorizon.value.lerp(target.skyHorizon, lerpFactor);
    skyUniforms.uSunPos.value.lerp(target.sunPos, lerpFactor);
    skyUniforms.uSunColor.value.lerp(target.sunColor, lerpFactor);
    skyUniforms.uCloudColor.value.lerp(target.cloudColor, lerpFactor);
    skyUniforms.uCloudOpacity.value = THREE.MathUtils.lerp(
      skyUniforms.uCloudOpacity.value,
      target.cloudOpacity,
      lerpFactor
    );
    stoneMat.color.lerp(target.stoneTint, lerpFactor);
    windowMat.emissive.lerp(target.windowGlow, lerpFactor);
    windowMat.emissiveIntensity = THREE.MathUtils.lerp(
      windowMat.emissiveIntensity,
      target.windowIntensity,
      lerpFactor
    );
    waterMat.color.lerp(target.waterColor, lerpFactor);
    pyrCoreMat.opacity = THREE.MathUtils.lerp(
      pyrCoreMat.opacity,
      target.pyramidGlow * 0.42,
      lerpFactor
    );
    wetReflMat.opacity = THREE.MathUtils.lerp(
      wetReflMat.opacity,
      0.06 + target.pyramidGlow * 0.08,
      lerpFactor
    );
    skyUniforms.uNightFactor.value = THREE.MathUtils.lerp(
      skyUniforms.uNightFactor.value,
      target.isNight,
      lerpFactor
    );
    fireflies.material.uniforms.uOpacity.value = THREE.MathUtils.lerp(
      fireflies.material.uniforms.uOpacity.value,
      0.28 + target.isNight * 0.72,
      lerpFactor
    );
    for (const pt of lampLights) {
      pt.intensity = THREE.MathUtils.lerp(pt.intensity, target.lampIntensity, lerpFactor);
    }
    for (const bm of lampMaterials) {
      bm.color.lerp(
        target.lampIntensity > 0.5 ? new THREE.Color(1.65, 1.38, 0.82) : new THREE.Color('#B5C2BF'),
        lerpFactor
      );
    }
  };

  const updateTime = (elapsed: number) => {
    skyUniforms.uTime.value = elapsed;
    fireflies.material.uniforms.uTime.value = elapsed;
    sparkles.material.uniforms.uTime.value = elapsed;
    petals.material.uniforms.uTime.value = elapsed;

    ripples.forEach((ring, i) => {
      const phase = (elapsed * 0.45 + i * 0.33) % 1;
      const scale = 0.5 + phase * 1.6;
      ring.scale.set(scale, scale, 1);
      const m = ring.material as THREE.MeshBasicMaterial;
      m.opacity = (1 - phase) * 0.38;
    });

    splashes.forEach((drop) => {
      const { side, phase, spread } = drop.userData as { side: number; phase: number; spread: number };
      const p = (elapsed * 1.2 + phase) % 1;
      drop.position.x = side + spread * p * 2.2;
      drop.position.y = 0.28 + Math.sin(p * Math.PI) * 0.34;
    });
  };

  const dispose = () => {
    signTex.dispose();
    skyMat.dispose();
    floorMat.dispose();
    wetReflMat.dispose();
    stoneMat.dispose();
    roofMat.dispose();
    trimMat.dispose();
    windowMat.dispose();
    basinStone.dispose();
    waterMat.dispose();
    rippleMat.dispose();
    splashMat.dispose();
    pyrGlassMat.dispose();
    pyrDiagMat.dispose();
    pyrCoreMat.dispose();
    trunkMat.dispose();
    treeMat.dispose();
    treeHiMat.dispose();
    lampPoleMat.dispose();
    woodMat.dispose();
    signMat.dispose();
    burgundyMat.dispose();
    ivoryAwningMat.dispose();
    ironMat.dispose();
    brassMat.dispose();
    marbleTopMat.dispose();
    cupMat.dispose();
    roseRedMat.dispose();
    roseBlushMat.dispose();
    stemMat.dispose();
    leafMat.dispose();
    roseMat.dispose();
    fireflies.geometry.dispose();
    fireflies.material.dispose();
    sparkles.geometry.dispose();
    sparkles.material.dispose();
    petals.geometry.dispose();
    petals.material.dispose();
    lampMaterials.forEach((m) => m.dispose());
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).geometry) {
        (obj as THREE.Mesh).geometry.dispose();
      }
      if ((obj as THREE.LineSegments).material && obj.type === 'LineSegments') {
        const mat = (obj as THREE.LineSegments).material;
        if (!Array.isArray(mat)) mat.dispose();
      }
    });
  };

  return { group, updateMood, updateTime, dispose };
}
