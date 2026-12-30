import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ART, imgPath, LightingMood, TabId } from '../data/museum';
import { buildLouvreCourtyard, LOUVRE_MOODS } from './louvreBuilder';
import { createGpuParticlesMaterial, createHd2dFinishShader } from './pixelShaders';
import {
  createBrassPlaqueTexture,
  createFramedArtwork,
  createProceduralTextures,
  createSpotlightConeMaterial,
} from './textures';
import { createVoxelRelief } from './voxelRelief';

export interface MuseumWorldController {
  setMood: (mood: LightingMood) => void;
  setTab: (tab: TabId) => void;
  setMonthIndex: (index: number) => void;
  setHallScroll: (progress: number) => void;
  setIntroLightLevel: (level: number) => void;
  setIntroDolly: (progress: number) => void;
  setLouvreWindowEl: (el: HTMLElement | null) => void;
  setReliefWindowEl: (el: HTMLElement | null) => void;
  setReliefTilt: (tx: number, ty: number) => void;
  triggerGoldBurst: () => void;
  dispose: () => void;
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function detectLowPowerDevice(): boolean {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const isSmall = window.innerWidth < 768;
  const lowMem = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4;
  const lowCores = typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4;
  return isSmall && (lowMem || lowCores);
}

const MOOD_RIG = {
  dawn: {
    bg: new THREE.Color('#13141B'),
    keyColor: new THREE.Color('#FFD2AE'),
    keyIntensity: 1.95,
    hemiSky: new THREE.Color('#D5A99D'),
    hemiGround: new THREE.Color('#191F1C'),
    hemiIntensity: 0.78,
    spotColor: new THREE.Color('#FFE0B8'),
  },
  day: {
    bg: new THREE.Color('#0E1E1B'),
    keyColor: new THREE.Color('#FFF0CA'),
    keyIntensity: 2.4,
    hemiSky: new THREE.Color('#BFD6D0'),
    hemiGround: new THREE.Color('#162622'),
    hemiIntensity: 0.88,
    spotColor: new THREE.Color('#FFF2CE'),
  },
  sunset: {
    bg: new THREE.Color('#171116'),
    keyColor: new THREE.Color('#FFC088'),
    keyIntensity: 2.15,
    hemiSky: new THREE.Color('#BA816F'),
    hemiGround: new THREE.Color('#1A1416'),
    hemiIntensity: 0.74,
    spotColor: new THREE.Color('#FFD096'),
  },
  night: {
    bg: new THREE.Color('#07110F'),
    keyColor: new THREE.Color('#EBD59A'),
    keyIntensity: 1.62,
    hemiSky: new THREE.Color('#476978'),
    hemiGround: new THREE.Color('#07110F'),
    hemiIntensity: 0.58,
    spotColor: new THREE.Color('#F2D898'),
  },
};

type CachedRect = {
  left: number;
  top: number;
  bottom: number;
  right: number;
  width: number;
  height: number;
};

export function createMuseumWorld(
  container: HTMLElement,
  opts: {
    initialMood: LightingMood;
    initialTab: TabId;
    initialMonth: number;
    reducedMotion: boolean;
    onContextLost?: () => void;
    onFallback?: () => void;
  }
): MuseumWorldController | null {
  const isSoftwareGl = detectSoftwareGl();
  const isLowPower = detectLowPowerDevice();
  const usePostFx = !isSoftwareGl && !isLowPower;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
  } catch {
    opts.onFallback?.();
    return null;
  }

  const isMobile = window.innerWidth < 768;
  const maxDpr = isSoftwareGl ? 1 : isMobile ? 1.25 : 1.5;
  let vpWidth = container.clientWidth || window.innerWidth;
  let vpHeight = Math.max(1, container.clientHeight || window.innerHeight);

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.setSize(vpWidth, vpHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = false;
  renderer.autoClear = false;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.willChange = 'transform';
  container.appendChild(renderer.domElement);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());

  // =========================================================================
  // SCENE 1: HD-2D VOXEL EMERALD MUSEUM HALL & 12-HALL CORRIDOR
  // =========================================================================
  const scene = new THREE.Scene();
  scene.background = MOOD_RIG[opts.initialMood].bg.clone();
  scene.fog = new THREE.FogExp2(MOOD_RIG[opts.initialMood].bg.getHex(), 0.046);
  scene.environment = envTex;

  const camera = new THREE.PerspectiveCamera(42, vpWidth / vpHeight, 0.1, 80);
  camera.position.set(0, 1.78, 6.2);

  const hemi = new THREE.HemisphereLight(
    MOOD_RIG[opts.initialMood].hemiSky.getHex(),
    MOOD_RIG[opts.initialMood].hemiGround.getHex(),
    MOOD_RIG[opts.initialMood].hemiIntensity
  );
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(
    MOOD_RIG[opts.initialMood].keyColor.getHex(),
    MOOD_RIG[opts.initialMood].keyIntensity
  );
  keyLight.position.set(3.8, 5.4, 5.2);
  scene.add(keyLight);

  const coneMatMain = createSpotlightConeMaterial(0xf2d898, 0.14);
  const coneMatSide = createSpotlightConeMaterial(0xe5c988, 0.1);

  const mainGroup = new THREE.Group();
  scene.add(mainGroup);

  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(28, 10),
    new THREE.MeshStandardMaterial({
      map: textures.wallMap,
      roughness: 0.84,
      metalness: 0.04,
    })
  );
  backWall.position.set(0, 3.2, -5.2);
  mainGroup.add(backWall);

  // Wet reflective pixel emerald marble floor
  const galleryFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(28, 18),
    new THREE.MeshStandardMaterial({
      map: textures.marbleMap,
      roughnessMap: textures.marbleRough,
      color: 0xffffff,
      roughness: 0.22,
      metalness: 0.34,
      envMapIntensity: 1.32,
    })
  );
  galleryFloor.rotation.x = -Math.PI / 2;
  galleryFloor.position.set(0, -0.02, 2.5);
  mainGroup.add(galleryFloor);

  // Voxel Fluted Marble Columns with HDR Gold Capital Glints
  const colMat = new THREE.MeshStandardMaterial({
    map: textures.columnMap,
    color: 0xd8dfd6,
    roughness: 0.44,
    metalness: 0.14,
  });
  const colGoldMat = new THREE.MeshStandardMaterial({
    color: 0xe6c373,
    metalness: 0.92,
    roughness: 0.22,
    emissive: 0x5c4212,
    emissiveIntensity: 0.35,
  });
  const addColumn = (x: number, z: number, parent: THREE.Object3D) => {
    const cg = new THREE.Group();
    cg.position.set(x, 0, z);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.38, 0.96), colMat);
    plinth.position.y = 0.19;
    const baseRing = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 0.84), colGoldMat);
    baseRing.position.y = 0.44;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.68, 5.65, 0.68), colMat);
    shaft.position.y = 3.32;
    const neckRing = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.14, 0.82), colGoldMat);
    neckRing.position.y = 6.18;
    const capital = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.32, 1.04), colGoldMat);
    capital.position.y = 6.4;
    cg.add(plinth, baseRing, shaft, neckRing, capital);
    parent.add(cg);
  };
  addColumn(-4.9, 0.4, mainGroup);
  addColumn(4.9, 0.4, mainGroup);

  const createSpotCone = (x: number, z: number, targetY: number, mat: THREE.ShaderMaterial) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2, 6.4, 16, 1, true), mat);
    cone.position.set(x, targetY, z);
    cone.renderOrder = 4;
    return cone;
  };
  mainGroup.add(
    createSpotCone(0, -1.8, 3.3, coneMatMain),
    createSpotCone(-3.4, -0.6, 3.4, coneMatSide),
    createSpotCone(3.4, -0.6, 3.4, coneMatSide)
  );

  // Subtle background museum wall framed painting (pixel shader!)
  const initialArt = ART[opts.initialMonth] || ART[0];
  const heroFrame = createFramedArtwork({
    width: 1.35,
    height: 1.65,
    textures,
    title: initialArt.title,
    subtitle: initialArt.artist,
    isSoftwareGl,
  });
  heroFrame.group.position.set(3.2, 2.25, -4.6);
  heroFrame.group.rotation.y = -0.18;
  mainGroup.add(heroFrame.group);

  // --- 12-HALL GALLERY CORRIDOR (for "القاعات" view) ---
  const corridorGroup = new THREE.Group();
  corridorGroup.visible = false;
  scene.add(corridorGroup);

  const hallSpacing = 5.4;
  const corridorLen = ART.length * hallSpacing + 10;
  const corridorWall = new THREE.Mesh(
    new THREE.PlaneGeometry(corridorLen, 7.6),
    new THREE.MeshStandardMaterial({
      map: textures.wallMap,
      roughness: 0.85,
      metalness: 0.04,
    })
  );
  corridorWall.position.set(((ART.length - 1) * hallSpacing) / 2, 3.3, -1.6);
  corridorGroup.add(corridorWall);

  const corridorFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(corridorLen, 10),
    new THREE.MeshStandardMaterial({
      map: textures.marbleMap,
      roughnessMap: textures.marbleRough,
      color: 0xffffff,
      roughness: 0.24,
      metalness: 0.3,
    })
  );
  corridorFloor.rotation.x = -Math.PI / 2;
  corridorFloor.position.set(((ART.length - 1) * hallSpacing) / 2, 0, 2.5);
  corridorGroup.add(corridorFloor);

  const textureLoader = new THREE.TextureLoader();
  const artTextures = new Map<string, THREE.Texture>();
  const artImages = new Map<string, HTMLImageElement>();
  const pendingLoads = new Set<string>();

  const loadArtTexture = (
    artId: string,
    onReady: (tex: THREE.Texture, img: HTMLImageElement) => void
  ) => {
    const existing = artTextures.get(artId);
    const existingImg = artImages.get(artId);
    if (existing && existingImg) {
      onReady(existing, existingImg);
      return;
    }
    if (pendingLoads.has(artId)) return;
    pendingLoads.add(artId);
    textureLoader.load(
      imgPath(artId),
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.NearestFilter;
        tex.generateMipmaps = false;
        const img = tex.image as HTMLImageElement;
        artTextures.set(artId, tex);
        artImages.set(artId, img);
        pendingLoads.delete(artId);
        onReady(tex, img);
      },
      undefined,
      () => {
        pendingLoads.delete(artId);
      }
    );
  };

  const hallFrames: Array<ReturnType<typeof createFramedArtwork> & { artId: string }> = [];
  ART.forEach((artwork, idx) => {
    const x = idx * hallSpacing;
    const framed = createFramedArtwork({
      width: 2.05,
      height: 1.55,
      textures,
      title: artwork.title,
      subtitle: `${artwork.museum} · ${artwork.city}`,
      isSoftwareGl,
    });
    framed.group.position.set(x, 2.05, -1.45);
    corridorGroup.add(framed.group);
    hallFrames.push({ ...framed, artId: artwork.id });

    if (idx % 2 === 0) {
      addColumn(x - hallSpacing * 0.5, -0.3, corridorGroup);
    }
    const sc = createSpotCone(x, -0.95, 3.6, coneMatSide);
    sc.scale.set(0.75, 0.9, 0.75);
    corridorGroup.add(sc);
  });

  // GPU Ambient Hall Particles (zero CPU uploads per frame!)
  const dustCount = isLowPower ? 55 : isMobile ? 85 : 150;
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(dustCount * 3);
  const dustSeed = new Float32Array(dustCount * 4);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 14;
    dustPos[i * 3 + 1] = Math.random() * 5.2 + 0.15;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 7 - 0.5;
    dustSeed[i * 4] = Math.random() * Math.PI * 2;
    dustSeed[i * 4 + 1] = 0.5 + Math.random() * 0.8;
    dustSeed[i * 4 + 2] = 0.65 + Math.random() * 0.9;
    dustSeed[i * 4 + 3] = Math.random();
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  dustGeo.setAttribute('aSeed', new THREE.BufferAttribute(dustSeed, 4));
  const dustMat = createGpuParticlesMaterial({
    mode: 'dust',
    size: 0.28,
    colorA: 0xf4dca0,
    colorB: 0xc6a45c,
    opacity: 0.72,
  });
  dustMat.uniforms.uBounds.value.set(14, 5.2, 7);
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  mainGroup.add(dustPoints);

  // Subtle ambient HDR sparkles floating around the columns & frames
  const hallSparklesCount = isLowPower ? 14 : 26;
  const hsGeo = new THREE.BufferGeometry();
  const hsPos = new Float32Array(hallSparklesCount * 3);
  const hsSeed = new Float32Array(hallSparklesCount * 4);
  for (let i = 0; i < hallSparklesCount; i++) {
    hsPos[i * 3] = (Math.random() - 0.5) * 11;
    hsPos[i * 3 + 1] = 0.8 + Math.random() * 4.2;
    hsPos[i * 3 + 2] = -3.8 + Math.random() * 4.8;
    hsSeed[i * 4] = Math.random() * Math.PI * 2;
    hsSeed[i * 4 + 1] = 0.6 + Math.random() * 0.9;
    hsSeed[i * 4 + 2] = 0.8 + Math.random() * 0.8;
    hsSeed[i * 4 + 3] = Math.random();
  }
  hsGeo.setAttribute('position', new THREE.BufferAttribute(hsPos, 3));
  hsGeo.setAttribute('aSeed', new THREE.BufferAttribute(hsSeed, 4));
  const hsMat = createGpuParticlesMaterial({
    mode: 'sparkle',
    size: 0.42,
    colorA: 0xfff5c8,
    colorB: 0xebd59a,
    opacity: 0.85,
  });
  const hallSparkles = new THREE.Points(hsGeo, hsMat);
  mainGroup.add(hallSparkles);

  // Habit-completion Gold Burst Particles (CPU only when burstLife > 0)
  const BURST_COUNT = isLowPower ? 40 : 72;
  const burstGeo = new THREE.BufferGeometry();
  const burstPos = new Float32Array(BURST_COUNT * 3);
  const burstVel = new Float32Array(BURST_COUNT * 3);
  for (let i = 0; i < BURST_COUNT; i++) {
    burstPos[i * 3 + 1] = -20;
  }
  burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
  const burstMat = new THREE.PointsMaterial({
    map: textures.dustSprite,
    color: new THREE.Color(1.4, 1.18, 0.7),
    size: 0.28,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const burstPoints = new THREE.Points(burstGeo, burstMat);
  scene.add(burstPoints);

  // =========================================================================
  // SCENE 2: DEDICATED HD-2D 3D VOXEL LOUVRE COURTYARD (scissor pass)
  // =========================================================================
  const louvreScene = new THREE.Scene();
  louvreScene.environment = envTex;

  const louvreMoodInit = LOUVRE_MOODS[opts.initialMood];
  const louvreHemi = new THREE.HemisphereLight(
    louvreMoodInit.hemiSky.getHex(),
    louvreMoodInit.hemiGround.getHex(),
    louvreMoodInit.hemiIntensity
  );
  louvreScene.add(louvreHemi);

  const louvreKey = new THREE.DirectionalLight(
    louvreMoodInit.keyColor.getHex(),
    louvreMoodInit.keyIntensity
  );
  louvreKey.position.set(4.5, 6.2, 4.8);
  louvreScene.add(louvreKey);

  const louvreFill = new THREE.DirectionalLight(0xd9e8ec, 0.65);
  louvreFill.position.set(-4.5, 3.0, 4.2);
  louvreScene.add(louvreFill);

  const louvre = buildLouvreCourtyard(textures, isSoftwareGl, isLowPower);
  louvreScene.add(louvre.group);

  const louvreCamera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 40);
  louvreCamera.position.set(0, 1.5, 4.6);
  louvreCamera.lookAt(0, 1.15, -2.5);

  // =========================================================================
  // SCENE 3: FEATURED PAINTING 3D VOXEL RELIEF (scissor pass, InstancedMesh)
  // =========================================================================
  const reliefScene = new THREE.Scene();
  reliefScene.background = new THREE.Color('#0B1714');
  reliefScene.environment = envTex;

  const rHemi = new THREE.HemisphereLight(0xf2e2be, 0x10201c, 0.95);
  reliefScene.add(rHemi);
  const rKey = new THREE.DirectionalLight(0xfff0cc, 1.6);
  rKey.position.set(2.4, 3.2, 4.5);
  reliefScene.add(rKey);

  const voxelCols = isLowPower ? 36 : isSoftwareGl ? 40 : 54;
  const voxelRows = isLowPower ? 42 : isSoftwareGl ? 46 : 62;
  const voxelRelief = createVoxelRelief({
    cols: voxelCols,
    rows: voxelRows,
    width: 2.35,
    height: 2.55,
  });
  reliefScene.add(voxelRelief.group);

  const reliefCamera = new THREE.PerspectiveCamera(34, 1, 0.1, 20);
  reliefCamera.position.set(0, 0, 5.15);
  reliefCamera.lookAt(0, 0, 0);

  const updateHeroArtwork = (monthIndex: number) => {
    const art = ART[monthIndex] || ART[0];
    const plaqueTex = createBrassPlaqueTexture(art.title, art.artist);
    const oldMap = heroFrame.plaqueMaterial.map;
    heroFrame.plaqueMaterial.map = plaqueTex;
    heroFrame.plaqueMaterial.needsUpdate = true;
    oldMap?.dispose();

    loadArtTexture(art.id, (tex, img) => {
      heroFrame.setTexture(tex);
      voxelRelief.setArtwork(art.id, img);
    });
  };
  updateHeroArtwork(opts.initialMonth);

  // =========================================================================
  // HD-2D POST-PROCESSING (Selective Half-Res Bloom + Tilt-Shift + Grading)
  // =========================================================================
  let sceneTarget: THREE.WebGLRenderTarget | null = null;
  let bloomComposer: EffectComposer | null = null;
  let bloomPass: UnrealBloomPass | null = null;
  let finishPass: ShaderPass | null = null;
  let finishScene: THREE.Scene | null = null;
  let finishCam: THREE.OrthographicCamera | null = null;

  if (usePostFx) {
    const rtW = Math.max(1, Math.floor(vpWidth * renderer.getPixelRatio()));
    const rtH = Math.max(1, Math.floor(vpHeight * renderer.getPixelRatio()));
    sceneTarget = new THREE.WebGLRenderTarget(rtW, rtH, {
      type: THREE.HalfFloatType,
      samples: 0,
    });

    // Dedicated selective bloom pass running at HALF resolution for 60fps!
    bloomComposer = new EffectComposer(renderer);
    bloomComposer.renderToScreen = false;
    bloomComposer.setSize(Math.max(1, Math.floor(vpWidth / 2)), Math.max(1, Math.floor(vpHeight / 2)));

    const copyPass = new ShaderPass({
      uniforms: { tDiffuse: { value: sceneTarget.texture } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        uniform sampler2D tDiffuse; varying vec2 vUv;
        void main() {
          vec3 c = texture2D(tDiffuse, vUv).rgb;
          float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
          // High threshold isolates ONLY HDR emissive gold, lamps, windows, pyramid & sparkles!
          float mask = smoothstep(0.95, 1.35, lum);
          gl_FragColor = vec4(c * mask, 1.0);
        }
      `,
    });
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(vpWidth / 2)), Math.max(1, Math.floor(vpHeight / 2))),
      0.42, // gentle luxury glow
      0.38,
      0.08
    );
    bloomComposer.addPass(copyPass);
    bloomComposer.addPass(bloomPass);

    finishPass = new ShaderPass(createHd2dFinishShader());
    finishPass.uniforms.tDiffuse.value = sceneTarget.texture;
    finishPass.uniforms.tBloom.value = bloomComposer.readBuffer.texture;
    finishPass.uniforms.uResolution.value.set(rtW, rtH);
    finishPass.uniforms.uGradeTint.value.copy(LOUVRE_MOODS[opts.initialMood].gradeTint);
    finishPass.uniforms.uGradeShadow.value.copy(LOUVRE_MOODS[opts.initialMood].gradeShadow);

    finishScene = new THREE.Scene();
    finishCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    finishScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), finishPass.material));
  }

  // Runtime mutable state
  let currentMood: LightingMood = opts.initialMood;
  let currentTab: TabId = opts.initialTab;
  let louvreWindowEl: HTMLElement | null = null;
  let reliefWindowEl: HTMLElement | null = null;
  let cachedLouvreRect: CachedRect | null = null;
  let cachedReliefRect: CachedRect | null = null;
  let hallScrollTarget = 0;
  let hallScrollCurrent = 0;
  let introLightLevel = 1;
  let introDolly = 1;
  let burstLife = 0;
  let scanFlash = 0;

  const toRect = (el: HTMLElement | null): CachedRect | null => {
    if (!el || currentTab !== 'today') return null;
    const r = el.getBoundingClientRect();
    return {
      left: r.left,
      top: r.top,
      bottom: r.bottom,
      right: r.right,
      width: r.width,
      height: r.height,
    };
  };

  const refreshCachedRects = () => {
    cachedLouvreRect = toRect(louvreWindowEl);
    cachedReliefRect = toRect(reliefWindowEl);
  };

  let pointerTargetX = 0;
  let pointerTargetY = 0;
  let pointerCurrentX = 0;
  let pointerCurrentY = 0;

  const onPointerMove = (e: PointerEvent) => {
    const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    pointerTargetX = THREE.MathUtils.clamp(nx, -1, 1);
    pointerTargetY = THREE.MathUtils.clamp(ny, -1, 1);
  };

  let rectRafPending = false;
  const onScrollRefresh = () => {
    if (!rectRafPending) {
      rectRafPending = true;
      requestAnimationFrame(() => {
        rectRafPending = false;
        refreshCachedRects();
      });
    }
  };
  const windowObserver =
    typeof ResizeObserver !== 'undefined' ? new ResizeObserver(refreshCachedRects) : null;

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('scroll', onScrollRefresh, { passive: true });

  const handleContextLost = (e: Event) => {
    e.preventDefault();
    opts.onContextLost?.();
  };
  renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

  const onResize = () => {
    vpWidth = container.clientWidth || window.innerWidth;
    vpHeight = Math.max(1, container.clientHeight || window.innerHeight);
    camera.aspect = vpWidth / vpHeight;
    camera.updateProjectionMatrix();
    const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, vpWidth < 768 ? 1.25 : 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(vpWidth, vpHeight);

    if (usePostFx && sceneTarget && bloomComposer && bloomPass && finishPass) {
      const rtW = Math.max(1, Math.floor(vpWidth * dpr));
      const rtH = Math.max(1, Math.floor(vpHeight * dpr));
      sceneTarget.setSize(rtW, rtH);
      bloomComposer.setSize(Math.max(1, Math.floor(vpWidth / 2)), Math.max(1, Math.floor(vpHeight / 2)));
      bloomPass.resolution.set(Math.max(1, Math.floor(vpWidth / 2)), Math.max(1, Math.floor(vpHeight / 2)));
      finishPass.uniforms.uResolution.value.set(rtW, rtH);
    }

    refreshCachedRects();
  };
  window.addEventListener('resize', onResize, { passive: true });

  let paused = document.hidden;
  const onVisibility = () => {
    paused = document.hidden;
  };
  document.addEventListener('visibilitychange', onVisibility);

  const ensureCorridorTexturesNear = (progress: number) => {
    const focusIdx = Math.round(progress * (ART.length - 1));
    for (let i = Math.max(0, focusIdx - 2); i <= Math.min(ART.length - 1, focusIdx + 2); i++) {
      const f = hallFrames[i];
      if (f.artMaterial.uniforms.uHasMap.value < 0.5) {
        loadArtTexture(f.artId, (tex) => {
          f.setTexture(tex);
        });
      }
    }
  };

  let disposed = false;
  let frameId = 0;
  let lastTime = performance.now();
  const startClock = lastTime;

  const afterDraw = (cb: () => void) => {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 8);
    } else {
      frameId = window.setTimeout(cb, 100);
    }
  };

  const renderScissorScene = (
    targetScene: THREE.Scene,
    targetCam: THREE.PerspectiveCamera,
    rect: CachedRect | null,
    scale: number,
    onSetupCamera: (aspect: number) => void
  ) => {
    if (!rect) return;
    const visible =
      rect.width > 20 &&
      rect.height > 20 &&
      rect.bottom > 0 &&
      rect.top < vpHeight &&
      rect.right > 0 &&
      rect.left < vpWidth;
    if (!visible) return;

    const left = Math.max(0, Math.floor(rect.left * scale));
    const bottom = Math.floor((vpHeight - rect.bottom) * scale);
    const w = Math.max(1, Math.floor(rect.width * scale));
    const h = Math.max(1, Math.floor(rect.height * scale));
    const scBottom = Math.max(0, bottom);
    const scTop = Math.min(Math.floor(vpHeight * scale), Math.floor((vpHeight - rect.top) * scale));
    const scH = Math.max(0, scTop - scBottom);
    if (scH <= 0) return;

    onSetupCamera(w / h);
    renderer.setScissorTest(true);
    renderer.setViewport(left, bottom, w, h);
    renderer.setScissor(left, scBottom, w, scH);
    renderer.clearDepth();
    renderer.render(targetScene, targetCam);
    renderer.setScissorTest(false);
  };

  const renderCompositePasses = (scale: number) => {
    // Pass 1: Full-viewport HD-2D Voxel Museum Hall (or 12-hall corridor)
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, Math.floor(vpWidth * scale), Math.floor(vpHeight * scale));
    renderer.clear();
    renderer.render(scene, camera);

    if (currentTab === 'today') {
      // Pass 2: 3D Voxel Louvre Courtyard locked to DOM window
      renderScissorScene(louvreScene, louvreCamera, cachedLouvreRect, scale, (aspect) => {
        louvreCamera.aspect = aspect;
        louvreCamera.fov = aspect > 2.3 ? 32 : aspect > 1.7 ? 38 : 44;
        louvreCamera.updateProjectionMatrix();
        const camZ = aspect < 1.35 ? 5.25 : aspect < 1.85 ? 4.75 : 4.25;
        louvreCamera.position.set(
          pointerCurrentX * 0.44,
          1.48 - pointerCurrentY * 0.14,
          camZ
        );
        louvreCamera.lookAt(
          pointerCurrentX * 0.14,
          1.14 - pointerCurrentY * 0.06,
          -2.4
        );
      });

      // Pass 3: Featured Painting 3D Voxel Relief locked to DOM frame
      renderScissorScene(reliefScene, reliefCamera, cachedReliefRect, scale, (aspect) => {
        reliefCamera.aspect = aspect;
        reliefCamera.fov = aspect > 1.2 ? 32 : 36;
        reliefCamera.updateProjectionMatrix();
        reliefCamera.position.set(0, 0, aspect < 0.85 ? 5.75 : 5.05);
        reliefCamera.lookAt(0, 0, 0);
      });
    }
  };

  const renderFrame = () => {
    if (usePostFx && sceneTarget && bloomComposer && finishPass && finishScene && finishCam) {
      const dpr = renderer.getPixelRatio();
      // Render all 3 passes into sceneTarget (physical pixel units)
      renderer.setRenderTarget(sceneTarget);
      renderCompositePasses(dpr);

      // Selective half-res bloom pass
      bloomComposer.render();

      // Switch back to screen framebuffer before final HD-2D composite!
      renderer.setRenderTarget(null);
      finishPass.uniforms.tBloom.value = bloomComposer.readBuffer.texture;
      finishPass.uniforms.uScanFlash.value = scanFlash;
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, vpWidth, vpHeight);
      renderer.clear();
      renderer.render(finishScene, finishCam);
    } else {
      renderCompositePasses(1);
    }
  };

  const tick = () => {
    if (disposed) return;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    const elapsed = (now - startClock) / 1000;

    if (!paused) {
      const lerpAmt = 1 - Math.exp(-3.8 * dt);
      const rig = MOOD_RIG[currentMood];
      (scene.background as THREE.Color).lerp(rig.bg, lerpAmt);
      if (scene.fog) (scene.fog as THREE.FogExp2).color.lerp(rig.bg, lerpAmt);
      hemi.color.lerp(rig.hemiSky, lerpAmt);
      hemi.groundColor.lerp(rig.hemiGround, lerpAmt);
      hemi.intensity = THREE.MathUtils.lerp(
        hemi.intensity,
        rig.hemiIntensity * (0.22 + 0.78 * introLightLevel),
        lerpAmt
      );
      keyLight.color.lerp(rig.keyColor, lerpAmt);
      keyLight.intensity = THREE.MathUtils.lerp(
        keyLight.intensity,
        rig.keyIntensity * introLightLevel,
        lerpAmt
      );
      coneMatMain.uniforms.uColor.value.lerp(rig.spotColor, lerpAmt);
      coneMatSide.uniforms.uColor.value.lerp(rig.spotColor, lerpAmt);
      coneMatMain.uniforms.uOpacity.value = 0.14 * introLightLevel;
      coneMatSide.uniforms.uOpacity.value = 0.1 * introLightLevel;
      coneMatMain.uniforms.uTime.value = elapsed;
      coneMatSide.uniforms.uTime.value = elapsed;

      const lMood = LOUVRE_MOODS[currentMood];
      louvreHemi.color.lerp(lMood.hemiSky, lerpAmt);
      louvreHemi.groundColor.lerp(lMood.hemiGround, lerpAmt);
      louvreHemi.intensity = THREE.MathUtils.lerp(
        louvreHemi.intensity,
        lMood.hemiIntensity * (0.28 + 0.72 * introLightLevel),
        lerpAmt
      );
      louvreKey.color.lerp(lMood.keyColor, lerpAmt);
      louvreKey.intensity = THREE.MathUtils.lerp(
        louvreKey.intensity,
        lMood.keyIntensity * (0.28 + 0.72 * introLightLevel),
        lerpAmt
      );
      louvre.updateMood(lMood, lerpAmt);

      if (finishPass) {
        finishPass.uniforms.uGradeTint.value.lerp(lMood.gradeTint, lerpAmt);
        finishPass.uniforms.uGradeShadow.value.lerp(lMood.gradeShadow, lerpAmt);
      }

      if (!opts.reducedMotion) {
        louvre.updateTime(elapsed);
        dustMat.uniforms.uTime.value = elapsed;
        hsMat.uniforms.uTime.value = elapsed;
      }

      voxelRelief.update(opts.reducedMotion ? 0 : elapsed, dt);

      const pLerp = opts.reducedMotion ? 1 : 1 - Math.exp(-6.5 * dt);
      pointerCurrentX = THREE.MathUtils.lerp(pointerCurrentX, pointerTargetX, pLerp);
      pointerCurrentY = THREE.MathUtils.lerp(pointerCurrentY, pointerTargetY, pLerp);

      const isYearHall = currentTab === 'year';
      mainGroup.visible = !isYearHall;
      corridorGroup.visible = isYearHall;

      if (isYearHall) {
        hallScrollCurrent = THREE.MathUtils.lerp(
          hallScrollCurrent,
          hallScrollTarget,
          1 - Math.exp(-7 * dt)
        );
        ensureCorridorTexturesNear(hallScrollCurrent);
        const camX = hallScrollCurrent * (ART.length - 1) * hallSpacing;
        camera.position.set(camX + pointerCurrentX * 0.42, 2.05 - pointerCurrentY * 0.16, 4.2);
        camera.lookAt(camX + pointerCurrentX * 0.15, 1.95 - pointerCurrentY * 0.08, -1.45);
      } else {
        const baseZ = currentTab === 'today' ? 6.0 : 6.5;
        const zTarget = THREE.MathUtils.lerp(8.2, baseZ, introDolly);
        camera.position.set(pointerCurrentX * 0.55, 1.82 - pointerCurrentY * 0.22, zTarget);
        camera.lookAt(pointerCurrentX * 0.16, 1.4 - pointerCurrentY * 0.08, -2.5);
      }

      if (scanFlash > 0) {
        scanFlash = Math.max(0, scanFlash - dt * 1.4);
      }

      if (burstLife > 0) {
        burstLife = Math.max(0, burstLife - dt * 0.72);
        const attr = burstGeo.getAttribute('position') as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        for (let i = 0; i < BURST_COUNT; i++) {
          arr[i * 3] += burstVel[i * 3] * dt;
          arr[i * 3 + 1] += burstVel[i * 3 + 1] * dt;
          arr[i * 3 + 2] += burstVel[i * 3 + 2] * dt;
          burstVel[i * 3 + 1] -= dt * 1.4;
        }
        attr.needsUpdate = true;
        burstMat.opacity = Math.min(1, burstLife * 1.45);
      } else if (burstMat.opacity > 0) {
        burstMat.opacity = 0;
      }

      renderFrame();
    }

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  };

  if (isSoftwareGl) {
    renderFrame();
    afterDraw(tick);
  } else {
    renderer.compile(scene, camera);
    frameId = requestAnimationFrame(tick);
  }

  return {
    setMood: (mood) => {
      currentMood = mood;
    },
    setTab: (tab) => {
      currentTab = tab;
      refreshCachedRects();
      if (tab === 'year') {
        ensureCorridorTexturesNear(hallScrollTarget);
      }
    },
    setMonthIndex: (index) => {
      updateHeroArtwork(index);
    },
    setHallScroll: (progress) => {
      hallScrollTarget = THREE.MathUtils.clamp(progress, 0, 1);
    },
    setIntroLightLevel: (level) => {
      introLightLevel = THREE.MathUtils.clamp(level, 0, 1);
    },
    setIntroDolly: (progress) => {
      introDolly = THREE.MathUtils.clamp(progress, 0, 1);
    },
    setLouvreWindowEl: (el) => {
      if (louvreWindowEl && windowObserver) windowObserver.unobserve(louvreWindowEl);
      louvreWindowEl = el;
      if (el && windowObserver) windowObserver.observe(el);
      refreshCachedRects();
    },
    setReliefWindowEl: (el) => {
      if (reliefWindowEl && windowObserver) windowObserver.unobserve(reliefWindowEl);
      reliefWindowEl = el;
      if (el && windowObserver) windowObserver.observe(el);
      refreshCachedRects();
    },
    setReliefTilt: (tx, ty) => {
      voxelRelief.setTilt(tx, ty);
    },
    triggerGoldBurst: () => {
      const attr = burstGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < BURST_COUNT; i++) {
        arr[i * 3] = (Math.random() - 0.5) * 1.8;
        arr[i * 3 + 1] = 1.15 + (Math.random() - 0.5) * 0.4;
        arr[i * 3 + 2] = 1.6 + (Math.random() - 0.5) * 0.6;
        burstVel[i * 3] = (Math.random() - 0.5) * 2.6;
        burstVel[i * 3 + 1] = 1.4 + Math.random() * 2.2;
        burstVel[i * 3 + 2] = (Math.random() - 0.5) * 1.4;
      }
      attr.needsUpdate = true;
      burstLife = 1.0;
      scanFlash = 1.0;
      voxelRelief.triggerAssembly();
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScrollRefresh);
      window.removeEventListener('resize', onResize);
      windowObserver?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);

      louvre.dispose();
      voxelRelief.dispose();
      heroFrame.dispose();
      hallFrames.forEach((f) => f.dispose());
      textures.dispose();
      artTextures.forEach((t) => t.dispose());
      envTex.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      hsGeo.dispose();
      hsMat.dispose();
      burstGeo.dispose();
      burstMat.dispose();
      coneMatMain.dispose();
      coneMatSide.dispose();
      sceneTarget?.dispose();
      bloomComposer?.dispose();
      bloomPass?.dispose();
      finishPass?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
