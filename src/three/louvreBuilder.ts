import * as THREE from 'three';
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
}

export const LOUVRE_MOODS: Record<'dawn' | 'day' | 'sunset' | 'night', LouvreMoodTargets> = {
  dawn: {
    skyTop: new THREE.Color('#5A5377'),
    skyMid: new THREE.Color('#A98091'),
    skyHorizon: new THREE.Color('#F0BCA4'),
    sunPos: new THREE.Vector3(3.6, 2.5, -5.8),
    sunColor: new THREE.Color('#FFE0B2'),
    windowGlow: new THREE.Color('#F9C982'),
    windowIntensity: 0.9,
    pyramidGlow: 0.6,
    stoneTint: new THREE.Color('#C8A494'),
    waterColor: new THREE.Color('#5D7B91'),
    lampIntensity: 1.0,
    hemiSky: new THREE.Color('#F0C8BA'),
    hemiGround: new THREE.Color('#5C4948'),
    hemiIntensity: 1.2,
    keyColor: new THREE.Color('#FFE0C2'),
    keyIntensity: 2.2,
    cloudOpacity: 0.72,
    cloudColor: new THREE.Color('#F7D9CB'),
    isNight: 0,
  },
  day: {
    skyTop: new THREE.Color('#477C9D'),
    skyMid: new THREE.Color('#7FAEC0'),
    skyHorizon: new THREE.Color('#DCE6DC'),
    sunPos: new THREE.Vector3(3.8, 3.1, -5.8),
    sunColor: new THREE.Color('#FFF4C8'),
    windowGlow: new THREE.Color('#A8C4C2'),
    windowIntensity: 0.25,
    pyramidGlow: 0.25,
    stoneTint: new THREE.Color('#D4C6AE'),
    waterColor: new THREE.Color('#5A96A0'),
    lampIntensity: 0.15,
    hemiSky: new THREE.Color('#E8F1EE'),
    hemiGround: new THREE.Color('#7A7362'),
    hemiIntensity: 1.45,
    keyColor: new THREE.Color('#FFF4D6'),
    keyIntensity: 2.6,
    cloudOpacity: 0.85,
    cloudColor: new THREE.Color('#F4F5E8'),
    isNight: 0,
  },
  sunset: {
    skyTop: new THREE.Color('#3B3154'),
    skyMid: new THREE.Color('#9E6378'),
    skyHorizon: new THREE.Color('#F2B184'),
    sunPos: new THREE.Vector3(2.8, 1.55, -5.8),
    sunColor: new THREE.Color('#FFD996'),
    windowGlow: new THREE.Color('#FFD17F'),
    windowIntensity: 1.2,
    pyramidGlow: 0.95,
    stoneTint: new THREE.Color('#C48F78'),
    waterColor: new THREE.Color('#666280'),
    lampIntensity: 1.4,
    hemiSky: new THREE.Color('#EFA68B'),
    hemiGround: new THREE.Color('#4D3B3F'),
    hemiIntensity: 1.15,
    keyColor: new THREE.Color('#FFC68A'),
    keyIntensity: 2.35,
    cloudOpacity: 0.78,
    cloudColor: new THREE.Color('#F2BBA2'),
    isNight: 0.28,
  },
  night: {
    skyTop: new THREE.Color('#0F2036'),
    skyMid: new THREE.Color('#1D3B56'),
    skyHorizon: new THREE.Color('#38596E'),
    sunPos: new THREE.Vector3(3.4, 2.75, -5.8),
    sunColor: new THREE.Color('#FCE6B8'),
    windowGlow: new THREE.Color('#F7C873'),
    windowIntensity: 1.45,
    pyramidGlow: 1.15,
    stoneTint: new THREE.Color('#8A8076'),
    waterColor: new THREE.Color('#27475E'),
    lampIntensity: 1.65,
    hemiSky: new THREE.Color('#6389A3'),
    hemiGround: new THREE.Color('#282E34'),
    hemiIntensity: 1.05,
    keyColor: new THREE.Color('#EBD59A'),
    keyIntensity: 1.9,
    cloudOpacity: 0.22,
    cloudColor: new THREE.Color('#4A667E'),
    isNight: 1,
  },
};

export interface LouvreCourtyardHandle {
  group: THREE.Group;
  updateMood: (mood: LouvreMoodTargets, lerpFactor: number) => void;
  updateTime: (elapsed: number) => void;
  dispose: () => void;
}

/**
 * Builds the dedicated luminous 2.5D Louvre Courtyard scene:
 * sky gradient backdrop with sun/moon/stars & drifting clouds,
 * Richelieu/Sully palace wings with mansard roofs & arched glowing windows,
 * iconic glass Louvre Pyramid with gold steel diagrid & interior glow,
 * reflecting fountain basin with expanding water ripples,
 * Café du Louvre with burgundy/ivory striped awning & warm windows,
 * bistro table, espresso cup, brass vase with roses, wrought-iron chairs,
 * stone planter box overflowing with roses, Parisian streetlamps, and silhouettes.
 */
export function buildLouvreCourtyard(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): LouvreCourtyardHandle {
  const group = new THREE.Group();

  // 1. Sky Dome Backdrop Plane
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
        vec3 col = mix(uHorizon, uMid, smoothstep(0.08, 0.56, vUv.y));
        col = mix(col, uTop, smoothstep(0.5, 1.0, vUv.y));

        // Sun / Crescent Moon
        vec2 dVec = vWorldPos.xy - uSunPos.xy;
        float dSun = length(dVec * vec2(1.0, 1.0));
        float halo = exp(-dSun * 0.9) * 0.46;
        float disk = smoothstep(0.46, 0.38, dSun);
        if (uNightFactor > 0.55) {
          float cut = smoothstep(0.32, 0.39, length(dVec - vec2(0.18, 0.1)));
          col += uSunColor * (halo * 0.65 + disk * cut * 0.92);
        } else {
          col += uSunColor * (halo + disk * 0.88);
        }

        // Soft drifting Parisian clouds
        float c1 = noise(vec2(vUv.x * 5.2 + uTime * 0.012, vUv.y * 6.0));
        float c2 = noise(vec2(vUv.x * 11.0 - uTime * 0.008, vUv.y * 12.0));
        float cloud = smoothstep(0.56, 0.84, c1 * 0.68 + c2 * 0.32) * smoothstep(0.2, 0.58, vUv.y) * smoothstep(0.98, 0.72, vUv.y);
        col = mix(col, uCloudColor, cloud * uCloudOpacity * 0.55);

        // Crisp twinkling stars at night / twilight
        vec2 cell = floor(vUv * vec2(110.0, 52.0));
        float rnd = hash(cell);
        if (rnd > 0.984 && vUv.y > 0.42) {
          float tw = 0.55 + 0.45 * sin(uTime * 2.1 + rnd * 90.0);
          col += vec3(0.98, 0.91, 0.74) * tw * uNightFactor * 0.9;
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

  // 2. Ground Courtyard Paving (flush at y = 0)
  const floorMat = new THREE.MeshStandardMaterial({
    map: textures.courtyardTileMap,
    color: 0xa69c8e,
    roughness: 0.7,
    metalness: 0.08,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(22, 8.2), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -2.0);
  floor.receiveShadow = !isSoftwareGl;
  group.add(floor);

  // 3. Louvre Palace Architecture
  const palaceGroup = new THREE.Group();
  palaceGroup.position.set(0, 0, -4.45);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: LOUVRE_MOODS.night.stoneTint.clone(),
    roughness: 0.76,
    metalness: 0.05,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x354454,
    roughness: 0.62,
    metalness: 0.24,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xdcc79f,
    roughness: 0.64,
    metalness: 0.14,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0x26353c,
    emissive: LOUVRE_MOODS.night.windowGlow.clone(),
    emissiveIntensity: LOUVRE_MOODS.night.windowIntensity,
    roughness: 0.2,
    metalness: 0.55,
  });

  const buildWing = (x: number, w: number, h: number, zOff = 0) => {
    const wg = new THREE.Group();
    wg.position.set(x, 0, zOff);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.7), stoneMat);
    body.position.y = h / 2;
    wg.add(body);

    const midBelt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.06, 0.76), trimMat);
    midBelt.position.y = h * 0.48;
    wg.add(midBelt);

    const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.11, 0.8), trimMat);
    cornice.position.y = h;
    wg.add(cornice);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(w - 0.06, 0.52, 0.66), roofMat);
    roof.position.y = h + 0.3;
    wg.add(roof);

    const cols = Math.max(2, Math.floor(w / 0.52));
    const stepX = (w - 0.42) / cols;
    const winGeo = new THREE.BoxGeometry(0.18, 0.36, 0.06);
    const pilasterGeo = new THREE.BoxGeometry(0.06, h - 0.08, 0.08);
    for (let c = 0; c < cols; c++) {
      const wx = -(w - 0.42) / 2 + stepX * (c + 0.5);
      for (const wy of [0.54, 1.24]) {
        const win = new THREE.Mesh(winGeo, windowMat);
        win.position.set(wx, wy, 0.35);
        wg.add(win);
      }
      const dormer = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.22, 0.08), windowMat);
      dormer.position.set(wx, h + 0.28, 0.33);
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
    const pavRoof = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.56, 0.72, 4), roofMat);
    pavRoof.rotation.y = Math.PI / 4;
    pavRoof.position.set(px, 2.98, 0.1);
    palaceGroup.add(pavRoof);
    const finial = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.28), trimMat);
    finial.position.set(px, 3.36, 0.1);
    palaceGroup.add(finial);
    for (const wy of [0.68, 1.48, 2.15]) {
      const pw = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.38, 0.07), windowMat);
      pw.position.set(px, wy, 0.53);
      palaceGroup.add(pw);
    }
  }

  // Central triangular pediment
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-1.18, 0);
  pedShape.lineTo(0, 0.64);
  pedShape.lineTo(1.18, 0);
  pedShape.closePath();
  const pedGeo = new THREE.ExtrudeGeometry(pedShape, { depth: 0.16, bevelEnabled: false });
  const pediment = new THREE.Mesh(pedGeo, trimMat);
  pediment.position.set(0, 2.26, 0.16);
  palaceGroup.add(pediment);

  group.add(palaceGroup);

  // 4. Reflecting Fountain Basin + Animated Water Surface
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0, 0, -2.35);

  const basinOuter = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.2, 2.05),
    new THREE.MeshStandardMaterial({ color: 0x877e71, roughness: 0.72, metalness: 0.06 })
  );
  basinOuter.position.y = 0.1;
  fountainGroup.add(basinOuter);

  const waterMat = new THREE.MeshStandardMaterial({
    color: LOUVRE_MOODS.night.waterColor.clone(),
    roughness: 0.12,
    metalness: 0.38,
    transparent: true,
    opacity: 0.94,
  });
  const waterPlane = new THREE.Mesh(new THREE.PlaneGeometry(4.26, 1.72), waterMat);
  waterPlane.rotation.x = -Math.PI / 2;
  waterPlane.position.y = 0.21;
  fountainGroup.add(waterPlane);

  const rippleMat = new THREE.MeshBasicMaterial({
    color: 0xf4dca0,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const ripples: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.21, 32), rippleMat.clone());
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(i === 0 ? -1.3 : i === 1 ? 1.3 : 0, 0.225, i === 2 ? 0.44 : 0.26);
    fountainGroup.add(ring);
    ripples.push(ring);
  }
  group.add(fountainGroup);

  // 5. Iconic Louvre Glass Pyramid
  const pyramidGroup = new THREE.Group();
  pyramidGroup.position.set(0, 0.2, -2.35);

  const pyrRadius = 1.56;
  const pyrHeight = 1.88;
  const pyrGeo = new THREE.ConeGeometry(pyrRadius, pyrHeight, 4, 1);
  pyrGeo.rotateY(Math.PI / 4);

  const pyrGlassMat = new THREE.MeshStandardMaterial({
    color: 0xaad2dc,
    roughness: 0.12,
    metalness: 0.24,
    transparent: true,
    opacity: isSoftwareGl ? 0.54 : 0.6,
    envMapIntensity: 1.35,
    depthWrite: false,
  });
  const pyrGlass = new THREE.Mesh(pyrGeo, pyrGlassMat);
  pyrGlass.position.y = pyrHeight / 2;
  pyrGlass.renderOrder = 3;
  pyramidGroup.add(pyrGlass);

  const wireMat = new THREE.LineBasicMaterial({ color: 0xe6c87c, transparent: true, opacity: 0.9 });
  const diagGeo = new THREE.ConeGeometry(pyrRadius + 0.015, pyrHeight + 0.015, 4, 4);
  diagGeo.rotateY(Math.PI / 4);
  const wire = new THREE.LineSegments(new THREE.WireframeGeometry(diagGeo), wireMat);
  wire.position.y = pyrHeight / 2;
  pyramidGroup.add(wire);

  const pyrCoreMat = new THREE.MeshBasicMaterial({
    color: 0xffd178,
    transparent: true,
    opacity: LOUVRE_MOODS.night.pyramidGlow * 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const pyrCore = new THREE.Mesh(new THREE.ConeGeometry(0.76, 1.12, 4), pyrCoreMat);
  pyrCore.rotation.y = Math.PI / 4;
  pyrCore.position.y = 0.56;
  pyramidGroup.add(pyrCore);

  group.add(pyramidGroup);

  // Subtle passing visitor silhouettes for Parisian courtyard life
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
      new THREE.CylinderGeometry(0.055, 0.075, 0.34, 8),
      new THREE.MeshStandardMaterial({ color: visColors[idx], roughness: 0.8 })
    );
    body.position.y = 0.28;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xd9bfa0, roughness: 0.8 })
    );
    head.position.y = 0.51;
    vg.add(body, head);
    group.add(vg);
  });

  // 6. Trimmed Courtyard Trees flanking the palace wings
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x56463b, roughness: 0.9 });
  const treeMat = new THREE.MeshStandardMaterial({ color: 0x2f533f, roughness: 0.88 });
  for (const [tx, tz] of [[-2.95, -3.5], [2.95, -3.5], [4.85, -2.5]]) {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.72, 8), trunkMat);
    trunk.position.y = 0.36;
    const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), treeMat);
    canopy.position.y = 0.98;
    canopy.scale.set(1.05, 1.15, 1.0);
    tg.add(trunk, canopy);
    group.add(tg);
  }

  // 7. Parisian Lamp Posts
  const lampMaterials: THREE.MeshBasicMaterial[] = [];
  const lampLights: THREE.PointLight[] = [];
  const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x242d2b, metalness: 0.8, roughness: 0.36 });
  for (const lx of [-2.45, 2.45]) {
    const lg = new THREE.Group();
    lg.position.set(lx, 0, -1.9);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.35, 8), lampPoleMat);
    base.position.y = 0.175;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.048, 1.55, 8), lampPoleMat);
    pole.position.y = 1.1;
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe09c });
    lampMaterials.push(bulbMat);
    const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.18), bulbMat);
    lantern.position.y = 1.96;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.14, 4), lampPoleMat);
    cap.rotation.y = Math.PI / 4;
    cap.position.y = 2.13;
    lg.add(base, pole, lantern, cap);

    if (!isSoftwareGl) {
      const pt = new THREE.PointLight(0xffcb78, LOUVRE_MOODS.night.lampIntensity, 6.5, 2);
      pt.position.set(0, 1.95, 0.2);
      lg.add(pt);
      lampLights.push(pt);
    }
    group.add(lg);
  }

  // 8. Café du Louvre Facade (left foreground wing)
  const cafeGroup = new THREE.Group();
  cafeGroup.position.set(-2.95, 0, -0.55);
  cafeGroup.rotation.y = 0.34;

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x263f36, roughness: 0.65, metalness: 0.1 });
  const facade = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.2, 0.5), woodMat);
  facade.position.y = 1.1;
  cafeGroup.add(facade);

  const signTex = createCafeSignTexture();
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.42, metalness: 0.2 });
  const signMesh = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.34, 0.08), signMat);
  signMesh.position.set(0, 1.85, 0.28);
  cafeGroup.add(signMesh);

  for (const wx of [-0.6, 0.6]) {
    const cWin = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 1.04), windowMat);
    cWin.position.set(wx, 0.82, 0.26);
    cafeGroup.add(cWin);
  }

  const awningGroup = new THREE.Group();
  awningGroup.position.set(0, 1.54, 0.48);
  awningGroup.rotation.x = 0.36;
  const burgundyMat = new THREE.MeshStandardMaterial({ color: 0x6b1d2e, roughness: 0.82, metalness: 0.0 });
  const ivoryAwningMat = new THREE.MeshStandardMaterial({ color: 0xf0e2c6, roughness: 0.82, metalness: 0.0 });
  for (let i = 0; i < 9; i++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.05, 0.56),
      i % 2 === 0 ? burgundyMat : ivoryAwningMat
    );
    stripe.position.x = -0.96 + i * 0.24;
    awningGroup.add(stripe);
  }
  cafeGroup.add(awningGroup);
  group.add(cafeGroup);

  // 9. Foreground Bistro Table, Iron Chairs, Porcelain Cup & Brass Rose Vase
  const bistroGroup = new THREE.Group();
  bistroGroup.position.set(-1.35, 0, 0.45);
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x201d1c, metalness: 0.78, roughness: 0.36 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9b66c, metalness: 0.9, roughness: 0.24 });
  const marbleTopMat = new THREE.MeshStandardMaterial({ color: 0xf2e8d4, roughness: 0.26, metalness: 0.05 });

  const tBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.04, 16), ironMat);
  tBase.position.y = 0.02;
  const tLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.7, 10), ironMat);
  tLeg.position.y = 0.37;
  const tTop = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 24), marbleTopMat);
  tTop.position.y = 0.73;
  const tRim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.016, 8, 28), brassMat);
  tRim.rotation.x = Math.PI / 2;
  tRim.position.y = 0.73;
  bistroGroup.add(tBase, tLeg, tTop, tRim);

  const cupMat = new THREE.MeshStandardMaterial({ color: 0xf8f2e4, roughness: 0.2, metalness: 0.05 });
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.062, 0.015, 16), cupMat);
  saucer.position.set(-0.14, 0.758, 0.08);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.038, 0.078, 14), cupMat);
  cup.position.set(-0.14, 0.804, 0.08);
  bistroGroup.add(saucer, cup);

  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.046, 0.16, 12), brassMat);
  vase.position.set(0.12, 0.83, -0.04);
  const roseRedMat = new THREE.MeshStandardMaterial({ color: 0xb33447, roughness: 0.75 });
  const roseBlushMat = new THREE.MeshStandardMaterial({ color: 0xe8aea2, roughness: 0.75 });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x356149, roughness: 0.85 });
  for (let i = 0; i < 3; i++) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 6), stemMat);
    stem.position.set(0.12 + (i - 1) * 0.025, 0.94, -0.04 + (i % 2) * 0.015);
    stem.rotation.z = (i - 1) * 0.22;
    const bloom = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.038, 0),
      i === 1 ? roseBlushMat : roseRedMat
    );
    bloom.position.set(0.12 + (i - 1) * 0.042, 1.01 + (i === 1 ? 0.02 : 0), -0.04 + (i % 2) * 0.02);
    bistroGroup.add(stem, bloom);
  }
  bistroGroup.add(vase);

  const buildChair = (x: number, z: number, rotY: number) => {
    const cg = new THREE.Group();
    cg.position.set(x, 0, z);
    cg.rotation.y = rotY;
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.2, 0.04, 16), burgundyMat);
    seat.position.y = 0.45;
    cg.add(seat);
    for (const [lx, lz] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.45, 6), ironMat);
      leg.position.set(lx, 0.225, lz);
      cg.add(leg);
    }
    const backPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.44, 6), ironMat);
    backPostL.position.set(-0.14, 0.67, -0.16);
    const backPostR = backPostL.clone();
    backPostR.position.x = 0.14;
    const backArch = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 6, 16, Math.PI), brassMat);
    backArch.position.set(0, 0.87, -0.16);
    cg.add(backPostL, backPostR, backArch);
    return cg;
  };
  bistroGroup.add(buildChair(-0.62, 0.05, 1.15));
  bistroGroup.add(buildChair(0.6, 0.12, -1.25));
  group.add(bistroGroup);

  // 10. Right Foreground Stone Planter Box with Rose Garden (Instanced)
  const planterGroup = new THREE.Group();
  planterGroup.position.set(2.25, 0, 0.42);
  planterGroup.rotation.y = -0.26;

  const boxStone = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 0.56, 0.68),
    new THREE.MeshStandardMaterial({ color: 0x5c5347, roughness: 0.8 })
  );
  boxStone.position.y = 0.28;
  const boxCap = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.08, 0.78), trimMat);
  boxCap.position.y = 0.58;
  planterGroup.add(boxStone, boxCap);

  const leafGeo = new THREE.DodecahedronGeometry(0.12, 0);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f6145, roughness: 0.85 });
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, 36);
  const roseGeo = new THREE.DodecahedronGeometry(0.06, 0);
  const roseMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 });
  const roses = new THREE.InstancedMesh(roseGeo, roseMat, 30);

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
  for (let i = 0; i < 36; i++) {
    dummy.position.set(-0.92 + rand() * 1.84, 0.65 + rand() * 0.26, -0.22 + rand() * 0.44);
    const s = 0.75 + rand() * 0.65;
    dummy.scale.set(s, s * 0.85, s);
    dummy.rotation.set(rand(), rand(), rand());
    dummy.updateMatrix();
    leaves.setMatrixAt(i, dummy.matrix);
  }
  leaves.instanceMatrix.needsUpdate = true;
  leaves.computeBoundingSphere();

  for (let i = 0; i < 30; i++) {
    dummy.position.set(-0.88 + rand() * 1.76, 0.77 + rand() * 0.28, -0.18 + rand() * 0.36);
    const s = 0.8 + rand() * 0.55;
    dummy.scale.set(s, s, s);
    dummy.rotation.set(rand(), rand(), rand());
    dummy.updateMatrix();
    roses.setMatrixAt(i, dummy.matrix);
    roses.setColorAt(i, palette[i % palette.length]);
  }
  roses.instanceMatrix.needsUpdate = true;
  if (roses.instanceColor) roses.instanceColor.needsUpdate = true;
  roses.computeBoundingSphere();
  planterGroup.add(leaves, roses);
  group.add(planterGroup);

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
      target.pyramidGlow * 0.52,
      lerpFactor
    );
    skyUniforms.uNightFactor.value = THREE.MathUtils.lerp(
      skyUniforms.uNightFactor.value,
      target.isNight,
      lerpFactor
    );
    for (const pt of lampLights) {
      pt.intensity = THREE.MathUtils.lerp(pt.intensity, target.lampIntensity, lerpFactor);
    }
    for (const bm of lampMaterials) {
      bm.color.lerp(
        target.lampIntensity > 0.5 ? new THREE.Color('#FFE4A6') : new THREE.Color('#B5C2BF'),
        lerpFactor
      );
    }
  };

  const updateTime = (elapsed: number) => {
    skyUniforms.uTime.value = elapsed;
    ripples.forEach((ring, i) => {
      const phase = (elapsed * 0.42 + i * 0.33) % 1;
      const scale = 0.55 + phase * 1.65;
      ring.scale.set(scale, scale, 1);
      const m = ring.material as THREE.MeshBasicMaterial;
      m.opacity = (1 - phase) * 0.34;
    });
  };

  const dispose = () => {
    signTex.dispose();
    skyMat.dispose();
    floorMat.dispose();
    stoneMat.dispose();
    roofMat.dispose();
    trimMat.dispose();
    windowMat.dispose();
    waterMat.dispose();
    rippleMat.dispose();
    pyrGlassMat.dispose();
    wireMat.dispose();
    pyrCoreMat.dispose();
    trunkMat.dispose();
    treeMat.dispose();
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
    lampMaterials.forEach((m) => m.dispose());
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).geometry) {
        (obj as THREE.Mesh).geometry.dispose();
      }
    });
  };

  return { group, updateMood, updateTime, dispose };
}
